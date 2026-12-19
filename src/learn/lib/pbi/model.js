// Power BI data model lab: the learner edits relationships, column properties and security
// roles over the DAX track's data; everything is evaluated by the DAX simulator.
//
// state = {
//   rels:      [{ from: 'Sales[ProductKey]', to: 'Product[ProductKey]', active: true, cross: 'single' | 'both' }]
//              (from = many side, to = one side; a one-to-one relationship is stored with cross 'both')
//   sortBy:    { 'Date[Month]': 'MonthNumber' }
//   hidden:    ['Sales[ProductKey]']
//   dateTable: 'Date' | null          (Mark as date table, on the table's [Date] column)
//   roles:     [{ name: 'Miền Bắc', filters: { Customer: 'Customer[Region] = "Miền Bắc"' } }]
//   layout:    { Sales: { x, y } }     (diagram positions, never graded)
// }
import { createModel, runMeasure, runQuery, plain } from '../dax/index.js';
import { Engine } from '../dax/engine.js';
import { parseExpression, DaxError } from '../dax/parser.js';
import { valueKey } from '../dax/values.js';

export const DEFAULT_USER = 'lan@vidu.vn';

// Security table used by dynamic RLS exercises. Not related to any table.
export const STAFF = {
  name: 'Staff',
  description: 'Nhân viên kinh doanh và vùng phụ trách (dùng cho RLS động).',
  key: 'Email',
  columns: [
    { name: 'Email', type: 'text', description: 'Tài khoản đăng nhập, khớp với USERPRINCIPALNAME().' },
    { name: 'StaffName', type: 'text', description: 'Tên nhân viên.' },
    { name: 'Region', type: 'text', description: 'Vùng phụ trách. "Tất cả" là quản lý xem mọi vùng.' },
  ],
  rows: [
    ['lan@vidu.vn', 'Nguyễn Thị Lan', 'Miền Bắc'],
    ['minh@vidu.vn', 'Trần Văn Minh', 'Miền Nam'],
    ['hoa@vidu.vn', 'Lê Thị Hoa', 'Miền Trung'],
    ['tuan@vidu.vn', 'Phạm Anh Tuấn', 'Miền Nam'],
    ['giamdoc@vidu.vn', 'Võ Minh Quân', 'Tất cả'],
  ],
};
export const STAFF_EMAILS = STAFF.rows.map((r) => r[0]);

// The DAX track's model.json plus the Staff table.
export function augmentBase(json) {
  return { ...json, tables: [...json.tables, STAFF] };
}

// ---------------------------------------------------------------- column references
export function parseRef(text) {
  const m = /^\s*(?:'([^']+)'|([^[]+?))\s*\[([^\]]+)\]\s*$/.exec(String(text));
  if (!m) return null;
  return { table: m[1] || m[2], column: m[3] };
}
export const refOf = (table, column) => `${table}[${column}]`;
export function normRef(text) {
  const r = parseRef(text);
  return r ? refOf(r.table, r.column) : String(text);
}
const lc = (s) => String(s).toLowerCase();
const relKey = (r) => `${lc(normRef(r.from))}>${lc(normRef(r.to))}`;

export function tableDef(base, name) {
  return base.tables.find((t) => lc(t.name) === lc(name)) || null;
}
export function columnDef(base, ref) {
  const r = parseRef(ref);
  const t = r && tableDef(base, r.table);
  const i = t ? t.columns.findIndex((c) => lc(c.name) === lc(r.column)) : -1;
  return i < 0 ? null : { table: t, column: t.columns[i], index: i };
}

// ---------------------------------------------------------------- default states
// The finished model of the DAX track, expressed as a lab state.
export function fullState(base) {
  const sortBy = {};
  for (const t of base.tables) for (const c of t.columns) if (c.sortBy) sortBy[refOf(t.name, c.name)] = c.sortBy;
  return {
    rels: (base.relationships || []).map((r) => ({
      from: normRef(r.from),
      to: normRef(r.to),
      active: r.active !== false,
      cross: r.crossFilter === 'both' ? 'both' : 'single',
    })),
    sortBy,
    hidden: [],
    dateTable: base.dateTable ? base.dateTable.table : null,
    roles: [],
  };
}

