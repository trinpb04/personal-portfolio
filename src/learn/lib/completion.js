// Autocomplete suggestions for the code editor (DAX and SQL).
// complete(lang, text, cursor) -> { from, to, items } or null.
// An item: { label, insert, kind, detail, doc, caret } where caret is where the cursor lands,
// counted from the start of insert (default: the end).

import { DAX_FUNCTIONS } from './dax/catalog';
import { SQL_FUNCTIONS, SQL_KEYWORDS } from './sql/catalog';
import daxSchema from '../tracks/dax/schema.json';
import sqlSchema from '../tracks/sql/schema.json';
import { FUNCTION_CATALOG as M_FUNCTIONS, CONSTANT_NAMES as M_CONSTANTS } from './pq/library.js';
import { PY_KEYWORDS, PY_BUILTINS, PY_MODULES, PD_FUNCS, NP_FUNCS, FRAME_METHODS, STR_METHODS, DT_ATTRS } from './py/catalog.js';

const MAX_ITEMS = 80;

const DAX_KEYWORDS = [
  'VAR', 'RETURN', 'EVALUATE', 'DEFINE', 'MEASURE', 'COLUMN', 'ORDER BY', 'ASC', 'DESC', 'IN', 'NOT',
  'DAY', 'MONTH', 'QUARTER', 'YEAR', 'BOTH', 'ONEWAY', 'NONE', 'SKIP', 'DENSE',
];

const typeVi = { int: 'số nguyên', decimal: 'số thập phân', text: 'chuỗi', date: 'ngày', bool: 'TRUE/FALSE' };

// Text of the current line before the cursor with string contents blanked out,
// or null when the cursor is inside a string or a comment.
function codeBeforeCursor(line, quote, comments) {
  let out = '';
  let inStr = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inStr) {
      if (c === quote) inStr = false;
      out += ' ';
      continue;
    }
    if (c === quote) {
      inStr = true;
      out += ' ';
      continue;
    }
    if (comments.some((m) => line.startsWith(m, i))) return null;
    out += c;
  }
  return inStr ? null : out;
}

// letters of p appear in key in order, e.g. "dtadd" in "dateadd"
function subsequence(key, p) {
  let j = 0;
  for (let i = 0; i < key.length && j < p.length; i++) if (key[i] === p[j]) j++;
  return j === p.length;
}

// Rank: names that start with the prefix first, then names that contain it,
// then names that hold its letters in order (the last two need 2+ chars).
function rank(items, prefix) {
  const p = prefix.toLowerCase();
  const scored = [];
  for (const it of items) {
    const key = (it.match || it.label).toLowerCase();
    let score;
    if (!p) score = 0;
    else if (key.startsWith(p)) score = key === p ? -1 : 0;
    else if (p.length >= 2 && key.includes(p)) score = 1;
    else if (p.length >= 2 && key[0] === p[0] && subsequence(key, p)) score = 2;
    else continue;
    scored.push([score, it.group ?? 1, key, it]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]));
  return scored.slice(0, MAX_ITEMS).map((s) => s[3]);
}

function fnItem(f, upper = true) {
  const name = upper ? f.name : f.name.toLowerCase();
  return { label: name, insert: `${name}()`, caret: name.length + 1, kind: 'fn', match: f.name, detail: f.signature, doc: f.doc, fn: true };
}

// Prefix casing: SQL keywords follow what the user typed (select / SELECT).
const lowerTyped = (prefix) => prefix && prefix === prefix.toLowerCase() && /[a-z]/.test(prefix);

/* ---------------- DAX ---------------- */

const daxTables = daxSchema.tables;
const daxTableRef = (name) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : `'${name}'`);

