// Grading for Power Query exercises: run the learner's queries and the solution's, then compare
// the result of the target query (columns, types when asked, values as a multiset unless ordered).
import { Workspace, errorText } from './query.js';
import { MTable, MErrorValue, displayValue, typeOfValue, TYPE_LABEL } from './values.js';

const cellKey = (v) => (v instanceof MErrorValue ? 'Error' : `${typeOfValue(v)}:${displayValue(v)}`);
const rowKey = (r) => r.map(cellKey).join('\u0001');
const typeName = (t) => TYPE_LABEL[t] || t;

export function runResult(queries, files, name) {
  if (!queries.some((q) => q.name === name)) return { error: `Không tìm thấy query tên ${name}. Đừng đổi tên query này nhé.` };
  const ws = new Workspace(queries, files);
  const r = ws.result(name);
  if (r.error) return { error: errorText(r.error) };
  if (!(r.value instanceof MTable)) return { error: `Query ${name} không trả về một bảng.` };
  return { table: r.value };
}

// exercise: { target, ordered, checkTypes, ignoreColumnOrder }; solution = the solution's queries [{name, code}]
export function grade(queries, files, exercise, solution) {
  const exp = runResult(solution, files, exercise.target);
  if (exp.error) return { ok: false, verdict: 'error', message: `Lời giải mẫu bị lỗi: ${exp.error}` };
  const got = runResult(queries, files, exercise.target);
  if (got.error) return { ok: false, verdict: 'error', message: got.error, expected: exp.table };
  const E = exp.table;
  const G = got.table;
  const base = { expected: E, got: G };

  const en = E.names;
  const gn = G.names;
  const missing = en.filter((n) => !gn.includes(n));
  const extra = gn.filter((n) => !en.includes(n));
  if (missing.length || extra.length) {
    const parts = [];
    if (missing.length) parts.push(`thiếu cột ${missing.join(', ')}`);
    if (extra.length) parts.push(`thừa cột ${extra.join(', ')}`);
    return { ...base, ok: false, verdict: 'columns', message: `Các cột chưa đúng: ${parts.join('; ')}. Kiểm tra lại tên cột (có phân biệt hoa thường và khoảng trắng).` };
  }
  if (!exercise.ignoreColumnOrder && en.join('\u0001') !== gn.join('\u0001')) {
    return { ...base, ok: false, verdict: 'order', message: `Đủ cột rồi nhưng thứ tự chưa đúng. Thứ tự mong đợi: ${en.join(', ')}.` };
  }
  if (exercise.checkTypes) {
    const wrong = en
      .map((n) => [n, E.columns[E.col(n)].type, G.columns[G.col(n)].type])
      .filter(([, a, b]) => a !== b && !(a === 'any' && b === 'any'));
    if (wrong.length) {
      return {
        ...base,
        ok: false,
        verdict: 'types',
        message: `Kiểu dữ liệu chưa đúng: ${wrong.map(([n, a, b]) => `${n} đang là ${typeName(b)}, cần ${typeName(a)}`).join('; ')}.`,
      };
    }
  }
  const idx = en.map((n) => G.col(n));
  const gRows = G.rows.map((r) => idx.map((i) => r[i]));
  if (gRows.length !== E.rows.length) {
    return { ...base, ok: false, verdict: 'rows', message: `Kết quả có ${gRows.length} dòng, mong đợi ${E.rows.length} dòng.` };
  }
  const errs = gRows.reduce((s, r) => s + r.filter((v) => v instanceof MErrorValue).length, 0);
  const expErrs = E.rows.reduce((s, r) => s + r.filter((v) => v instanceof MErrorValue).length, 0);
  if (errs > expErrs) {
    return { ...base, ok: false, verdict: 'cells', message: `Kết quả còn ${errs} ô bị Error. Bấm vào một ô Error để xem lý do.` };
  }
  if (exercise.ordered) {
    for (let i = 0; i < gRows.length; i++) {
      if (rowKey(gRows[i]) !== rowKey(E.rows[i])) {
        return { ...base, ok: false, verdict: 'values', message: `Dòng ${i + 1} khác với kết quả mong đợi (bài này có kiểm tra thứ tự dòng).`, row: i };
      }
    }
  } else {
    const count = new Map();
    for (const r of E.rows) count.set(rowKey(r), (count.get(rowKey(r)) || 0) + 1);
    let bad = -1;
    gRows.forEach((r, i) => {
      const k = rowKey(r);
      const c = count.get(k) || 0;
      if (c === 0 && bad < 0) bad = i;
      count.set(k, c - 1);
    });
    if (bad >= 0) {
      return { ...base, ok: false, verdict: 'values', message: `Có dòng chưa khớp với kết quả mong đợi, ví dụ dòng ${bad + 1} của bạn: ${gRows[bad].map(displayValue).join(' | ')}.`, row: bad };
    }
  }
  return { ...base, ok: true, verdict: 'ok', message: `${E.rows.length} dòng, ${en.length} cột khớp hoàn toàn.` };
}