// Build a state from a description relative to the full model:
// { rels: 'none' | 'keep' | [...], drop: [ref pairs], add: [...], sortBy, hidden, dateTable, roles }
export function makeState(base, spec = {}) {
  const full = fullState(base);
  let rels = spec.rels === 'none' ? [] : Array.isArray(spec.rels) ? spec.rels.map(normRel) : full.rels;
  if (spec.drop) {
    const drop = new Set(spec.drop.map((d) => relKey({ from: d[0], to: d[1] })));
    rels = rels.filter((r) => !drop.has(relKey(r)));
  }
  if (spec.change) rels = rels.map((r) => {
    const c = spec.change.find((x) => relKey({ from: x.from, to: x.to }) === relKey(r));
    return c ? { ...r, ...c, from: r.from, to: r.to } : r;
  });
  if (spec.add) rels = [...rels, ...spec.add.map(normRel)];
  return {
    rels,
    sortBy: spec.sortBy !== undefined ? { ...spec.sortBy } : full.sortBy,
    hidden: spec.hidden ? spec.hidden.map(normRef) : [],
    dateTable: spec.dateTable !== undefined ? spec.dateTable : full.dateTable,
    roles: spec.roles ? spec.roles.map((r) => ({ name: r.name, filters: { ...r.filters } })) : [],
  };
}
function normRel(r) {
  return { from: normRef(r.from), to: normRef(r.to), active: r.active !== false, cross: r.cross === 'both' ? 'both' : 'single' };
}

// ---------------------------------------------------------------- relationships
// What Power BI would detect when relating two columns.
// -> { ok, error?, from, to, cardinality: 'many-one' | 'one-one', matched, total, typeA, typeB }
export function analyzeRel(base, a, b) {
  const A = columnDef(base, a);
  const B = columnDef(base, b);
  if (!A || !B) return { ok: false, error: 'Chọn đủ hai cột.' };
  if (A.table === B.table) return { ok: false, error: 'Hai cột phải thuộc hai bảng khác nhau.' };
  const ta = A.column.type === 'decimal' ? 'int' : A.column.type;
  const tb = B.column.type === 'decimal' ? 'int' : B.column.type;
  if (ta !== tb) return { ok: false, error: `Hai cột khác kiểu dữ liệu (${typeName(A.column.type)} và ${typeName(B.column.type)}), không tạo quan hệ được.` };
  const unique = (vals) => {
    const seen = new Set();
    for (const v of vals) {
      if (v === null || v === '') continue;
      const k = valueKey(v);
      if (seen.has(k)) return false;
      seen.add(k);
    }
    return true;
  };
  const va = A.table.rows.map((r) => r[A.index]);
  const vb = B.table.rows.map((r) => r[B.index]);
  const ua = unique(va);
  const ub = unique(vb);
  if (!ua && !ub) {
    return { ok: false, manyMany: true, error: 'Cả hai cột đều có giá trị lặp lại, đây là quan hệ nhiều-nhiều. Trình mô phỏng chưa hỗ trợ loại này; trong mô hình sao, hãy nối bảng fact với cột khóa (duy nhất) của bảng dimension.' };
  }
  let from = refOf(A.table.name, A.column.name);
  let to = refOf(B.table.name, B.column.name);
  let many = va;
  let one = vb;
  if (ua && !ub) {
    [from, to] = [to, from];
    [many, one] = [one, many];
  }
  const keys = new Set(one.map(valueKey));
  const matched = many.filter((v) => keys.has(valueKey(v))).length;
  return { ok: true, from, to, cardinality: ua && ub ? 'one-one' : 'many-one', matched, total: many.length };
}
export function typeName(t) {
  return { int: 'số nguyên', decimal: 'số thập phân', text: 'văn bản', date: 'ngày', bool: 'đúng/sai' }[t] || t;
}