function daxMeasures(text) {
  const names = new Map(daxSchema.measures.map((m) => [m.name, { detail: m.expression, doc: m.description }]));
  for (const m of text.matchAll(/\bMEASURE\s+(?:'[^'\n]+'|[A-Za-z_]\w*)\s*\[([^\]\n]+)\]/gi)) {
    if (!names.has(m[1])) names.set(m[1], { detail: 'Measure định nghĩa trong DEFINE', doc: '' });
  }
  return [...names].map(([name, info]) => ({ name, ...info }));
}

function completeDax(text, cursor, force) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const before = codeBeforeCursor(text.slice(lineStart, cursor), '"', ['//', '--']);
  if (before == null) return null;
  const after = text.slice(cursor);

  // Table[ or [ : columns of that table, or measures and columns
  const br = before.match(/(?:'([^'\n]+)'|([A-Za-z_][\w]*))?\s*\[([^\][]*)$/);
  if (br) {
    const tableName = br[1] || br[2];
    const prefix = br[3];
    const from = cursor - prefix.length;
    const to = cursor + (after[0] === ']' ? 1 : 0);
    const table = tableName && daxTables.find((t) => t.name.toLowerCase() === tableName.toLowerCase());
    let items;
    if (table) {
      items = table.columns.map((c) => ({ label: c.name, insert: `${c.name}]`, kind: 'col', detail: `${table.name}[${c.name}] · ${typeVi[c.type] || c.type}`, doc: c.description }));
    } else {
      items = [
        ...daxMeasures(text).map((m) => ({ label: m.name, insert: `${m.name}]`, kind: 'measure', group: 0, detail: m.detail, doc: m.doc })),
        ...daxTables.flatMap((t) =>
          t.columns.map((c) => ({ label: c.name, insert: `${c.name}]`, kind: 'col', detail: `${t.name}[${c.name}]`, doc: c.description })),
        ),
      ];
    }
    return { from, to, items: rank(items, prefix) };
  }

  // 'Table name being typed
  const q = before.match(/'([^'\n]*)$/);
  if (q) {
    const from = cursor - q[1].length - 1;
    const items = daxTables.map((t) => ({ label: t.name, insert: `'${t.name}'`, match: t.name, kind: 'table', detail: `Bảng · ${t.rows} dòng`, doc: t.description }));
    return { from, to: cursor + (after[0] === "'" ? 1 : 0), items: rank(items, q[1]) };
  }

  const w = before.match(/(?:^|[^\w.'\]])([A-Za-z_][\w.]*)$/);
  const prefix = w ? w[1] : '';
  if (!prefix && !force) return null;
  if (/\bVAR\s+[\w.]*$/i.test(before)) return null; // naming a new variable
  const from = cursor - prefix.length;

  const vars = [...new Set([...text.slice(0, from).matchAll(/\bVAR\s+([A-Za-z_]\w*)/gi)].map((m) => m[1]))];
  const items = [
    ...vars.map((v) => ({ label: v, insert: v, kind: 'var', group: 0, detail: 'Biến (VAR)', doc: '' })),
    ...daxMeasures(text).map((m) => ({ label: `[${m.name}]`, insert: `[${m.name}]`, match: m.name, kind: 'measure', group: 0, detail: m.detail, doc: m.doc })),
    ...DAX_FUNCTIONS.map((f) => fnItem(f)),
    ...daxTables.map((t) => ({ label: t.name, insert: daxTableRef(t.name), kind: 'table', detail: `Bảng · ${t.rows} dòng`, doc: t.description })),
    ...daxTables.flatMap((t) =>
      t.columns.map((c) => ({ label: `${t.name}[${c.name}]`, insert: `${daxTableRef(t.name)}[${c.name}]`, match: c.name, kind: 'col', group: 2, detail: typeVi[c.type] || c.type, doc: c.description })),
    ),
    ...DAX_KEYWORDS.map((k) => ({ label: k, insert: k, kind: 'kw', detail: 'Từ khóa', doc: '' })),
  ];
  return { from, to: cursor, items: rank(items, prefix) };
}

/* ---------------- SQL ---------------- */

const sqlTables = sqlSchema;

// alias (or table name) -> table, from FROM / JOIN clauses anywhere in the query
function sqlAliases(text) {
  const map = new Map();
  const re = /\b(?:FROM|JOIN)\s+([A-Za-z_]\w*)(?:\s+(?:AS\s+)?([A-Za-z_]\w*))?/gi;
  const reserved = /^(on|where|join|left|right|inner|full|cross|group|order|limit|using|natural|union|having|as)$/i;
  for (const m of text.matchAll(re)) {
    const t = sqlTables.find((x) => x.table.toLowerCase() === m[1].toLowerCase());
    if (!t) continue;
    map.set(t.table.toLowerCase(), t);
    if (m[2] && !reserved.test(m[2])) map.set(m[2].toLowerCase(), t);
  }
  return map;
}

const colItem = (t, c, group) => ({ label: c.name, insert: c.name, kind: 'col', group, detail: `${t.table} · ${c.sqlite}`, doc: c.description });

function completeSql(text, cursor, force) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const before = codeBeforeCursor(text.slice(lineStart, cursor), "'", ['--']);
  if (before == null) return null;
  const aliases = sqlAliases(text);

  // alias.col
  const dot = before.match(/([A-Za-z_]\w*)\.(\w*)$/);
  if (dot) {
    const t = aliases.get(dot[1].toLowerCase()) || sqlTables.find((x) => x.table.toLowerCase() === dot[1].toLowerCase());
    if (!t) return null;
    return { from: cursor - dot[2].length, to: cursor, items: rank(t.columns.map((c) => colItem(t, c, 1)), dot[2]) };
  }

  const w = before.match(/(?:^|[^\w.])([A-Za-z_]\w*)$/);
  const prefix = w ? w[1] : '';
  if (!prefix && !force) return null;
  const lower = lowerTyped(prefix);
  const used = new Set(aliases.values());
  const items = [
    ...sqlTables.map((t) => ({ label: t.table, insert: t.table, kind: 'table', detail: `Bảng · ${t.rows} dòng`, doc: t.description })),
    // columns of the tables already in the query rank first; other tables' columns only when none is used
    ...(used.size ? [...used] : sqlTables).flatMap((t) => t.columns.map((c) => colItem(t, c, used.size ? 0 : 2))),
    ...SQL_FUNCTIONS.map((f) => fnItem(f, !lower)),
    ...SQL_KEYWORDS.map((k) => ({ label: lower ? k.toLowerCase() : k, insert: lower ? k.toLowerCase() : k, match: k, kind: 'kw', detail: 'Từ khóa', doc: '' })),
  ];
  return { from: cursor - prefix.length, to: cursor, items: rank(items, prefix) };
}

/* ---------------- Power Query M ---------------- */

const M_KEYWORDS = ['let', 'in', 'each', 'if', 'then', 'else', 'try', 'otherwise', 'and', 'or', 'not', 'null', 'true', 'false', 'type'];

function completeM(text, cursor, force) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const before = codeBeforeCursor(text.slice(lineStart, cursor), '"', ['//']);
  if (before == null || /\[[^\]]*$/.test(before)) return null;
  const w = before.match(/(?:^|[^\w.#])([A-Za-z_#][\w.]*)$/);
  const prefix = w ? w[1] : '';
  if (!prefix && !force) return null;
  const items = [
    ...M_FUNCTIONS.map((f) => fnItem(f, true)),
    ...M_CONSTANTS.map((c) => ({ label: c, insert: c, kind: 'kw', detail: 'Hằng số / kiểu', doc: '' })),
    ...M_KEYWORDS.map((k) => ({ label: k, insert: k, kind: 'kw', detail: 'Từ khóa', doc: '' })),
  ];
  return { from: cursor - prefix.length, to: cursor, items: rank(items, prefix) };
}

/* ---------------- Mermaid ---------------- */
// context.kinds: [[kind, label], ...] of the diagram editor, offered after ":::".
const MERMAID_KEYWORDS = ['flowchart LR', 'flowchart TB', 'subgraph', 'end', 'erDiagram', 'direction LR', 'direction TB', 'classDef', 'class'];

function completeMermaid(text, cursor, force, context) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const line = text.slice(lineStart, cursor);
  const cls = line.match(/:::([\w-]*)$/);
  if (cls) {
    const items = (context?.kinds || []).map(([k, label]) => ({ label: k, insert: k, kind: 'kw', detail: label, doc: '' }));
    return { from: cursor - cls[1].length, to: cursor, items: rank(items, cls[1]) };
  }
  if (line.trim().includes(' ') && !force) return null; // only the first word of a line
  const w = line.match(/([A-Za-z]+)$/);
  const prefix = w ? w[1] : '';
  if (!prefix && !force) return null;
  const items = MERMAID_KEYWORDS.map((k) => ({ label: k, insert: k, kind: 'kw', detail: 'Mermaid', doc: '' }));
  return { from: cursor - prefix.length, to: cursor, items: rank(items, prefix) };
}

/* ---------------- Python ---------------- */
// context (optional, from the running notebook): { names: { var: typeName }, columns: { df: [col, ...] } }

const pyItem = ([name, sig, doc], kind = 'fn') => {
  const call = sig.includes('(') && !/^\w+\.\w+$/.test(sig) && kind === 'fn';
  return call
    ? { label: name, insert: `${name}()`, caret: name.length + 1, kind, detail: sig, doc: doc || '', fn: true }
    : { label: name, insert: name, kind: 'kw', detail: sig, doc: doc || '' };
};

function pyVars(text, context) {
  const vars = new Map();
  for (const [k, t] of Object.entries(context?.names || {})) vars.set(k, t);
  for (const m of text.matchAll(/^\s*([A-Za-z_]\w*)\s*(?:,\s*[A-Za-z_]\w*\s*)*=(?!=)/gm)) if (!vars.has(m[1])) vars.set(m[1], 'biến');
  for (const m of text.matchAll(/\b(?:def|for|import|as)\s+([A-Za-z_]\w*)/g)) if (!vars.has(m[1])) vars.set(m[1], 'tên');
  return vars;
}

function completePy(text, cursor, force, context) {
  const lineStart = text.lastIndexOf('\n', cursor - 1) + 1;
  const line = text.slice(lineStart, cursor);
  // df["Col  or  df['Col : column names of that DataFrame
  const col = line.match(/([A-Za-z_]\w*)\s*\[\s*(["'])([^"']*)$/);
  if (col) {
    const cols = context?.columns?.[col[1]];
    if (!cols?.length) return null;
    const q = col[2];
    const after = text.slice(cursor);
    const to = cursor + (after[0] === q ? 1 : 0) + (after[0] === q && after[1] === ']' ? 1 : 0);
    const items = cols.map((c) => ({ label: c, insert: `${c}${q}]`, kind: 'col', detail: `cột của ${col[1]}`, doc: '' }));
    return { from: cursor - col[3].length, to, items: rank(items, col[3]) };
  }
  const before = codeBeforeCursor(line, '"', ['#']);
  if (before == null || /'[^']*$/.test(before)) return null;
  const dot = before.match(/([A-Za-z_][\w]*(?:\[[^\]]*\])?(?:\.[A-Za-z_]\w*)*)\.(\w*)$/);
  if (dot) {
    const obj = dot[1];
    const prefix = dot[2];
    const head = obj.split(/[.[]/)[0];
    let items;
    if (/\.str$/.test(obj)) items = STR_METHODS.map((m) => pyItem(m));
    else if (/\.dt$/.test(obj)) items = DT_ATTRS.map((m) => pyItem(m));
    else if (obj === 'pd') items = PD_FUNCS.map((m) => pyItem(m));
    else if (obj === 'np') items = NP_FUNCS.map((m) => pyItem(m));
    else if (obj === 'plt') items = ['figure', 'subplots', 'plot', 'bar', 'barh', 'hist', 'scatter', 'title', 'xlabel', 'ylabel', 'legend', 'show', 'tight_layout', 'xticks'].map((n) => pyItem([n, `plt.${n}()`, '']));
    else {
      items = FRAME_METHODS.map((m) => pyItem(m));
      const cols = context?.columns?.[head];
      if (cols && obj === head) items = [...cols.filter((c) => /^[A-Za-z_]\w*$/.test(c)).map((c) => ({ label: c, insert: c, kind: 'col', group: 0, detail: `cột của ${head}`, doc: '' })), ...items];
    }
    return { from: cursor - prefix.length, to: cursor, items: rank(items, prefix) };
  }
  if (/^\s*(?:import|from)\s+\w*$/.test(before)) {
    const prefix = before.match(/(\w*)$/)[1];
    return { from: cursor - prefix.length, to: cursor, items: rank(PY_MODULES.map((m) => ({ label: m, insert: m, kind: 'table', detail: 'Thư viện', doc: '' })), prefix) };
  }
  const w = before.match(/(?:^|[^\w.])([A-Za-z_]\w*)$/);
  const prefix = w ? w[1] : '';
  if (!prefix && !force) return null;
  if (/\b(?:def|class|as)\s+\w*$/.test(before)) return null; // naming something new
  const from = cursor - prefix.length;
  const vars = pyVars(text.slice(0, from) + text.slice(cursor), context);
  const items = [
    ...[...vars].map(([k, t]) => ({ label: k, insert: k, kind: 'var', group: 0, detail: t, doc: '' })),
    ...PY_BUILTINS.map((b) => pyItem(b)),
    ...PY_KEYWORDS.map((k) => ({ label: k, insert: k, kind: 'kw', detail: 'Từ khóa', doc: '' })),
  ];
  return { from, to: cursor, items: rank(items, prefix) };
}

export function complete(lang, text, cursor, force = false, context = null) {
  const res =
    lang === 'mermaid' ? completeMermaid(text, cursor, force, context)
      : lang === 'dax' ? completeDax(text, cursor, force)
      : lang === 'm' ? completeM(text, cursor, force)
        : lang === 'python' ? completePy(text, cursor, force, context)
          : completeSql(text, cursor, force);
  if (!res) return null;
  const typed = text.slice(res.from, cursor);
  // nothing to offer when the only match is exactly what is already typed
  const items = res.items.filter((it) => it.insert !== typed && it.insert !== `${typed}]`);
  return items.length ? { ...res, items } : null;
}
