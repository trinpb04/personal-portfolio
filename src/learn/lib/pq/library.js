// Standard library of the M simulator: the Table, List, Text, Number, Date ... functions that
// Power Query's UI writes, plus the common ones people type in custom columns.
// Each entry: name -> { sig, doc, fn(args, ctx) }. Enum values and types live in CONSTANTS.
import {
  MDate, MDuration, MRecord, MTable, MFunction, MType, MBinary, MErrorValue, MException,
  exprError, fail, typeOfValue, valueEquals, compareValues, displayValue,
} from './values.js';
import { callFunction, rowRecord, fieldOf, asLogical, binary } from './eval.js';
import {
  convertCell, convertOrThrow, monthName, dayName, dateToText, parseDate,
  roundHalfEven, numberToText,
} from './convert.js';

// ---------------- helpers

const isText = (v) => typeof v === 'string';
const isNum = (v) => typeof v === 'number';

function need(v, kind, fnName, pos) {
  const ok =
    (kind === 'table' && v instanceof MTable) ||
    (kind === 'list' && Array.isArray(v)) ||
    (kind === 'text' && isText(v)) ||
    (kind === 'number' && isNum(v)) ||
    (kind === 'function' && v instanceof MFunction) ||
    (kind === 'record' && v instanceof MRecord) ||
    (kind === 'date' && v instanceof MDate);
  if (!ok) {
    exprError(`We cannot convert a value of type ${typeOfValue(v)} to type ${kind[0].toUpperCase()}${kind.slice(1)}.`, `${fnName}, tham số ${pos}`);
  }
  return v;
}

const asNames = (v) => (v === null || v === undefined ? null : Array.isArray(v) ? v : [v]);

function colIndex(t, name, missing = 0) {
  const i = t.col(name);
  if (i < 0 && missing === 0) exprError(`The column '${name}' of the table wasn't found.`, name);
  return i;
}

function call1(f, v) {
  return callFunction(f, [v]);
}

// Evaluate fn for a cell; errors become cell errors.
function safe(fn) {
  try {
    return fn();
  } catch (e) {
    if (e instanceof MException) return e.err;
    throw e;
  }
}

const typeName = (t) => (t instanceof MType ? t.name : 'any');

function textOf(v, fnName) {
  if (v === null) return null;
  if (!isText(v)) exprError(`We cannot convert the value ${displayValue(v)} to type Text.`, fnName);
  return v;
}

function numOf(v, fnName) {
  if (v === null) return null;
  if (!isNum(v)) exprError(`We cannot convert the value ${isText(v) ? `"${v}"` : displayValue(v)} to type Number.`, fnName);
  return v;
}

function dateOf(v, fnName) {
  if (v === null) return null;
  if (!(v instanceof MDate)) exprError(`We cannot convert the value ${isText(v) ? `"${v}"` : displayValue(v)} to type Date.`, fnName);
  return v;
}

function uniqueName(names, base) {
  if (!names.includes(base)) return base;
  let i = 1;
  while (names.includes(`${base}_${i}`)) i++;
  return `${base}_${i}`;
}

function keyString(vals) {
  return vals.map((v) => `${typeOfValue(v)}:${v instanceof MTable || v instanceof MRecord || Array.isArray(v) ? '?' : displayValue(v)}`).join('\u0001');
}

function textComparer(c) {
  return c instanceof MFunction && c.ignoreCase;
}

// ---------------- sources

function csvParse(text, delimiter, quoteCsv) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  let i = 0;
  const pushCell = () => {
    row.push(cur);
    cur = '';
  };
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i += 2;
          continue;
        }
        inQ = false;
        i++;
        continue;
      }
      cur += c;
      i++;
      continue;
    }
    if (c === '"' && quoteCsv && cur === '') {
      inQ = true;
      i++;
      continue;
    }
    if (text.startsWith(delimiter, i)) {
      pushCell();
      i += delimiter.length;
      continue;
    }
    if (c === '\r') {
      i++;
      continue;
    }
    if (c === '\n') {
      pushCell();
      rows.push(row);
      row = [];
      i++;
      continue;
    }
    cur += c;
    i++;
  }
  if (cur !== '' || row.length) {
    pushCell();
    rows.push(row);
  }
  return rows;
}

function fileOf(v) {
  if (v instanceof MBinary) return v.file;
  if (isText(v)) return { kind: 'csv', text: v };
  return exprError(`We cannot convert a value of type ${typeOfValue(v)} to type Binary.`);
}

function genericColumns(n) {
  return Array.from({ length: n }, (_, i) => ({ name: `Column${i + 1}`, type: 'any' }));
}

function promote(t) {
  if (!t.rows.length) return new MTable(t.columns.map((c) => ({ ...c, type: 'any' })), []);
  const first = t.rows[0];
  const names = [];
  first.forEach((v, i) => {
    let n = v === null || v === undefined || v === '' ? `Column${i + 1}` : v instanceof MDate ? dateToText(v) : isNum(v) ? numberToText(v) : String(displayValue(v));
    n = uniqueName(names, n);
    names.push(n);
  });
  return new MTable(names.map((n) => ({ name: n, type: 'any' })), t.rows.slice(1));
}

// ---------------- table functions

function transformTypes(t, ops, culture) {
  const list = Array.isArray(ops[0]) ? ops : [ops];
  const cols = t.columns.map((c) => ({ ...c }));
  let rows = t.rows;
  for (const op of list) {
    const [name, type] = op;
    const i = colIndex(t, name);
    if (!(type instanceof MType)) exprError(`We expected a type value for column '${name}'.`);
    cols[i] = { name, type: type.name === 'null' ? 'any' : type.name };
    rows = rows.map((r) => {
      const out = r.slice();
      out[i] = convertCell(r[i], type.name, culture);
      return out;
    });
  }
  return new MTable(cols, rows);
}

function selectColumns(t, names, missing = 0) {
  const keep = asNames(names);
  const idx = [];
  for (const n of keep) {
    const i = colIndex(t, n, missing);
    if (i >= 0) idx.push(i);
    else if (missing === 2) idx.push(-1);
  }
  const cols = idx.map((i, k) => (i >= 0 ? t.columns[i] : { name: keep[k], type: 'any' }));
  return new MTable(cols, t.rows.map((r) => idx.map((i) => (i >= 0 ? r[i] : null))));
}

function removeColumns(t, names, missing = 0) {
  const drop = new Set();
  for (const n of asNames(names)) {
    const i = colIndex(t, n, missing);
    if (i >= 0) drop.add(i);
  }
  const keep = t.columns.map((_, i) => i).filter((i) => !drop.has(i));
  return new MTable(keep.map((i) => t.columns[i]), t.rows.map((r) => keep.map((i) => r[i])));
}

function renameColumns(t, renames, missing = 0) {
  const list = Array.isArray(renames[0]) ? renames : [renames];
  const cols = t.columns.map((c) => ({ ...c }));
  for (const [from, to] of list) {
    const i = cols.findIndex((c) => c.name === from);
    if (i < 0) {
      if (missing === 0) exprError(`The column '${from}' of the table wasn't found.`, from);
      continue;
    }
    if (cols.some((c, k) => k !== i && c.name === to)) exprError(`The field '${to}' already exists in the record.`, to);
    cols[i].name = to;
  }
  return new MTable(cols, t.rows);
}

function sortTable(t, criteria) {
  let list;
  if (criteria instanceof MFunction) list = [[criteria, 0]];
  else if (isText(criteria)) list = [[criteria, 0]];
  else if (Array.isArray(criteria) && criteria.length && !Array.isArray(criteria[0]) && isText(criteria[0]) && (criteria.length === 1 || isNum(criteria[1]))) list = [criteria];
  else list = criteria.map((c) => (Array.isArray(c) ? c : [c, 0]));
  const keys = list.map(([c, order]) => {
    if (c instanceof MFunction) return { get: (r) => call1(c, rowRecord(t, r)), desc: !!order };
    const i = colIndex(t, c);
    return { get: (r) => r[i], desc: order === 1 };
  });
  const rows = t.rows.map((r, i) => [r, i]);
  rows.sort((a, b) => {
    for (const k of keys) {
      const c = compareValues(k.get(a[0]), k.get(b[0]));
      if (c !== 0) return k.desc ? -c : c;
    }
    return a[1] - b[1];
  });
  return new MTable(t.columns, rows.map((x) => x[0]));
}