export function isOneToOne(base, rel) {
  const a = analyzeRel(base, rel.from, rel.to);
  return a.ok && a.cardinality === 'one-one';
}

// Filter propagation graph: a relationship always filters one side -> many side; 'both' adds
// many -> one. Two different active paths between the same tables make the model ambiguous.
// -> null or { from, to, message }
export function findAmbiguity(rels) {
  const edges = [];
  for (const r of rels) {
    if (!r.active) continue;
    const many = parseRef(r.from).table;
    const one = parseRef(r.to).table;
    edges.push([lc(one), lc(many)]);
    if (r.cross === 'both') edges.push([lc(many), lc(one)]);
  }
  const tables = [...new Set(edges.flat())];
  const out = new Map(tables.map((t) => [t, []]));
  edges.forEach(([a, b], i) => out.get(a).push([b, i]));
  for (const start of tables) {
    const count = new Map();
    const walk = (t, seen) => {
      for (const [n] of out.get(t)) {
        if (seen.has(n)) continue;
        count.set(n, (count.get(n) || 0) + 1);
        if (count.get(n) > 1) return n;
        seen.add(n);
        const hit = walk(n, seen);
        seen.delete(n);
        if (hit) return hit;
      }
      return null;
    };
    const hit = walk(start, new Set([start]));
    if (hit) {
      const name = (x) => rels.map((r) => [parseRef(r.from).table, parseRef(r.to).table]).flat().find((n) => lc(n) === x) || x;
      return {
        from: name(start),
        to: name(hit),
        message: `Có hơn một đường lọc đang active từ bảng ${name(start)} tới bảng ${name(hit)}. Power BI không cho phép điều này: hãy để một quan hệ inactive hoặc đổi hướng lọc về Single.`,
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------- building the model
// opts.keep: { TableName: Set(rowIndex) } restricts rows (row-level security); opts.user sets USERPRINCIPALNAME().
export function buildJson(base, state, opts = {}) {
  const hidden = new Set((state.hidden || []).map((h) => lc(normRef(h))));
  const sortBy = new Map(Object.entries(state.sortBy || {}).map(([k, v]) => [lc(normRef(k)), v]));
  return {
    today: base.today,
    user: opts.user,
    dateTable: state.dateTable ? { table: state.dateTable, column: 'Date' } : null,
    measures: base.measures,
    tables: base.tables.map((t) => {
      const keep = opts.keep?.[t.name];
      return {
        ...t,
        columns: t.columns.map((c) => {
          const k = lc(refOf(t.name, c.name));
          return { ...c, sortBy: sortBy.get(k) || null, hidden: hidden.has(k) };
        }),
        rows: keep ? t.rows.filter((_, i) => keep.has(i)) : t.rows,
      };
    }),
    relationships: (state.rels || []).map((r) => ({
      from: r.from,
      to: r.to,
      active: r.active,
      crossFilter: r.cross === 'both' ? 'both' : 'single',
    })),
  };
}

export function buildModel(base, state, opts) {
  return createModel(buildJson(base, state, opts));
}

// ---------------------------------------------------------------- row-level security
// Evaluate a role's table filters and propagate them along active relationships
// (one side -> many side, as Power BI does by default).
// -> { keep: { Table: Set(ids) }, counts: { Table: [visible, total] } }
export function securityFilter(base, state, roleName, user = DEFAULT_USER) {
  const role = (state.roles || []).find((r) => r.name === roleName);
  if (!role) throw new DaxError(`Không có role "${roleName}".`);
  const model = buildModel(base, { ...state, roles: [] }, { user });
  const engine = new Engine(model);
  const keep = {};
  for (const [tname, expr] of Object.entries(role.filters || {})) {
    if (!String(expr || '').trim()) continue;
    const T = model.table(tname);
    if (!T) throw new DaxError(`Role "${role.name}": không có bảng ${tname}.`);
    let ast;
    try {
      ast = parseExpression(expr);
    } catch (e) {
      throw new DaxError(`Role "${role.name}", bảng ${T.name}: ${e.message}`);
    }
    let values;
    try {
      values = engine.calcColumn(T, ast);
    } catch (e) {
      throw new DaxError(`Role "${role.name}", bảng ${T.name}: ${e.message}`);
    }
    const bad = values.find((v) => v !== null && typeof v !== 'boolean');
    if (bad !== undefined) throw new DaxError(`Role "${role.name}", bảng ${T.name}: biểu thức lọc phải trả về TRUE hoặc FALSE cho mỗi dòng (đang ra ${JSON.stringify(plain(bad))}).`);
    const ids = new Set();
    values.forEach((v, i) => v === true && ids.add(i));
    keep[T.name] = keep[T.name] ? new Set([...keep[T.name]].filter((i) => ids.has(i))) : ids;
  }
  // propagate one -> many until stable
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of model.rels) {
      if (!r.active) continue;
      const one = r.to.table.name;
      const many = r.from.table.name;
      if (!keep[one]) continue;
      const okOne = keep[one];
      const cur = keep[many];
      const next = new Set();
      for (let id = 0; id < r.map.length; id++) {
        if ((cur ? cur.has(id) : true) && r.map[id] >= 0 && okOne.has(r.map[id])) next.add(id);
      }
      if (!cur || next.size !== cur.size) {
        keep[many] = next;
        changed = true;
      }
    }
  }
  const counts = {};
  for (const t of model.tableList) counts[t.name] = [keep[t.name] ? keep[t.name].size : t.rows.length, t.rows.length];
  return { keep, counts };
}

// A model as seen by a member of the role (or the full model when role is null).
export function viewModel(base, state, role = null, user = DEFAULT_USER) {
  if (!role) return buildModel(base, state, { user });
  const { keep } = securityFilter(base, state, role, user);
  return buildModel(base, state, { keep, user });
}

// ---------------------------------------------------------------- visuals
// visual: { rows: ['Product[Category]'], measure: '[Total Sales]' or 'Name = expr', extras, filters, subtotals }
export function runVisual(model, visual) {
  const formula = /=/.test(visual.measure) && !/^\s*\[/.test(visual.measure) ? visual.measure : `${visual.measure.replace(/^\[|\]$/g, '')} = ${visual.measure}`;
  return runMeasure(model, formula, { rows: visual.rows, extras: visual.extras, filters: visual.filters, subtotals: visual.subtotals });
}

// ---------------------------------------------------------------- calculated tables
// "Lịch = CALENDAR(...)" -> { name, columns, rows }
export function runCalcTable(model, formula) {
  const m = /^\s*(?:'([^']+)'|([^\s=[]+))\s*=([\s\S]*)$/.exec(formula);
  if (!m || !m[3].trim()) throw new DaxError('Bảng tính toán viết theo dạng: Tên bảng = biểu thức trả về bảng.');
  const body = m[3];
  const r = runQuery(model, `EVALUATE ${body}`);
  const res = r.results[0];
  return { name: (m[1] || m[2]).trim(), columns: res.columns.map((c) => c.replace(/^\[|\]$/g, '')), rows: res.rows, ms: r.ms };
}

// ---------------------------------------------------------------- grading
const relLabel = (r) => `${r.from} → ${r.to}`;

// ex.check: list of 'rels' | 'sortBy' | 'hidden' | 'dateTable'
export function gradeModel(base, user, solution, check) {
  if (check.includes('rels')) {
    const amb = findAmbiguity(user.rels);
    if (amb) return { ok: false, message: amb.message };
    const want = new Map(solution.rels.map((r) => [relKey(r), r]));
    const got = new Map(user.rels.map((r) => [relKey(r), r]));
    for (const [k, r] of want) {
      if (!got.has(k)) {
        const rev = user.rels.find((u) => relKey({ from: u.to, to: u.from }) === k);
        if (rev) return { ok: false, message: `Quan hệ ${relLabel(rev)} bị ngược chiều.` };
        return { ok: false, message: `Còn thiếu quan hệ ${relLabel(r)}.` };
      }
    }
    for (const [k, r] of got) {
      if (!want.has(k)) return { ok: false, message: `Quan hệ ${relLabel(r)} không có trong mô hình cần dựng (nối sai cột, hoặc thừa).` };
      const w = want.get(k);
      if (w.active !== r.active) return { ok: false, message: `Quan hệ ${relLabel(r)} cần ${w.active ? 'active' : 'inactive'}.` };
      const oneOne = isOneToOne(base, r);
      if (!oneOne && w.cross !== r.cross) return { ok: false, message: `Quan hệ ${relLabel(r)} cần hướng lọc ${w.cross === 'both' ? 'hai chiều (Both)' : 'một chiều (Single)'}.` };
    }
  }
  if (check.includes('sortBy')) {
    const norm = (s) => new Map(Object.entries(s || {}).filter(([, v]) => v).map(([k, v]) => [lc(normRef(k)), lc(v)]));
    const w = norm(solution.sortBy);
    const g = norm(user.sortBy);
    for (const [k, v] of w) if (g.get(k) !== v) return { ok: false, message: `Cột ${prettyRef(base, k)} cần Sort by column theo ${v === undefined ? '(không)' : columnName(base, k, v)}.` };
    for (const [k] of g) if (!w.has(k)) return { ok: false, message: `Cột ${prettyRef(base, k)} không cần Sort by column.` };
  }
  if (check.includes('hidden')) {
    const w = new Set(solution.hidden.map((h) => lc(normRef(h))));
    const g = new Set(user.hidden.map((h) => lc(normRef(h))));
    const missing = [...w].filter((h) => !g.has(h));
    const extra = [...g].filter((h) => !w.has(h));
    if (missing.length) return { ok: false, message: `Còn ${missing.length} cột cần ẩn, ví dụ ${prettyRef(base, missing[0])}.` };
    if (extra.length) return { ok: false, message: `Cột ${prettyRef(base, extra[0])} không nên ẩn: người xem báo cáo vẫn cần nó.` };
  }
  if (check.includes('dateTable')) {
    if (lc(user.dateTable || '') !== lc(solution.dateTable || '')) {
      return { ok: false, message: solution.dateTable ? `Chưa đánh dấu bảng ${solution.dateTable} là bảng ngày (Mark as date table).` : 'Không cần đánh dấu bảng ngày.' };
    }
  }
  return { ok: true, message: 'Mô hình khớp với yêu cầu.' };
}
function prettyRef(base, key) {
  const d = columnDef(base, key);
  return d ? refOf(d.table.name, d.column.name) : key;
}
function columnName(base, key, col) {
  const d = columnDef(base, key);
  return d?.table.columns.find((c) => lc(c.name) === lc(col))?.name || col;
}

// RLS: for every test user, each table must show exactly the rows the reference role shows.
export function gradeRls(base, user, solution, role, users) {
  if (!(user.roles || []).some((r) => r.name === role)) return { ok: false, message: `Chưa có role tên "${role}". Tên role phải đúng như đề.` };
  for (const u of users) {
    let got;
    try {
      got = securityFilter(base, user, role, u);
    } catch (e) {
      return { ok: false, message: e.message };
    }
    const want = securityFilter(base, solution, role, u);
    // tables the reference role filters directly come first: their message is the clearest
    const direct = Object.keys(solution.roles.find((r) => r.name === role)?.filters || {});
    const order = [...base.tables].sort((a, b) => direct.includes(b.name) - direct.includes(a.name));
    for (const t of order) {
      const g = got.keep[t.name];
      const w = want.keep[t.name];
      const gn = g ? g.size : t.rows.length;
      const wn = w ? w.size : t.rows.length;
      const same = gn === wn && (!g || !w || [...w].every((i) => g.has(i)));
      if (!same) {
        const who = users.length > 1 || u !== DEFAULT_USER ? ` Khi ${u} đăng nhập,` : '';
        return { ok: false, message: `${who} bảng ${t.name} hiện ${gn} dòng, cần ${wn} dòng.`.trim() };
      }
    }
  }
  return { ok: true, message: users.length > 1 ? `Role "${role}" lọc đúng cho cả ${users.length} người dùng thử.` : `Role "${role}" lọc đúng dữ liệu.` };
}

export function gradeTable(got, want, { ordered = false } = {}) {
  if (got.columns.length !== want.columns.length) return { ok: false, message: `Bảng có ${got.columns.length} cột, cần ${want.columns.length} cột (${want.columns.join(', ')}).` };
  for (let i = 0; i < want.columns.length; i++) {
    if (lc(got.columns[i]) !== lc(want.columns[i])) return { ok: false, message: `Cột thứ ${i + 1} cần tên "${want.columns[i]}", đang là "${got.columns[i]}".` };
  }
  if (got.rows.length !== want.rows.length) return { ok: false, message: `Bảng có ${got.rows.length} dòng, cần ${want.rows.length} dòng.` };
  const key = (r) => JSON.stringify(r.map((v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
  if (ordered) {
    const bad = want.rows.findIndex((r, i) => key(r) !== key(got.rows[i]));
    if (bad >= 0) return { ok: false, message: `Dòng ${bad + 1} chưa khớp: ${key(got.rows[bad])}, cần ${key(want.rows[bad])}.` };
  } else {
    const count = new Map();
    for (const r of want.rows) count.set(key(r), (count.get(key(r)) || 0) + 1);
    for (const r of got.rows) {
      const k = key(r);
      if (!count.get(k)) return { ok: false, message: `Dòng ${k} không có trong kết quả mong đợi.` };
      count.set(k, count.get(k) - 1);
    }
  }
  return { ok: true, message: `${want.rows.length} dòng, ${want.columns.length} cột khớp hoàn toàn.` };
}

// ---------------------------------------------------------------- checks used by the editor
// Try one role filter on its own table. -> { visible, total } or throws DaxError
export function testFilter(base, state, table, expr, user = DEFAULT_USER) {
  const model = buildModel(base, { ...state, roles: [] }, { user });
  const T = model.table(table);
  if (!T) throw new DaxError(`Không có bảng ${table}.`);
  const values = new Engine(model).calcColumn(T, parseExpression(expr));
  const bad = values.find((v) => v !== null && typeof v !== 'boolean');
  if (bad !== undefined) throw new DaxError(`Biểu thức lọc phải trả về TRUE hoặc FALSE cho mỗi dòng (đang ra ${JSON.stringify(plain(bad))}).`);
  return { visible: values.filter((v) => v === true).length, total: values.length };
}

// Sort by column needs exactly one sort value for each value of the column.
export function checkSortBy(base, ref, sortCol) {
  const A = columnDef(base, ref);
  const B = A && columnDef(base, refOf(A.table.name, sortCol));
  if (!A || !B) return 'Không tìm thấy cột.';
  if (A.index === B.index) return 'Không sắp một cột theo chính nó.';
  const seen = new Map();
  for (const r of A.table.rows) {
    const k = valueKey(r[A.index]);
    const v = valueKey(r[B.index]);
    if (seen.has(k) && seen.get(k) !== v) return `Không sắp ${A.column.name} theo ${B.column.name} được: một giá trị của ${A.column.name} ứng với nhiều giá trị ${B.column.name}.`;
    seen.set(k, v);
  }
  return null;
}

// Mark as date table: a unique, gap-free date column named Date.
export function checkDateTable(base, table) {
  const d = columnDef(base, refOf(table, 'Date'));
  if (!d || d.column.type !== 'date') return `Bảng ${table} không có cột Date kiểu ngày.`;
  const days = d.table.rows.map((r) => r[d.index]).filter(Boolean).sort();
  if (new Set(days).size !== days.length) return `Cột ${table}[Date] có ngày lặp lại, nên không dùng làm bảng ngày được.`;
  const ms = (s) => Date.parse(`${s}T00:00:00Z`);
  for (let i = 1; i < days.length; i++) {
    if (ms(days[i]) - ms(days[i - 1]) !== 86400000) return `Cột ${table}[Date] bị thiếu ngày (sau ${days[i - 1]}), bảng ngày phải liên tục.`;
  }
  return null;
}
