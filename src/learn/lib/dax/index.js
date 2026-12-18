// Public API of the in-browser DAX simulator.
//   createModel(json)                       -> Model
//   runQuery(model, text)                   -> { results: [{ columns, rows }], ms }
//   runMeasure(model, formula, visual)      -> { name, matrix, ms }   (matrix: see Engine.matrix)
//   runColumn(model, formula, spec)         -> { name, table, columns, rows, values, ms }
//   gradeMatrix(user, expected) / gradeColumn(user, expected)
import { Model } from './model.js';
import { Engine } from './engine.js';
import { parseExpression, splitFormula, DaxError } from './parser.js';
import { DDate, displayValue } from './values.js';
import { sameValue } from '../sql/grade.js';

export { DaxError, displayValue, splitFormula };

export function createModel(json) {
  return new Model(json);
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function plain(v) {
  if (v instanceof DDate) return v.iso();
  if (typeof v === 'number' && !Number.isFinite(v)) return Number.isNaN(v) ? 'NaN' : v > 0 ? 'Infinity' : '-Infinity';
  return v === undefined ? null : v;
}

function wrap(fn) {
  try {
    return fn();
  } catch (e) {
    if (e instanceof DaxError) throw e;
    if (e instanceof RangeError) throw new DaxError('Biểu thức lồng quá sâu (có thể do measure gọi vòng).');
    throw e;
  }
}

export function runQuery(model, text) {
  return wrap(() => {
    const t0 = now();
    const results = new Engine(model).query(text);
    return { results: results.map((r) => ({ columns: r.columns, rows: r.rows.map((row) => row.map(plain)) })), ms: now() - t0 };
  });
}

function measureAst(formula) {
  const { name, body } = splitFormula(formula);
  return { name: name || 'Measure', ast: parseExpression(body) };
}

// visual: { rows: ["'Date'[Year]"], filters: ['Product[Category] = "Điện tử"'], extras: ['[Total Sales]'], subtotals, total }
export function runMeasure(model, formula, visual = {}) {
  return wrap(() => {
    const t0 = now();
    const m = measureAst(formula);
    const extras = (visual.extras || []).map((x) => ({ name: x.replace(/^\[|\]$/g, ''), ast: parseExpression(x) }));
    const matrix = new Engine(model).matrix({
      rows: visual.rows || [],
      filters: (visual.filters || []).map((f) => parseExpression(f)),
      measures: [...extras, m],
      subtotals: !!visual.subtotals,
      total: visual.total !== false,
    });
    matrix.rows = matrix.rows.map((r) => ({ ...r, keys: r.keys.map(plain), values: r.values.map(plain) }));
    return { name: m.name, matrix, ms: now() - t0 };
  });
}

// spec: { table: 'Sales', show: ['SalesKey', 'Quantity'] }
export function runColumn(model, formula, spec) {
  return wrap(() => {
    const t0 = now();
    const { name, table, body } = splitFormula(formula);
    const T = model.table(spec.table);
    if (table && model.table(table) !== T) throw new DaxError(`Bài này yêu cầu tạo cột trong bảng ${spec.table}.`);
    const ast = parseExpression(body);
    const values = new Engine(model).calcColumn(T, ast).map(plain);
    const show = (spec.show || [T.keyCol?.name]).filter(Boolean).map((c) => T.col(c));
    return {
      name: name || 'Cột mới',
      table: T.name,
      columns: [...show.map((c) => c.name), name || 'Cột mới'],
      rows: T.rows.map((r, i) => [...show.map((c) => plain(r[c.idx])), values[i]]),
      values,
      ms: now() - t0,
    };
  });
}

// Compare the graded measure (last value column) of two matrices row by row.
export function gradeMatrix(user, expected) {
  const u = user.matrix.rows;
  const x = expected.matrix.rows;
  const last = (r) => r.values[r.values.length - 1];
  const label = (r) => (r.total ? 'Tổng' : r.keys.join(' / '));
  const ukeys = new Map(u.map((r) => [JSON.stringify([r.level, r.keys]), r]));
  for (let i = 0; i < x.length; i++) {
    const want = x[i];
    const got = ukeys.get(JSON.stringify([want.level, want.keys]));
    if (!got || !sameValue(last(got), last(want))) {
      return { ok: false, at: { level: want.level, keys: want.keys }, detail: `Ô "${label(want)}" chưa khớp: của bạn ${fmtCell(got ? last(got) : null)}, đáp án ${fmtCell(last(want))}.` };
    }
  }
  const extra = u.find((r) => !x.some((w) => w.level === r.level && JSON.stringify(w.keys) === JSON.stringify(r.keys)));
  if (extra) return { ok: false, at: { level: extra.level, keys: extra.keys }, detail: `Measure của bạn có giá trị ở dòng "${label(extra)}" trong khi đáp án để trống ô này.` };
  return { ok: true };
}

export function gradeColumn(user, expected) {
  const bad = expected.values.findIndex((v, i) => !sameValue(user.values[i], v));
  if (bad === -1) return { ok: true };
  return { ok: false, row: bad, detail: `Dòng ${bad + 1} chưa khớp: của bạn ${fmtCell(user.values[bad])}, đáp án ${fmtCell(expected.values[bad])}.` };
}

export function fmtCell(v) {
  if (v === null || v === undefined) return '(trống)';
  if (typeof v === 'string') return `"${v}"`;
  return displayValue(v);
}