function countOrCondition(t, arg, take) {
  if (arg === null || arg === undefined) arg = 1;
  if (isNum(arg)) {
    const n = Math.max(0, Math.floor(arg));
    return new MTable(t.columns, take ? t.rows.slice(0, n) : t.rows.slice(n));
  }
  need(arg, 'function', take ? 'Table.FirstN' : 'Table.Skip', 2);
  let k = 0;
  while (k < t.rows.length && asLogical(call1(arg, rowRecord(t, t.rows[k]))) === true) k++;
  return new MTable(t.columns, take ? t.rows.slice(0, k) : t.rows.slice(k));
}

function splitColumn(t, source, splitter, namesOrCount) {
  const i = colIndex(t, source);
  const parts = t.rows.map((r) => {
    const v = r[i];
    if (v instanceof MErrorValue) return v;
    return safe(() => {
      const res = call1(splitter, v);
      if (!Array.isArray(res)) exprError('The splitter must return a list.');
      return res;
    });
  });
  let names;
  if (isNum(namesOrCount)) names = Array.from({ length: namesOrCount }, (_, k) => `${source}.${k + 1}`);
  else if (Array.isArray(namesOrCount)) names = namesOrCount;
  else {
    const max = Math.max(1, ...parts.map((p) => (Array.isArray(p) ? p.length : 1)));
    names = Array.from({ length: max }, (_, k) => `${source}.${k + 1}`);
  }
  const before = t.columns.slice(0, i);
  const after = t.columns.slice(i + 1);
  const taken = [...before, ...after].map((c) => c.name);
  for (const n of names) if (taken.includes(n)) exprError(`The field '${n}' already exists in the record.`, n);
  const cols = [...before, ...names.map((n) => ({ name: n, type: 'any' })), ...after];
  const rows = t.rows.map((r, k) => {
    const p = parts[k];
    const vals = names.map((_, j) => (p instanceof MErrorValue ? p : p[j] ?? null));
    return [...r.slice(0, i), ...vals, ...r.slice(i + 1)];
  });
  return new MTable(cols, rows);
}

function splitByDelimiter(delim, quoteStyle) {
  return new MFunction(([v]) => {
    if (v === null) return [null];
    const s = textOf(v, 'Splitter');
    if (quoteStyle === 1 && s.includes('"')) return csvParse(s, delim, true)[0] || [''];
    return s.split(delim);
  });
}

function splitByEachDelimiter(delims, quoteStyle, startAtEnd) {
  return new MFunction(([v]) => {
    if (v === null) return [null];
    let rest = textOf(v, 'Splitter');
    const out = [];
    for (const d of delims) {
      const at = startAtEnd ? rest.lastIndexOf(d) : rest.indexOf(d);
      if (at < 0) break;
      if (startAtEnd) {
        out.unshift(rest.slice(at + d.length));
        rest = rest.slice(0, at);
      } else {
        out.push(rest.slice(0, at));
        rest = rest.slice(at + d.length);
      }
    }
    if (startAtEnd) out.unshift(rest);
    else out.push(rest);
    return out;
  });
}

function groupTable(t, keys, aggs) {
  const keyNames = asNames(keys);
  const kIdx = keyNames.map((n) => colIndex(t, n));
  const aggList = aggs.length && Array.isArray(aggs[0]) ? aggs : aggs.length ? [aggs] : [];
  const groups = new Map();
  for (const r of t.rows) {
    const kv = kIdx.map((i) => r[i]);
    const k = keyString(kv);
    if (!groups.has(k)) groups.set(k, { kv, rows: [] });
    groups.get(k).rows.push(r);
  }
  const cols = [...kIdx.map((i) => t.columns[i]), ...aggList.map(([name, , type]) => ({ name, type: typeName(type) === 'null' ? 'any' : typeName(type) }))];
  const rows = [...groups.values()].map((g) => {
    const sub = new MTable(t.columns, g.rows);
    return [...g.kv, ...aggList.map(([, fn]) => safe(() => call1(fn, sub)))];
  });
  return new MTable(cols, rows);
}

function pivotTable(t, values, attrCol, valueCol, agg) {
  const a = colIndex(t, attrCol);
  const v = colIndex(t, valueCol);
  const other = t.columns.map((_, i) => i).filter((i) => i !== a && i !== v);
  const names = values.map((x) => (isText(x) ? x : displayValue(x)));
  const groups = new Map();
  for (const r of t.rows) {
    const kv = other.map((i) => r[i]);
    const k = keyString(kv);
    if (!groups.has(k)) groups.set(k, { kv, cells: names.map(() => []) });
    const g = groups.get(k);
    const pos = values.findIndex((x) => valueEquals(x, r[a]));
    if (pos >= 0) g.cells[pos].push(r[v]);
  }
  const valueType = t.columns[v].type;
  const cols = [...other.map((i) => t.columns[i]), ...names.map((n) => ({ name: n, type: agg ? 'any' : valueType }))];
  const rows = [...groups.values()].map((g) => [
    ...g.kv,
    ...g.cells.map((list) => {
      if (agg) return safe(() => call1(agg, list));
      if (list.length === 0) return null;
      if (list.length === 1) return list[0];
      return new MErrorValue('Expression.Error', 'There were too many elements in the enumeration to complete the operation.', list);
    }),
  ]);
  return new MTable(cols, rows);
}

function unpivot(t, columns, attr, value, others) {
  const set = new Set(asNames(columns));
  for (const n of set) colIndex(t, n);
  const unp = t.columns.map((c, i) => i).filter((i) => (others ? !set.has(t.columns[i].name) : set.has(t.columns[i].name)));
  const keep = t.columns.map((c, i) => i).filter((i) => !unp.includes(i));
  const types = new Set(unp.map((i) => t.columns[i].type));
  const cols = [...keep.map((i) => t.columns[i]), { name: attr, type: 'text' }, { name: value, type: types.size === 1 ? [...types][0] : 'any' }];
  const rows = [];
  for (const r of t.rows) {
    for (const i of unp) {
      if (r[i] === null || r[i] === undefined) continue;
      rows.push([...keep.map((k) => r[k]), t.columns[i].name, r[i]]);
    }
  }
  return new MTable(cols, rows);
}

function combineTables(list) {
  const tables = need(list, 'list', 'Table.Combine', 1);
  tables.forEach((x, i) => need(x, 'table', 'Table.Combine', i + 1));
  const names = [];
  const types = new Map();
  for (const tb of tables) {
    for (const c of tb.columns) {
      if (!names.includes(c.name)) {
        names.push(c.name);
        types.set(c.name, c.type);
      } else if (types.get(c.name) !== c.type) types.set(c.name, 'any');
    }
  }
  for (const n of names) if (tables.some((tb) => tb.col(n) < 0)) types.set(n, types.get(n));
  const cols = names.map((n) => ({ name: n, type: types.get(n) }));
  const rows = [];
  for (const tb of tables) {
    const idx = names.map((n) => tb.col(n));
    for (const r of tb.rows) rows.push(idx.map((i) => (i >= 0 ? r[i] : null)));
  }
  return new MTable(cols, rows);
}

function nestedJoin(t1, k1, t2, k2, newCol, kind = 1) {
  need(t1, 'table', 'Table.NestedJoin', 1);
  need(t2, 'table', 'Table.NestedJoin', 3);
  const a = asNames(k1).map((n) => colIndex(t1, n));
  const b = asNames(k2).map((n) => colIndex(t2, n));
  if (a.length !== b.length) exprError('The number of key columns in both tables must match.');
  if (t1.col(newCol) >= 0) exprError(`The field '${newCol}' already exists in the record.`, newCol);
  const index = new Map();
  t2.rows.forEach((r, i) => {
    const k = keyString(b.map((j) => r[j]));
    if (!index.has(k)) index.set(k, []);
    index.get(k).push(i);
  });
  const used = new Set();
  const cols = [...t1.columns, { name: newCol, type: 'table', schema: t2.columns }];
  const rows = [];
  for (const r of t1.rows) {
    const hits = index.get(keyString(a.map((j) => r[j]))) || [];
    hits.forEach((i) => used.add(i));
    const nested = new MTable(t2.columns, hits.map((i) => t2.rows[i]));
    if (kind === 0 && !hits.length) continue;
    if (kind === 4 && hits.length) continue;
    if (kind === 2 && !hits.length) continue;
    if (kind === 5) continue;
    rows.push([...r, nested]);
  }
  if (kind === 2 || kind === 3 || kind === 5) {
    t2.rows.forEach((r, i) => {
      if (used.has(i)) return;
      rows.push([...t1.columns.map(() => null), new MTable(t2.columns, [r])]);
    });
  }
  return new MTable(cols, rows);
}

