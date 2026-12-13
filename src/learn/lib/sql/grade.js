// Compares a learner's result set with the reference result set.
// Values are compared by position (column names only produce a warning),
// numbers with a tiny tolerance, and row order only when the exercise asks for it.

function norm(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'bigint') return Number(v);
  if (v instanceof Uint8Array) return `<blob ${v.length} bytes>`;
  return v;
}

const NUMERIC = /^-?\d+(\.\d+)?$/;

function asNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && NUMERIC.test(v.trim())) return Number(v);
  return null;
}

export function sameValue(a, b) {
  a = norm(a);
  b = norm(b);
  if (a === null || b === null) return a === b;
  if (typeof a === 'number' || typeof b === 'number') {
    const x = asNumber(a);
    const y = asNumber(b);
    if (x === null || y === null) return false;
    return Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x), Math.abs(y));
  }
  return String(a) === String(b);
}

function rowKey(row) {
  return JSON.stringify(
    row.map((v) => {
      const n = norm(v);
      const num = asNumber(n);
      return num !== null ? Number(num.toPrecision(10)) : n;
    }),
  );
}

const sameRow = (a, b) => a.length === b.length && a.every((v, i) => sameValue(v, b[i]));

function sortedRows(rows) {
  return rows.map((r) => [rowKey(r), r]).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).map((x) => x[1]);
}

// Returns { ok, reason, detail, row, nameWarning }
export function grade(user, expected, { ordered = false } = {}) {
  if (!user || !user.columns || user.columns.length === 0) {
    return { ok: false, reason: 'no-result', detail: 'Truy vấn không trả về bảng kết quả nào.' };
  }
  if (user.truncated) {
    return { ok: false, reason: 'too-many', detail: 'Kết quả quá nhiều dòng (vượt giới hạn hiển thị). Kiểm tra lại điều kiện lọc hoặc JOIN.' };
  }
  if (user.columns.length !== expected.columns.length) {
    return {
      ok: false,
      reason: 'columns',
      detail: `Bạn trả về ${user.columns.length} cột, đề yêu cầu ${expected.columns.length} cột: ${expected.columns.join(', ')}.`,
    };
  }
  if (user.rows.length !== expected.rows.length) {
    return {
      ok: false,
      reason: 'row-count',
      detail: `Bạn trả về ${user.rows.length} dòng, kết quả đúng có ${expected.rows.length} dòng.`,
    };
  }

  const nameWarning = user.columns.some((c, i) => String(c).toLowerCase() !== String(expected.columns[i]).toLowerCase())
    ? `Tên cột nên đặt đúng như đề: ${expected.columns.join(', ')}.`
    : null;

  if (ordered) {
    const bad = user.rows.findIndex((r, i) => !sameRow(r, expected.rows[i]));
    if (bad === -1) return { ok: true, nameWarning };
    const a = sortedRows(user.rows);
    const b = sortedRows(expected.rows);
    if (a.every((r, i) => sameRow(r, b[i]))) {
      return { ok: false, reason: 'order', row: bad, detail: `Dữ liệu đúng nhưng thứ tự dòng chưa đúng (lệch từ dòng ${bad + 1}). Xem lại ORDER BY của đề.` };
    }
    return { ok: false, reason: 'values', row: bad, detail: `Dòng ${bad + 1} chưa khớp với kết quả đúng.`, got: user.rows[bad], want: expected.rows[bad] };
  }

  const a = sortedRows(user.rows);
  const b = sortedRows(expected.rows);
  const bad = a.findIndex((r, i) => !sameRow(r, b[i]));
  if (bad === -1) return { ok: true, nameWarning };
  return { ok: false, reason: 'values', detail: 'Có dòng trong kết quả của bạn không khớp với kết quả đúng.', got: a[bad], want: b[bad] };
}