function expandTableColumn(t, column, names, newNames) {
  const i = colIndex(t, column);
  const list = asNames(names);
  const outNames = asNames(newNames) || list;
  const schema = t.columns[i].schema || t.rows.map((r) => r[i]).find((x) => x instanceof MTable)?.columns || [];
  const types = list.map((n) => schema.find((c) => c.name === n)?.type || 'any');
  const others = t.columns.filter((_, k) => k !== i).map((c) => c.name);
  for (const n of outNames) if (others.includes(n)) exprError(`The field '${n}' already exists in the record.`, n);
  const cols = [...t.columns.slice(0, i), ...outNames.map((n, k) => ({ name: n, type: types[k] })), ...t.columns.slice(i + 1)];
  const rows = [];
  for (const r of t.rows) {
    const nested = r[i];
    const pre = r.slice(0, i);
    const post = r.slice(i + 1);
    if (!(nested instanceof MTable) || nested.rows.length === 0) {
      rows.push([...pre, ...list.map(() => (nested instanceof MErrorValue ? nested : null)), ...post]);
      continue;
    }
    const idx = list.map((n) => nested.col(n));
    for (const nr of nested.rows) rows.push([...pre, ...idx.map((k) => (k >= 0 ? nr[k] : null)), ...post]);
  }
  return new MTable(cols, rows);
}

function transformColumns(t, ops, missing = 0) {
  const list = ops.length && Array.isArray(ops[0]) ? ops : [ops];
  const cols = t.columns.map((c) => ({ ...c }));
  let rows = t.rows.map((r) => r.slice());
  for (const [name, fn, type] of list) {
    const i = colIndex(t, name, missing);
    if (i < 0) continue;
    need(fn, 'function', 'Table.TransformColumns', 2);
    cols[i] = { name, type: type ? typeName(type) : 'any' };
    rows = rows.map((r) => {
      if (!(r[i] instanceof MErrorValue)) r[i] = safe(() => call1(fn, r[i]));
      return r;
    });
  }
  return new MTable(cols, rows);
}

function addColumn(t, name, fn, type) {
  need(fn, 'function', 'Table.AddColumn', 3);
  if (t.col(name) >= 0) exprError(`The field '${name}' already exists in the record.`, name);
  const rows = t.rows.map((r) => [...r, safe(() => call1(fn, rowRecord(t, r)))]);
  return new MTable([...t.columns, { name, type: type ? typeName(type) : 'any' }], rows);
}

function fill(t, names, down) {
  const idx = asNames(names).map((n) => colIndex(t, n));
  const rows = t.rows.map((r) => r.slice());
  for (const i of idx) {
    let last = null;
    const order = down ? rows : [...rows].reverse();
    for (const r of order) {
      if (r[i] === null) r[i] = last;
      else last = r[i];
    }
  }
  return new MTable(t.columns, rows);
}

function distinct(t, criteria) {
  let idx = t.columns.map((_, i) => i);
  let ignoreCase = false;
  if (criteria instanceof MFunction) ignoreCase = textComparer(criteria);
  else if (criteria !== null && criteria !== undefined) {
    const list = Array.isArray(criteria) ? criteria : [criteria];
    const names = list.filter(isText);
    ignoreCase = list.some(textComparer) || list.some((x) => Array.isArray(x) && x.some(textComparer));
    if (names.length) idx = names.map((n) => colIndex(t, n));
  }
  const seen = new Set();
  const rows = t.rows.filter((r) => {
    const k = keyString(idx.map((i) => (ignoreCase && isText(r[i]) ? r[i].toLowerCase() : r[i])));
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return new MTable(t.columns, rows);
}

function rowsWithErrors(t, names, keep) {
  const idx = names ? asNames(names).map((n) => colIndex(t, n)) : t.columns.map((_, i) => i);
  return new MTable(t.columns, t.rows.filter((r) => idx.some((i) => r[i] instanceof MErrorValue) === keep));
}

function replaceValue(t, oldV, newV, replacer, names) {
  need(replacer, 'function', 'Table.ReplaceValue', 4);
  const idx = asNames(names).map((n) => colIndex(t, n));
  const rows = t.rows.map((r) => {
    const out = r.slice();
    for (const i of idx) if (!(out[i] instanceof MErrorValue)) out[i] = safe(() => callFunction(replacer, [out[i], oldV, newV]));
    return out;
  });
  return new MTable(t.columns, rows);
}

function tableFromRows(rows, columns) {
  const n = rows.length ? Math.max(...rows.map((r) => r.length)) : 0;
  let cols;
  if (Array.isArray(columns)) cols = columns.map((c) => ({ name: c, type: 'any' }));
  else if (isNum(columns)) cols = genericColumns(columns);
  else cols = genericColumns(n);
  return new MTable(cols, rows.map((r) => cols.map((_, i) => (r[i] === undefined ? null : r[i]))));
}

function tableFromRecords(records) {
  const names = [];
  for (const r of records) for (const n of need(r, 'record', 'Table.FromRecords', 1).names) if (!names.includes(n)) names.push(n);
  return new MTable(names.map((n) => ({ name: n, type: 'any' })), records.map((r) => names.map((n) => (r.has(n) ? r.values[r.index(n)] : null))));
}

// ---------------- list helpers

const nonNull = (l) => l.filter((v) => v !== null && v !== undefined);

function listNumbers(l, fnName) {
  return nonNull(need(l, 'list', fnName, 1)).map((v) => {
    if (v instanceof MErrorValue) throw new MException(v);
    if (!isNum(v)) exprError(`We cannot apply operator + to types ${typeOfValue(v)} and Number.`, fnName);
    return v;
  });
}

function listExtreme(l, fnName, sign) {
  const vals = nonNull(need(l, 'list', fnName, 1));
  if (!vals.length) return null;
  return vals.reduce((m, v) => (compareValues(v, m) * sign > 0 ? v : m));
}

function median(nums) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// ---------------- text helpers

const proper = (s) => s.toLowerCase().replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

function delimiterPos(s, d, index, fromEnd) {
  let pos = fromEnd ? s.length : -d.length;
  for (let k = 0; k <= index; k++) {
    pos = fromEnd ? s.lastIndexOf(d, pos - 1) : s.indexOf(d, pos + d.length);
    if (pos < 0) return -1;
  }
  return pos;
}

function indexArg(idx) {
  // Text.BeforeDelimiter(text, d, 1) or (text, d, {1, RelativePosition.FromEnd})
  if (Array.isArray(idx)) return { n: idx[0] ?? 0, fromEnd: idx[1] === 1 };
  return { n: idx ?? 0, fromEnd: false };
}

// ---------------- date helpers

const dmy = (d) => d.parts;
function addMonths(d, n) {
  const { y, m, d: day } = dmy(d);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return MDate.of(ny, nm, Math.min(day, last));
}
const startOfMonth = (d) => MDate.of(dmy(d).y, dmy(d).m, 1);
const endOfMonth = (d) => {
  const { y, m } = dmy(d);
  return MDate.of(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate());
};

function weekOfYear(d, firstDay = 0) {
  const { y } = dmy(d);
  const jan1 = MDate.of(y, 1, 1);
  const offset = (jan1.parts.dow - firstDay + 7) % 7;
  return Math.floor((d.days - jan1.days + offset) / 7) + 1;
}

// ---------------- registry

const F = {};
function def(name, sig, doc, fn) {
  F[name] = { sig, doc, fn };
}

// sources
def('File.Contents', '(path as text)', 'Đọc một tệp (trong trình mô phỏng: một tệp có sẵn của khóa).', ([path], ctx) => {
  const file = ctx.files?.[path] || ctx.files?.[String(path).split(/[\\/]/).pop()];
  if (!file) fail('DataSource.Error', `Could not find file '${path}'.`, path);
  return new MBinary(file);
});
def('Csv.Document', '(source, optional options)', 'Đọc nội dung CSV thành bảng Column1, Column2...', ([src, opts], ctx) => {
  const file = fileOf(src, ctx);
  if (file.kind !== 'csv') fail('DataFormat.Error', 'The file is not a CSV file.');
  let delimiter = ',';
  let columns = null;
  let quoteCsv = true;
  if (opts instanceof MRecord) {
    const get = (n) => (opts.has(n) ? opts.values[opts.index(n)] : undefined);
    if (isText(get('Delimiter'))) delimiter = get('Delimiter');
    if (isNum(get('Columns'))) columns = get('Columns');
    if (get('QuoteStyle') === 0) quoteCsv = true;
  } else if (isText(opts)) delimiter = opts;
  else if (isNum(opts)) columns = opts;
  const rows = csvParse(file.text, delimiter, quoteCsv);
  const n = columns ?? Math.max(1, ...rows.map((r) => r.length));
  return new MTable(genericColumns(n), rows.map((r) => Array.from({ length: n }, (_, i) => (i < r.length ? r[i] : null))));
});
def('Excel.Workbook', '(workbook, optional useHeaders, optional delayTypes)', 'Mở tệp Excel: trả về bảng các sheet (Name, Data, Item, Kind, Hidden).', ([src, useHeaders], ctx) => {
  const file = fileOf(src, ctx);
  if (file.kind !== 'xlsx') fail('DataFormat.Error', 'External table is not in the expected format.');
  const rows = file.sheets.map((s) => {
    const n = Math.max(1, ...s.rows.map((r) => r.length));
    let data = new MTable(genericColumns(n), s.rows.map((r) => Array.from({ length: n }, (_, i) => (r[i] === undefined ? null : r[i]))));
    if (useHeaders === true) data = promote(data);
    return [s.name, data, s.name, 'Sheet', false];
  });
  return new MTable(
    [{ name: 'Name', type: 'text' }, { name: 'Data', type: 'table' }, { name: 'Item', type: 'text' }, { name: 'Kind', type: 'text' }, { name: 'Hidden', type: 'logical' }],
    rows,
  );
});
def('#table', '(columns, rows)', 'Tạo bảng từ danh sách tên cột và danh sách dòng.', ([cols, rows]) => tableFromRows(need(rows, 'list', '#table', 2), cols instanceof MType ? null : cols));
def('#date', '(year, month, day)', 'Tạo giá trị ngày.', ([y, m, d]) => MDate.of(y, m, d) || exprError('The Date operation failed because the resulting value falls outside the range of allowed values.'));
def('#datetime', '(year, month, day, hour, minute, second)', 'Tạo ngày giờ (trình mô phỏng chỉ giữ phần ngày).', ([y, m, d]) => MDate.of(y, m, d));
def('#duration', '(days, hours, minutes, seconds)', 'Tạo khoảng thời gian.', ([d = 0, h = 0, mi = 0, s = 0]) => new MDuration(d + h / 24 + mi / 1440 + s / 86400));

// tables
def('Table.PromoteHeaders', '(table, optional options)', 'Dùng dòng đầu tiên làm tiêu đề cột (Use First Row as Headers).', ([t]) => promote(need(t, 'table', 'Table.PromoteHeaders', 1)));
def('Table.DemoteHeaders', '(table)', 'Đưa tiêu đề cột xuống thành dòng đầu tiên.', ([t]) => new MTable(genericColumns(t.columns.length), [t.names, ...t.rows]));
def('Table.TransformColumnTypes', '(table, typeTransformations, optional culture)', 'Đổi kiểu dữ liệu của cột (Changed Type).', ([t, ops, culture]) => transformTypes(need(t, 'table', 'Table.TransformColumnTypes', 1), ops, culture));
def('Table.SelectColumns', '(table, columns, optional missingField)', 'Chỉ giữ các cột được liệt kê, theo đúng thứ tự đó.', ([t, cols, mf]) => selectColumns(need(t, 'table', 'Table.SelectColumns', 1), cols, mf ?? 0));
def('Table.RemoveColumns', '(table, columns, optional missingField)', 'Xóa các cột.', ([t, cols, mf]) => removeColumns(need(t, 'table', 'Table.RemoveColumns', 1), cols, mf ?? 0));
def('Table.RenameColumns', '(table, renames, optional missingField)', 'Đổi tên cột: {{"cũ", "mới"}}.', ([t, r, mf]) => renameColumns(need(t, 'table', 'Table.RenameColumns', 1), r, mf ?? 0));
def('Table.ReorderColumns', '(table, columnOrder, optional missingField)', 'Sắp lại thứ tự cột.', ([t, order]) => {
  const names = asNames(order);
  const pos = names.map((n) => colIndex(t, n)).sort((a, b) => a - b);
  const idx = t.columns.map((_, i) => i);
  pos.forEach((p, k) => (idx[p] = t.col(names[k])));
  return new MTable(idx.map((i) => t.columns[i]), t.rows.map((r) => idx.map((i) => r[i])));
});
def('Table.TransformColumnNames', '(table, nameGenerator)', 'Đổi tên mọi cột bằng một hàm, ví dụ Text.Trim.', ([t, fn]) => {
  const names = t.columns.map((c) => call1(fn, c.name));
  return new MTable(t.columns.map((c, i) => ({ ...c, name: names[i] })), t.rows);
});
def('Table.SelectRows', '(table, condition)', 'Giữ các dòng thỏa điều kiện (Filtered Rows).', ([t, cond]) => {
  need(t, 'table', 'Table.SelectRows', 1);
  need(cond, 'function', 'Table.SelectRows', 2);
  return new MTable(t.columns, t.rows.filter((r) => asLogical(call1(cond, rowRecord(t, r))) === true));
});
def('Table.Distinct', '(table, optional equationCriteria)', 'Xóa dòng trùng (theo mọi cột hoặc các cột chỉ định).', ([t, c]) => distinct(need(t, 'table', 'Table.Distinct', 1), c));
def('Table.RemoveRowsWithErrors', '(table, optional columns)', 'Xóa dòng có ô lỗi.', ([t, c]) => rowsWithErrors(need(t, 'table', 'Table.RemoveRowsWithErrors', 1), c, false));
def('Table.SelectRowsWithErrors', '(table, optional columns)', 'Chỉ giữ dòng có ô lỗi (Keep Errors).', ([t, c]) => rowsWithErrors(need(t, 'table', 'Table.SelectRowsWithErrors', 1), c, true));
def('Table.ReplaceErrorValues', '(table, errorReplacement)', 'Thay ô lỗi bằng giá trị khác: {{"Cột", null}}.', ([t, reps]) => {
  const list = Array.isArray(reps[0]) ? reps : [reps];
  const rows = t.rows.map((r) => r.slice());
  for (const [name, v] of list) {
    const i = colIndex(t, name);
    rows.forEach((r) => {
      if (r[i] instanceof MErrorValue) r[i] = v;
    });
  }
  return new MTable(t.columns, rows);
});
def('Table.Skip', '(table, optional countOrCondition)', 'Bỏ N dòng đầu (Remove Top Rows).', ([t, n]) => countOrCondition(need(t, 'table', 'Table.Skip', 1), n, false));
def('Table.RemoveFirstN', '(table, optional countOrCondition)', 'Bỏ N dòng đầu.', ([t, n]) => countOrCondition(need(t, 'table', 'Table.RemoveFirstN', 1), n, false));
def('Table.FirstN', '(table, countOrCondition)', 'Giữ N dòng đầu (Keep Top Rows).', ([t, n]) => countOrCondition(need(t, 'table', 'Table.FirstN', 1), n, true));
def('Table.LastN', '(table, count)', 'Giữ N dòng cuối.', ([t, n]) => new MTable(t.columns, t.rows.slice(Math.max(0, t.rows.length - n))));
def('Table.RemoveLastN', '(table, optional count)', 'Bỏ N dòng cuối (Remove Bottom Rows).', ([t, n = 1]) => new MTable(t.columns, t.rows.slice(0, Math.max(0, t.rows.length - n))));
def('Table.Range', '(table, offset, optional count)', 'Lấy một đoạn dòng.', ([t, o, c]) => new MTable(t.columns, t.rows.slice(o, c == null ? undefined : o + c)));
def('Table.ReverseRows', '(table)', 'Đảo thứ tự dòng.', ([t]) => new MTable(t.columns, [...t.rows].reverse()));
def('Table.Sort', '(table, comparisonCriteria)', 'Sắp xếp: {{"Cột", Order.Descending}}.', ([t, c]) => sortTable(need(t, 'table', 'Table.Sort', 1), c));
def('Table.TransformColumns', '(table, transformOperations, optional default, optional missingField)', 'Biến đổi giá trị trong cột tại chỗ: {{"Cột", Text.Trim, type text}}.', ([t, ops, , mf]) => transformColumns(need(t, 'table', 'Table.TransformColumns', 1), ops, mf ?? 0));
def('Table.AddColumn', '(table, newColumnName, columnGenerator, optional columnType)', 'Thêm cột mới tính từ mỗi dòng (Custom Column).', ([t, n, fn, type]) => addColumn(need(t, 'table', 'Table.AddColumn', 1), need(n, 'text', 'Table.AddColumn', 2), fn, type));
def('Table.AddIndexColumn', '(table, newColumnName, optional initialValue, optional increment, optional columnType)', 'Thêm cột số thứ tự.', ([t, n, start = 0, step = 1]) => {
  if (t.col(n) >= 0) exprError(`The field '${n}' already exists in the record.`, n);
  return new MTable([...t.columns, { name: n, type: 'int64' }], t.rows.map((r, i) => [...r, (start ?? 0) + i * (step ?? 1)]));
});
def('Table.DuplicateColumn', '(table, columnName, newColumnName, optional columnType)', 'Nhân bản một cột.', ([t, c, n, type]) => {
  const i = colIndex(t, c);
  if (t.col(n) >= 0) exprError(`The field '${n}' already exists in the record.`, n);
  return new MTable([...t.columns, { name: n, type: type ? typeName(type) : t.columns[i].type }], t.rows.map((r) => [...r, r[i]]));
});
def('Table.CombineColumns', '(table, sourceColumns, combiner, column)', 'Gộp nhiều cột thành một (Merge Columns).', ([t, cols, combiner, name]) => {
  const idx = asNames(cols).map((n) => colIndex(t, n));
  const first = Math.min(...idx);
  const keep = t.columns.map((_, i) => i).filter((i) => !idx.includes(i));
  const before = keep.filter((i) => i < first);
  const after = keep.filter((i) => i > first);
  const newCols = [...before.map((i) => t.columns[i]), { name, type: 'text' }, ...after.map((i) => t.columns[i])];
  const rows = t.rows.map((r) => [...before.map((i) => r[i]), safe(() => call1(combiner, idx.map((i) => r[i]))), ...after.map((i) => r[i])]);
  return new MTable(newCols, rows);
});
def('Table.SplitColumn', '(table, sourceColumn, splitter, optional columnNamesOrNumber)', 'Tách một cột thành nhiều cột (Split Column).', ([t, c, sp, names]) => splitColumn(need(t, 'table', 'Table.SplitColumn', 1), c, need(sp, 'function', 'Table.SplitColumn', 3), names));
def('Table.ReplaceValue', '(table, oldValue, newValue, replacer, columnsToSearch)', 'Thay giá trị trong các cột (Replace Values).', ([t, o, n, rep, cols]) => replaceValue(need(t, 'table', 'Table.ReplaceValue', 1), o, n, rep, cols));
def('Table.FillDown', '(table, columns)', 'Điền giá trị null bằng giá trị phía trên (Fill Down).', ([t, c]) => fill(need(t, 'table', 'Table.FillDown', 1), c, true));
def('Table.FillUp', '(table, columns)', 'Điền giá trị null bằng giá trị phía dưới (Fill Up).', ([t, c]) => fill(need(t, 'table', 'Table.FillUp', 1), c, false));
def('Table.UnpivotOtherColumns', '(table, pivotColumns, attributeColumn, valueColumn)', 'Xoay các cột còn lại thành hai cột Attribute, Value.', ([t, keep, a, v]) => unpivot(need(t, 'table', 'Table.UnpivotOtherColumns', 1), keep, a, v, true));
def('Table.Unpivot', '(table, pivotColumns, attributeColumn, valueColumn)', 'Xoay các cột được chọn thành hai cột Attribute, Value.', ([t, cols, a, v]) => unpivot(need(t, 'table', 'Table.Unpivot', 1), cols, a, v, false));
def('Table.Pivot', '(table, pivotValues, attributeColumn, valueColumn, optional aggregationFunction)', 'Xoay giá trị của một cột thành nhiều cột (Pivot Column).', ([t, vals, a, v, agg]) => pivotTable(need(t, 'table', 'Table.Pivot', 1), need(vals, 'list', 'Table.Pivot', 2), a, v, agg));
def('Table.Combine', '(tables, optional columns)', 'Nối dòng của nhiều bảng (Append).', ([list]) => combineTables(list));
def('Table.NestedJoin', '(table1, key1, table2, key2, newColumnName, optional joinKind)', 'Ghép hai bảng theo khóa, kết quả là một cột chứa bảng (Merge Queries).', ([t1, k1, t2, k2, n, kind]) => nestedJoin(t1, k1, t2, k2, n, kind ?? 1));
def('Table.ExpandTableColumn', '(table, column, columnNames, optional newColumnNames)', 'Bung cột chứa bảng thành các cột thường (Expand).', ([t, c, names, nn]) => expandTableColumn(need(t, 'table', 'Table.ExpandTableColumn', 1), c, names, nn));
def('Table.ExpandRecordColumn', '(table, column, fieldNames, optional newColumnNames)', 'Bung cột chứa record thành các cột.', ([t, c, names, nn]) => {
  const i = colIndex(t, c);
  const list = asNames(names);
  const out = asNames(nn) || list;
  const cols = [...t.columns.slice(0, i), ...out.map((n) => ({ name: n, type: 'any' })), ...t.columns.slice(i + 1)];
  const rows = t.rows.map((r) => {
    const rec = r[i];
    const vals = list.map((n) => (rec instanceof MRecord && rec.has(n) ? rec.values[rec.index(n)] : null));
    return [...r.slice(0, i), ...vals, ...r.slice(i + 1)];
  });
  return new MTable(cols, rows);
});
def('Table.Group', '(table, key, aggregatedColumns, optional groupKind, optional comparer)', 'Gom nhóm và tổng hợp (Group By).', ([t, k, aggs]) => groupTable(need(t, 'table', 'Table.Group', 1), k, need(aggs, 'list', 'Table.Group', 3)));
def('Table.RowCount', '(table)', 'Số dòng của bảng.', ([t]) => need(t, 'table', 'Table.RowCount', 1).rows.length);
def('Table.ColumnCount', '(table)', 'Số cột của bảng.', ([t]) => need(t, 'table', 'Table.ColumnCount', 1).columns.length);
def('Table.ColumnNames', '(table)', 'Danh sách tên cột.', ([t]) => need(t, 'table', 'Table.ColumnNames', 1).names);
def('Table.Column', '(table, column)', 'Lấy một cột dưới dạng list.', ([t, c]) => fieldOf(need(t, 'table', 'Table.Column', 1), c));
def('Table.IsEmpty', '(table)', 'Bảng có rỗng không.', ([t]) => need(t, 'table', 'Table.IsEmpty', 1).rows.length === 0);
def('Table.First', '(table, optional default)', 'Dòng đầu tiên dưới dạng record.', ([t, d]) => (t.rows.length ? rowRecord(t, t.rows[0]) : d ?? null));
def('Table.Last', '(table, optional default)', 'Dòng cuối cùng dưới dạng record.', ([t, d]) => (t.rows.length ? rowRecord(t, t.rows[t.rows.length - 1]) : d ?? null));
def('Table.FromRows', '(rows, optional columns)', 'Tạo bảng từ list các dòng.', ([rows, cols]) => tableFromRows(rows, cols));
def('Table.FromRecords', '(records)', 'Tạo bảng từ list các record.', ([recs]) => tableFromRecords(need(recs, 'list', 'Table.FromRecords', 1)));
def('Table.ToRecords', '(table)', 'Chuyển bảng thành list các record.', ([t]) => t.rows.map((r) => rowRecord(t, r)));
def('Table.ToRows', '(table)', 'Chuyển bảng thành list các dòng.', ([t]) => t.rows.map((r) => r.slice()));
def('Table.Buffer', '(table)', 'Giữ bảng trong bộ nhớ (trong trình mô phỏng không làm gì).', ([t]) => t);
def('Table.Max', '(table, comparisonCriteria, optional default)', 'Dòng có giá trị lớn nhất.', ([t, c, d]) => {
  const s = sortTable(t, [[c, 1]]);
  return s.rows.length ? rowRecord(s, s.rows[0]) : d ?? null;
});
def('Table.Min', '(table, comparisonCriteria, optional default)', 'Dòng có giá trị nhỏ nhất.', ([t, c, d]) => {
  const s = sortTable(t, [[c, 0]]);
  return s.rows.length ? rowRecord(s, s.rows[0]) : d ?? null;
});

// splitters, combiners, replacers, comparers
def('Splitter.SplitTextByDelimiter', '(delimiter, optional quoteStyle)', 'Hàm tách chuỗi theo dấu phân cách ở mọi vị trí.', ([d, q]) => splitByDelimiter(need(d, 'text', 'Splitter.SplitTextByDelimiter', 1), q));
def('Splitter.SplitTextByEachDelimiter', '(delimiters, optional quoteStyle, optional startAtEnd)', 'Hàm tách chuỗi lần lượt theo từng dấu (tách ở dấu đầu tiên hoặc cuối cùng).', ([ds, q, end]) => splitByEachDelimiter(need(ds, 'list', 'Splitter.SplitTextByEachDelimiter', 1), q, end === true));
def('Splitter.SplitTextByPositions', '(positions)', 'Hàm tách chuỗi theo vị trí ký tự.', ([pos]) => new MFunction(([v]) => {
  if (v === null) return [null];
  return pos.map((p, i) => v.slice(p, i + 1 < pos.length ? pos[i + 1] : undefined));
}));
def('Combiner.CombineTextByDelimiter', '(delimiter, optional quoteStyle)', 'Hàm gộp list chuỗi bằng dấu phân cách.', ([d]) => new MFunction(([list]) => list.map((v) => (v === null ? '' : isText(v) ? v : displayValue(v))).join(d)));
def('Replacer.ReplaceText', '(text, old, new)', 'Thay một đoạn chữ bên trong chuỗi.', ([v, o, n]) => {
  if (v === null || !isText(v) || !isText(o) || o === '') return v;
  return v.split(o).join(n ?? '');
});
def('Replacer.ReplaceValue', '(value, old, new)', 'Thay cả giá trị nếu bằng đúng giá trị cũ.', ([v, o, n]) => (valueEquals(v, o) ? n : v));

// lists
def('List.Sum', '(list)', 'Tổng các giá trị khác null.', ([l]) => {
  const n = listNumbers(l, 'List.Sum');
  return n.length ? n.reduce((a, b) => a + b, 0) : null;
});
def('List.Average', '(list)', 'Trung bình các giá trị khác null.', ([l]) => {
  const n = listNumbers(l, 'List.Average');
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
});
def('List.Median', '(list)', 'Trung vị.', ([l]) => median(listNumbers(l, 'List.Median')));
def('List.Min', '(list, optional default)', 'Giá trị nhỏ nhất (bỏ qua null).', ([l, d]) => listExtreme(l, 'List.Min', -1) ?? d ?? null);
def('List.Max', '(list, optional default)', 'Giá trị lớn nhất (bỏ qua null).', ([l, d]) => listExtreme(l, 'List.Max', 1) ?? d ?? null);
def('List.Count', '(list)', 'Số phần tử (kể cả null).', ([l]) => need(l, 'list', 'List.Count', 1).length);
def('List.NonNullCount', '(list)', 'Số phần tử khác null.', ([l]) => nonNull(need(l, 'list', 'List.NonNullCount', 1)).length);
def('List.Distinct', '(list, optional equationCriteria)', 'Bỏ phần tử trùng.', ([l, c]) => {
  const ic = textComparer(c);
  const seen = new Set();
  return need(l, 'list', 'List.Distinct', 1).filter((v) => {
    const k = keyString([ic && isText(v) ? v.toLowerCase() : v]);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
});
def('List.Contains', '(list, value, optional equationCriteria)', 'List có chứa giá trị không.', ([l, v, c]) => need(l, 'list', 'List.Contains', 1).some((x) => valueEquals(x, v, textComparer(c))));
def('List.Select', '(list, selection)', 'Lọc phần tử theo điều kiện.', ([l, f]) => need(l, 'list', 'List.Select', 1).filter((v) => asLogical(call1(f, v)) === true));
def('List.Transform', '(list, transform)', 'Biến đổi từng phần tử.', ([l, f]) => need(l, 'list', 'List.Transform', 1).map((v) => call1(f, v)));
def('List.First', '(list, optional default)', 'Phần tử đầu tiên.', ([l, d]) => (l.length ? l[0] : d ?? null));
def('List.Last', '(list, optional default)', 'Phần tử cuối cùng.', ([l, d]) => (l.length ? l[l.length - 1] : d ?? null));
def('List.FirstN', '(list, count)', 'N phần tử đầu.', ([l, n]) => l.slice(0, n));
def('List.Range', '(list, offset, optional count)', 'Một đoạn của list.', ([l, o, c]) => l.slice(o, c == null ? undefined : o + c));
def('List.Sort', '(list, optional comparisonCriteria)', 'Sắp xếp list.', ([l, o]) => {
  const s = [...l].sort(compareValues);
  return o === 1 ? s.reverse() : s;
});
def('List.Reverse', '(list)', 'Đảo list.', ([l]) => [...l].reverse());
def('List.RemoveNulls', '(list)', 'Bỏ các null.', ([l]) => nonNull(l));
def('List.IsEmpty', '(list)', 'List có rỗng không.', ([l]) => need(l, 'list', 'List.IsEmpty', 1).length === 0);
def('List.RemoveMatchingItems', '(list1, list2)', 'Bỏ khỏi list1 các phần tử có trong list2.', ([a, b]) => a.filter((v) => !b.some((x) => valueEquals(x, v))));
def('List.Combine', '(lists)', 'Nối nhiều list.', ([ls]) => ls.flat());
def('List.PositionOf', '(list, value)', 'Vị trí của giá trị (-1 nếu không có).', ([l, v]) => l.findIndex((x) => valueEquals(x, v)));
def('List.AnyTrue', '(list)', 'Có phần tử nào là true.', ([l]) => l.some((v) => v === true));
def('List.AllTrue', '(list)', 'Mọi phần tử đều true.', ([l]) => l.every((v) => v === true));
def('List.Numbers', '(start, count, optional increment)', 'Dãy số.', ([s, c, inc = 1]) => Array.from({ length: c }, (_, i) => s + i * (inc ?? 1)));
def('List.Dates', '(start, count, step)', 'Dãy ngày liên tiếp.', ([s, c, step]) => Array.from({ length: c }, (_, i) => new MDate(dateOf(s, 'List.Dates').days + i * Math.round(step.days))));

// text
const T1 = (name, doc, f) => def(name, '(text)', doc, ([v]) => (v === null ? null : f(textOf(v, name))));
T1('Text.Upper', 'Chữ in hoa (UPPERCASE).', (s) => s.toUpperCase());
T1('Text.Lower', 'Chữ thường (lowercase).', (s) => s.toLowerCase());
T1('Text.Proper', 'Viết hoa chữ cái đầu mỗi từ (Capitalize Each Word).', proper);
def('Text.Trim', '(text, optional trim)', 'Bỏ khoảng trắng ở đầu và cuối (Trim).', ([v, chars]) => {
  if (v === null) return null;
  const s = textOf(v, 'Text.Trim');
  if (chars == null) return s.replace(/^\s+|\s+$/g, '');
  const set = Array.isArray(chars) ? chars : [chars];
  let a = 0;
  let b = s.length;
  while (a < b && set.includes(s[a])) a++;
  while (b > a && set.includes(s[b - 1])) b--;
  return s.slice(a, b);
});
T1('Text.TrimStart', 'Bỏ khoảng trắng ở đầu.', (s) => s.replace(/^\s+/, ''));
T1('Text.TrimEnd', 'Bỏ khoảng trắng ở cuối.', (s) => s.replace(/\s+$/, ''));
T1('Text.Clean', 'Bỏ ký tự điều khiển không in được (Clean).', (s) => [...s].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127).join(''));
T1('Text.Length', 'Số ký tự.', (s) => s.length);
T1('Text.Reverse', 'Đảo chuỗi.', (s) => [...s].reverse().join(''));
def('Text.Start', '(text, count)', 'N ký tự đầu (First Characters).', ([v, n]) => (v === null ? null : textOf(v, 'Text.Start').slice(0, n)));
def('Text.End', '(text, count)', 'N ký tự cuối (Last Characters).', ([v, n]) => (v === null ? null : textOf(v, 'Text.End').slice(Math.max(0, v.length - n))));
def('Text.Middle', '(text, start, optional count)', 'Đoạn ký tự từ vị trí start (tính từ 0).', ([v, s, n]) => (v === null ? null : textOf(v, 'Text.Middle').slice(s, n == null ? undefined : s + n)));
def('Text.Range', '(text, offset, optional count)', 'Đoạn ký tự từ offset (tính từ 0).', ([v, s, n]) => {
  if (v === null) return null;
  const t = textOf(v, 'Text.Range');
  if (s > t.length || (n != null && s + n > t.length)) exprError('The offset and count are out of range.', t);
  return t.slice(s, n == null ? undefined : s + n);
});
def('Text.Contains', '(text, substring, optional comparer)', 'Chuỗi có chứa đoạn con không.', ([v, sub, c]) => {
  if (v === null) return null;
  const t = textOf(v, 'Text.Contains');
  return textComparer(c) ? t.toLowerCase().includes(String(sub).toLowerCase()) : t.includes(sub);
});
def('Text.StartsWith', '(text, substring, optional comparer)', 'Chuỗi bắt đầu bằng đoạn con.', ([v, sub, c]) => {
  if (v === null) return null;
  const t = textOf(v, 'Text.StartsWith');
  return textComparer(c) ? t.toLowerCase().startsWith(String(sub).toLowerCase()) : t.startsWith(sub);
});
def('Text.EndsWith', '(text, substring, optional comparer)', 'Chuỗi kết thúc bằng đoạn con.', ([v, sub, c]) => {
  if (v === null) return null;
  const t = textOf(v, 'Text.EndsWith');
  return textComparer(c) ? t.toLowerCase().endsWith(String(sub).toLowerCase()) : t.endsWith(sub);
});
def('Text.Replace', '(text, old, new)', 'Thay mọi đoạn old bằng new.', ([v, o, n]) => (v === null ? null : o === '' ? v : textOf(v, 'Text.Replace').split(o).join(n)));
def('Text.Remove', '(text, removeChars)', 'Bỏ các ký tự trong danh sách.', ([v, chars]) => {
  if (v === null) return null;
  const set = Array.isArray(chars) ? chars : [chars];
  return [...textOf(v, 'Text.Remove')].filter((c) => !set.includes(c)).join('');
});
def('Text.Select', '(text, selectChars)', 'Chỉ giữ các ký tự trong danh sách.', ([v, chars]) => {
  if (v === null) return null;
  const set = Array.isArray(chars) ? chars : [chars];
  return [...textOf(v, 'Text.Select')].filter((c) => set.includes(c)).join('');
});
def('Text.Split', '(text, separator)', 'Tách chuỗi thành list.', ([v, s]) => textOf(v, 'Text.Split').split(s));
def('Text.Combine', '(texts, optional separator)', 'Gộp list chuỗi (bỏ qua null).', ([l, s]) => nonNull(need(l, 'list', 'Text.Combine', 1)).map((v) => textOf(v, 'Text.Combine')).join(s ?? ''));
def('Text.PadStart', '(text, count, optional character)', 'Thêm ký tự vào đầu cho đủ độ dài.', ([v, n, c]) => (v === null ? null : textOf(v, 'Text.PadStart').padStart(n, c ?? ' ')));
def('Text.PadEnd', '(text, count, optional character)', 'Thêm ký tự vào cuối cho đủ độ dài.', ([v, n, c]) => (v === null ? null : textOf(v, 'Text.PadEnd').padEnd(n, c ?? ' ')));
def('Text.PositionOf', '(text, substring)', 'Vị trí đoạn con (-1 nếu không có).', ([v, s]) => textOf(v, 'Text.PositionOf').indexOf(s));
def('Text.BeforeDelimiter', '(text, delimiter, optional index)', 'Phần trước dấu phân cách (Text Before Delimiter).', ([v, d, idx]) => {
  if (v === null) return null;
  const s = textOf(v, 'Text.BeforeDelimiter');
  const { n, fromEnd } = indexArg(idx);
  const p = delimiterPos(s, d, n, fromEnd);
  return p < 0 ? s : s.slice(0, p);
});
def('Text.AfterDelimiter', '(text, delimiter, optional index)', 'Phần sau dấu phân cách (Text After Delimiter).', ([v, d, idx]) => {
  if (v === null) return null;
  const s = textOf(v, 'Text.AfterDelimiter');
  const { n, fromEnd } = indexArg(idx);
  const p = delimiterPos(s, d, n, fromEnd);
  return p < 0 ? '' : s.slice(p + d.length);
});
def('Text.BetweenDelimiters', '(text, startDelimiter, endDelimiter)', 'Phần nằm giữa hai dấu (Text Between Delimiters).', ([v, a, b]) => {
  if (v === null) return null;
  const s = textOf(v, 'Text.BetweenDelimiters');
  const p = s.indexOf(a);
  if (p < 0) return '';
  const rest = s.slice(p + a.length);
  const q = rest.indexOf(b);
  return q < 0 ? rest : rest.slice(0, q);
});
def('Text.From', '(value, optional culture)', 'Chuyển giá trị thành chữ.', ([v, c]) => (v === null ? null : convertOrThrow(v, 'text', c)));
def('Text.Repeat', '(text, count)', 'Lặp chuỗi.', ([v, n]) => textOf(v, 'Text.Repeat').repeat(n));
def('Character.FromNumber', '(number)', 'Ký tự theo mã số.', ([n]) => String.fromCharCode(n));

// numbers
def('Number.From', '(value, optional culture)', 'Chuyển giá trị thành số.', ([v, c]) => convertOrThrow(v, 'number', c));
def('Number.FromText', '(text, optional culture)', 'Chuyển chữ thành số.', ([v, c]) => convertOrThrow(textOf(v, 'Number.FromText'), 'number', c));
def('Int64.From', '(value, optional culture)', 'Chuyển thành số nguyên (làm tròn kiểu ngân hàng).', ([v, c]) => convertOrThrow(v, 'int64', c));
def('Currency.From', '(value, optional culture)', 'Chuyển thành số thập phân cố định.', ([v, c]) => convertOrThrow(v, 'currency', c));
def('Number.Round', '(number, optional digits, optional roundingMode)', 'Làm tròn (mặc định làm tròn về số chẵn gần nhất khi đúng ,5).', ([v, d = 0, mode]) => {
  const n = numOf(v, 'Number.Round');
  if (n === null) return null;
  const f = 10 ** (d ?? 0);
  if (mode === 2) return (Math.sign(n) * Math.round(Math.abs(n) * f)) / f;
  if (mode === 0) return Math.ceil(n * f) / f;
  if (mode === 1) return Math.floor(n * f) / f;
  if (mode === 3) return Math.trunc(n * f) / f;
  return roundHalfEven(n, d ?? 0);
});
def('Number.RoundUp', '(number, optional digits)', 'Làm tròn lên.', ([v, d = 0]) => (v === null ? null : Math.ceil(numOf(v, 'Number.RoundUp') * 10 ** (d ?? 0) - 1e-9) / 10 ** (d ?? 0)));
def('Number.RoundDown', '(number, optional digits)', 'Làm tròn xuống.', ([v, d = 0]) => (v === null ? null : Math.floor(numOf(v, 'Number.RoundDown') * 10 ** (d ?? 0) + 1e-9) / 10 ** (d ?? 0)));
def('Number.Abs', '(number)', 'Giá trị tuyệt đối.', ([v]) => (v === null ? null : Math.abs(numOf(v, 'Number.Abs'))));
def('Number.Mod', '(number, divisor)', 'Phần dư.', ([a, b]) => (a === null || b === null ? null : numOf(a, 'Number.Mod') % b));
def('Number.IntegerDivide', '(number1, number2)', 'Chia lấy phần nguyên.', ([a, b]) => (a === null || b === null ? null : Math.trunc(numOf(a, 'Number.IntegerDivide') / b)));
def('Number.Power', '(number, power)', 'Lũy thừa.', ([a, b]) => (a === null ? null : numOf(a, 'Number.Power') ** b));
def('Number.Sqrt', '(number)', 'Căn bậc hai.', ([a]) => (a === null ? null : Math.sqrt(numOf(a, 'Number.Sqrt'))));
def('Number.Sign', '(number)', 'Dấu của số.', ([a]) => (a === null ? null : Math.sign(numOf(a, 'Number.Sign'))));
def('Number.ToText', '(number, optional format, optional culture)', 'Chuyển số thành chữ.', ([v]) => (v === null ? null : numberToText(numOf(v, 'Number.ToText'))));
def('Value.Is', '(value, type)', 'Giá trị có thuộc kiểu không.', ([v, t]) => (t.name === 'any' ? true : t.name === 'text' ? isText(v) : t.name === 'number' || t.name === 'int64' ? isNum(v) : t.name === 'date' ? v instanceof MDate : false));

// logical
def('Logical.From', '(value)', 'Chuyển thành TRUE/FALSE.', ([v]) => convertOrThrow(v, 'logical'));
def('Logical.FromText', '(text)', 'Chuyển chữ "true"/"false" thành logic.', ([v]) => convertOrThrow(v, 'logical'));

// dates
const D1 = (name, doc, f) => def(name, '(date)', doc, ([v]) => (v === null ? null : f(dateOf(v, name))));
D1('Date.Year', 'Năm của ngày.', (d) => d.parts.y);
D1('Date.Month', 'Tháng (1 đến 12).', (d) => d.parts.m);
D1('Date.Day', 'Ngày trong tháng.', (d) => d.parts.d);
D1('Date.QuarterOfYear', 'Quý (1 đến 4).', (d) => Math.ceil(d.parts.m / 3));
D1('Date.DayOfYear', 'Thứ tự ngày trong năm.', (d) => d.days - MDate.of(d.parts.y, 1, 1).days + 1);
D1('Date.StartOfMonth', 'Ngày đầu tháng.', startOfMonth);
D1('Date.EndOfMonth', 'Ngày cuối tháng.', endOfMonth);
D1('Date.StartOfYear', 'Ngày đầu năm.', (d) => MDate.of(d.parts.y, 1, 1));
D1('Date.EndOfYear', 'Ngày cuối năm.', (d) => MDate.of(d.parts.y, 12, 31));
D1('Date.StartOfQuarter', 'Ngày đầu quý.', (d) => MDate.of(d.parts.y, Math.floor((d.parts.m - 1) / 3) * 3 + 1, 1));
D1('Date.EndOfQuarter', 'Ngày cuối quý.', (d) => endOfMonth(MDate.of(d.parts.y, Math.floor((d.parts.m - 1) / 3) * 3 + 3, 1)));
D1('Date.DaysInMonth', 'Số ngày trong tháng.', (d) => endOfMonth(d).parts.d);
D1('Date.IsLeapYear', 'Năm nhuận không.', (d) => new Date(Date.UTC(d.parts.y, 1, 29)).getUTCMonth() === 1);
def('Date.MonthName', '(date, optional culture)', 'Tên tháng, ví dụ January.', ([v, c]) => (v === null ? null : monthName(dateOf(v, 'Date.MonthName').parts.m, c)));
def('Date.DayOfWeekName', '(date, optional culture)', 'Tên thứ, ví dụ Monday.', ([v, c]) => (v === null ? null : dayName(dateOf(v, 'Date.DayOfWeekName').parts.dow, c)));
def('Date.DayOfWeek', '(date, optional firstDayOfWeek)', 'Thứ trong tuần dạng số, bắt đầu từ 0.', ([v, first]) => (v === null ? null : (dateOf(v, 'Date.DayOfWeek').parts.dow - (first ?? 0) + 7) % 7));
def('Date.WeekOfYear', '(date, optional firstDayOfWeek)', 'Tuần trong năm.', ([v, first]) => (v === null ? null : weekOfYear(dateOf(v, 'Date.WeekOfYear'), first ?? 0)));
def('Date.StartOfWeek', '(date, optional firstDayOfWeek)', 'Ngày đầu tuần.', ([v, first]) => (v === null ? null : new MDate(v.days - ((v.parts.dow - (first ?? 0) + 7) % 7))));
def('Date.AddDays', '(date, days)', 'Cộng thêm ngày.', ([v, n]) => (v === null ? null : new MDate(dateOf(v, 'Date.AddDays').days + n)));
def('Date.AddMonths', '(date, months)', 'Cộng thêm tháng.', ([v, n]) => (v === null ? null : addMonths(dateOf(v, 'Date.AddMonths'), n)));
def('Date.AddYears', '(date, years)', 'Cộng thêm năm.', ([v, n]) => (v === null ? null : addMonths(dateOf(v, 'Date.AddYears'), 12 * n)));
def('Date.From', '(value, optional culture)', 'Chuyển giá trị thành ngày.', ([v, c]) => convertOrThrow(v, 'date', c));
def('Date.FromText', '(text, optional options)', 'Chuyển chữ thành ngày (có thể chỉ định Culture).', ([v, o]) => {
  if (v === null) return null;
  const d = parseDate(textOf(v, 'Date.FromText'), o);
  if (!(d instanceof MDate)) fail('DataFormat.Error', "We couldn't parse the input provided as a Date value.", v);
  return d;
});
def('Date.ToText', '(date, optional options, optional culture)', 'Định dạng ngày thành chữ, ví dụ [Format="yyyy-MM"].', ([v, o, c]) => {
  if (v === null) return null;
  const d = dateOf(v, 'Date.ToText');
  if (isText(o)) return dateToText(d, c, o);
  if (o instanceof MRecord) {
    const fmt = o.has('Format') ? o.values[o.index('Format')] : null;
    const cul = o.has('Culture') ? o.values[o.index('Culture')] : c;
    return dateToText(d, cul, fmt);
  }
  return dateToText(d, c);
});
def('Duration.Days', '(duration)', 'Số ngày nguyên của khoảng thời gian.', ([v]) => (v === null ? null : Math.trunc(v.days)));
def('Duration.TotalDays', '(duration)', 'Tổng số ngày (có phần lẻ).', ([v]) => (v === null ? null : v.days));

// records
def('Record.Field', '(record, field)', 'Lấy một trường của record.', ([r, f]) => fieldOf(need(r, 'record', 'Record.Field', 1), f));
def('Record.FieldNames', '(record)', 'Danh sách tên trường.', ([r]) => need(r, 'record', 'Record.FieldNames', 1).names);
def('Record.FieldValues', '(record)', 'Danh sách giá trị của record.', ([r]) => need(r, 'record', 'Record.FieldValues', 1).values);
def('Record.FromList', '(list, fields)', 'Tạo record từ list giá trị và list tên.', ([l, f]) => new MRecord(f, l));
def('Record.ToList', '(record)', 'Danh sách giá trị của record.', ([r]) => r.values);

// operators as functions, handy in List.Accumulate-free code
def('Value.Add', '(a, b)', 'a + b.', ([a, b]) => binary('+', a, b));

// ---------------- constants (enums and types)

function comparer(ignoreCase) {
  const f = new MFunction(([a, b]) => {
    const x = ignoreCase && isText(a) ? a.toLowerCase() : a;
    const y = ignoreCase && isText(b) ? b.toLowerCase() : b;
    return compareValues(x, y);
  });
  f.ignoreCase = ignoreCase;
  return f;
}

export const CONSTANTS = {
  'Order.Ascending': 0,
  'Order.Descending': 1,
  'JoinKind.Inner': 0,
  'JoinKind.LeftOuter': 1,
  'JoinKind.RightOuter': 2,
  'JoinKind.FullOuter': 3,
  'JoinKind.LeftAnti': 4,
  'JoinKind.RightAnti': 5,
  'QuoteStyle.None': 0,
  'QuoteStyle.Csv': 1,
  'MissingField.Error': 0,
  'MissingField.Ignore': 1,
  'MissingField.UseNull': 2,
  'ExtraValues.List': 0,
  'ExtraValues.Error': 1,
  'ExtraValues.Ignore': 2,
  'Occurrence.First': 0,
  'Occurrence.Last': 1,
  'Occurrence.All': 2,
  'RelativePosition.FromStart': 0,
  'RelativePosition.FromEnd': 1,
  'RoundingMode.Up': 0,
  'RoundingMode.Down': 1,
  'RoundingMode.AwayFromZero': 2,
  'RoundingMode.TowardZero': 3,
  'RoundingMode.ToEven': 4,
  'GroupKind.Global': 1,
  'GroupKind.Local': 0,
  'Day.Sunday': 0,
  'Day.Monday': 1,
  'Day.Tuesday': 2,
  'Day.Wednesday': 3,
  'Day.Thursday': 4,
  'Day.Friday': 5,
  'Day.Saturday': 6,
  'TextEncoding.Utf8': 65001,
  'TextEncoding.Windows': 1252,
  'Comparer.Ordinal': comparer(false),
  'Comparer.OrdinalIgnoreCase': comparer(true),
  'Int64.Type': new MType('int64'),
  'Int32.Type': new MType('int64'),
  'Number.Type': new MType('number'),
  'Currency.Type': new MType('currency'),
  'Percentage.Type': new MType('percentage'),
  'Text.Type': new MType('text'),
  'Date.Type': new MType('date'),
  'Logical.Type': new MType('logical'),
  'Table.Type': new MType('table'),
  '#infinity': Infinity,
  '#nan': NaN,
};

// name -> MFunction (or constant) for a given evaluation context (files etc.)
export function makeGlobals(ctx) {
  const cache = new Map();
  return (name) => {
    if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) return CONSTANTS[name];
    const entry = F[name];
    if (!entry) return undefined;
    if (!cache.has(name)) cache.set(name, new MFunction((args) => entry.fn(args, ctx), name));
    return cache.get(name);
  };
}

export const FUNCTION_CATALOG = Object.entries(F)
  .filter(([n]) => !n.startsWith('#') || ['#date', '#table', '#duration'].includes(n))
  .map(([name, e]) => ({ name, signature: `${name}${e.sig}`, doc: e.doc }));

export const CONSTANT_NAMES = Object.keys(CONSTANTS).filter((n) => !n.startsWith('#'));
