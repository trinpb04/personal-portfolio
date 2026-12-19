// DAX function library for the simulator. Each entry: { kind: 'scalar'|'table', agg?, impl(engine, args, ctx, node) }.
// "agg" marks functions whose column arguments are not row-context references (used when
// turning a True/False CALCULATE filter into FILTER(ALL(cols), ...)).
import { DaxError } from './parser.js';
import {
  DDate, valueKey, toNumber, toText, toBool, compare, sortCompare, formatValue, addMonths, endOfMonth, daysInMonth,
} from './values.js';
import { TV, ColFilter, tupleCompare, tkey } from './engine.js';

export const FN = {};

const def = (names, spec) => {
  for (const n of names.split(' ')) FN[n] = spec;
};
const S = (e, a, ctx) => e.evalScalar(a, ctx);
const T = (e, a, ctx) => e.evalTable(a, ctx);

function need(args, min, max, name) {
  const n = args.length;
  if (n < min || n > max) {
    const want = min === max ? `${min}` : max === Infinity ? `ít nhất ${min}` : `${min} đến ${max}`;
    throw new DaxError(`${name} cần ${want} tham số (đang có ${args.length}).`);
  }
}
const has = (args, i) => args.length > i && args[i].t !== 'empty';

function colValues(e, c, ctx) {
  const rows = c.table.rows;
  const ci = c.idx;
  return e.visibleIds(c.table, ctx).map((id) => rows[id][ci]);
}

function iterValues(e, tableNode, exprNode, ctx) {
  const tv = T(e, tableNode, ctx);
  const out = new Array(tv.rows.length);
  for (let i = 0; i < tv.rows.length; i++) out[i] = S(e, exprNode, e.rowCtx(ctx, tv, i));
  return out;
}

const nonBlank = (vals) => vals.filter((v) => v !== null);

function sum(vals) {
  let s = 0;
  let any = false;
  for (const v of vals) {
    if (v === null) continue;
    s += toNumber(v);
    any = true;
  }
  return any ? s : null;
}
function avg(vals) {
  const nb = nonBlank(vals);
  return nb.length ? sum(nb) / nb.length : null;
}
function extreme(vals, dir) {
  let best = null;
  for (const v of vals) {
    if (v === null) continue;
    if (best === null || sortCompare(v, best) * dir > 0) best = v;
  }
  return best;
}
const countOrBlank = (n) => (n ? n : null);

function median(vals) {
  const nb = nonBlank(vals).map(toNumber).sort((a, b) => a - b);
  if (!nb.length) return null;
  const m = nb.length >> 1;
  return nb.length % 2 ? nb[m] : (nb[m - 1] + nb[m]) / 2;
}
function variance(vals, sample) {
  const nb = nonBlank(vals).map(toNumber);
  if (nb.length < (sample ? 2 : 1)) return null;
  const mean = nb.reduce((a, b) => a + b, 0) / nb.length;
  return nb.reduce((a, b) => a + (b - mean) ** 2, 0) / (nb.length - (sample ? 1 : 0));
}
function percentileInc(vals, k) {
  const nb = nonBlank(vals).map(toNumber).sort((a, b) => a - b);
  if (!nb.length) return null;
  if (k < 0 || k > 1) throw new DaxError('PERCENTILE.INC cần k trong khoảng 0 đến 1.');
  const pos = k * (nb.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return nb[lo] + (nb[hi] - nb[lo]) * (pos - lo);
}

function percentileExc(vals, k) {
  const nb = nonBlank(vals).map(toNumber).sort((a, b) => a - b);
  if (!nb.length) return null;
  const n = nb.length;
  if (k <= 0 || k >= 1 || k < 1 / (n + 1) || k > n / (n + 1)) throw new DaxError(`PERCENTILE.EXC cần k nằm giữa 1/(n+1) và n/(n+1); ở đây n = ${n}.`);
  const pos = k * (n + 1) - 1;
  const lo = Math.floor(pos);
  const hi = Math.min(n - 1, Math.ceil(pos));
  return nb[lo] + (nb[hi] - nb[lo]) * (pos - lo);
}
function geomean(vals) {
  const nb = nonBlank(vals).map(toNumber);
  if (!nb.length) return null;
  if (nb.some((x) => x <= 0)) throw new DaxError('GEOMEAN chỉ nhận số dương.');
  return Math.exp(nb.reduce((a, x) => a + Math.log(x), 0) / nb.length);
}
// standard normal CDF (Abramowitz-Stegun 7.1.26 erf, error < 1.5e-7) and its inverse (Acklam)
function normCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
const normPdf = (z) => Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
function normInv(p) {
  if (!(p > 0 && p < 1)) throw new DaxError('NORM.INV cần xác suất nằm giữa 0 và 1.');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -normInv(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function toDate(v) {
  if (v === null) return null;
  if (v instanceof DDate) return v;
  if (typeof v === 'number') return new DDate(v);
  if (typeof v === 'string') {
    if (/^\d{4}-\d{1,2}-\d{1,2}/.test(v.trim())) return DDate.parse(v.trim());
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v.trim());
    if (m) return DDate.fromYMD(+m[3], +m[1], +m[2]);
  }
  throw new DaxError(`Không thể chuyển '${v}' sang kiểu Date.`);
}

function roundHalfAway(x, n) {
  const f = Math.pow(10, n);
  const y = Math.abs(x) * f;
  const r = Math.round(y + 1e-9 * Math.max(1, y));
  return (Math.sign(x) * r) / f;
}

const kw = (node) => (node && node.t === 'name' ? node.v.toUpperCase() : null);

// ======================= aggregation =======================
def('SUM', { agg: true, impl: (e, a, ctx) => (need(a, 1, 1, 'SUM'), sum(colValues(e, e.resolveColumn(a[0], ctx, 'SUM'), ctx))) });
def('AVERAGE', { agg: true, impl: (e, a, ctx) => (need(a, 1, 1, 'AVERAGE'), avg(colValues(e, e.resolveColumn(a[0], ctx, 'AVERAGE'), ctx))) });
def('MEDIAN', { agg: true, impl: (e, a, ctx) => (need(a, 1, 1, 'MEDIAN'), median(colValues(e, e.resolveColumn(a[0], ctx, 'MEDIAN'), ctx))) });
for (const [n, dir] of [['MIN', -1], ['MAX', 1]]) {
  def(n, {
    agg: true,
    impl: (e, a, ctx) => {
      need(a, 1, 2, n);
      if (a.length === 2) {
        const x = S(e, a[0], ctx);
        const y = S(e, a[1], ctx);
        if (x === null) return y;
        if (y === null) return x;
        return compare(x, y) * dir >= 0 ? x : y;
      }
      return extreme(colValues(e, e.resolveColumn(a[0], ctx, n), ctx), dir);
    },
  });
}
def('COUNT COUNTA', { agg: true, impl: (e, a, ctx, node) => (need(a, 1, 1, node.name), countOrBlank(nonBlank(colValues(e, e.resolveColumn(a[0], ctx, node.name), ctx)).length)) });
def('COUNTBLANK', { agg: true, impl: (e, a, ctx) => countOrBlank(colValues(e, e.resolveColumn(a[0], ctx, 'COUNTBLANK'), ctx).filter((v) => v === null || v === '').length) });
def('DISTINCTCOUNT', {
  agg: true,
  impl: (e, a, ctx) => (need(a, 1, 1, 'DISTINCTCOUNT'), countOrBlank(new Set(colValues(e, e.resolveColumn(a[0], ctx, 'DISTINCTCOUNT'), ctx).map(valueKey)).size)),
});
def('DISTINCTCOUNTNOBLANK', {
  agg: true,
  impl: (e, a, ctx) => countOrBlank(new Set(nonBlank(colValues(e, e.resolveColumn(a[0], ctx, 'DISTINCTCOUNTNOBLANK'), ctx)).map(valueKey)).size),
});
def('COUNTROWS', {
  agg: true,
  impl: (e, a, ctx) => {
    if (!a.length) throw new DaxError('COUNTROWS cần một bảng, ví dụ COUNTROWS(Sales).');
    return countOrBlank(T(e, a[0], ctx).rows.length);
  },
});
def('STDEV.P STDEV.S VAR.P VAR.S', {
  agg: true,
  impl: (e, a, ctx, node) => {
    const v = variance(colValues(e, e.resolveColumn(a[0], ctx, node.name), ctx), node.name.endsWith('.S'));
    return v === null ? null : node.name.startsWith('STDEV') ? Math.sqrt(v) : v;
  },
});
def('PERCENTILE.INC', { agg: true, impl: (e, a, ctx) => percentileInc(colValues(e, e.resolveColumn(a[0], ctx, 'PERCENTILE.INC'), ctx), toNumber(S(e, a[1], ctx))) });
def('PERCENTILE.EXC', { agg: true, impl: (e, a, ctx) => percentileExc(colValues(e, e.resolveColumn(a[0], ctx, 'PERCENTILE.EXC'), ctx), toNumber(S(e, a[1], ctx))) });
def('GEOMEAN', { agg: true, impl: (e, a, ctx) => geomean(colValues(e, e.resolveColumn(a[0], ctx, 'GEOMEAN'), ctx)) });

// ======================= iterators =======================
def('SUMX', { agg: true, impl: (e, a, ctx) => (need(a, 2, 2, 'SUMX'), sum(iterValues(e, a[0], a[1], ctx))) });
def('AVERAGEX', { agg: true, impl: (e, a, ctx) => (need(a, 2, 2, 'AVERAGEX'), avg(iterValues(e, a[0], a[1], ctx))) });
def('MEDIANX', { agg: true, impl: (e, a, ctx) => median(iterValues(e, a[0], a[1], ctx)) });
def('MINX', { agg: true, impl: (e, a, ctx) => (need(a, 2, 2, 'MINX'), extreme(iterValues(e, a[0], a[1], ctx), -1)) });
def('MAXX', { agg: true, impl: (e, a, ctx) => (need(a, 2, 2, 'MAXX'), extreme(iterValues(e, a[0], a[1], ctx), 1)) });
def('COUNTX COUNTAX', { agg: true, impl: (e, a, ctx) => countOrBlank(nonBlank(iterValues(e, a[0], a[1], ctx)).length) });
def('STDEVX.P STDEVX.S', {
  agg: true,
  impl: (e, a, ctx, node) => {
    const v = variance(iterValues(e, a[0], a[1], ctx), node.name.endsWith('.S'));
    return v === null ? null : Math.sqrt(v);
  },
});
def('PERCENTILEX.INC', { agg: true, impl: (e, a, ctx) => percentileInc(iterValues(e, a[0], a[1], ctx), toNumber(S(e, a[2], ctx))) });
def('PERCENTILEX.EXC', { agg: true, impl: (e, a, ctx) => percentileExc(iterValues(e, a[0], a[1], ctx), toNumber(S(e, a[2], ctx))) });
def('VARX.P VARX.S', { agg: true, impl: (e, a, ctx, node) => variance(iterValues(e, a[0], a[1], ctx), node.name.endsWith('.S')) });
def('GEOMEANX', { agg: true, impl: (e, a, ctx) => geomean(iterValues(e, a[0], a[1], ctx)) });
def('PRODUCTX', {
  agg: true,
  impl: (e, a, ctx) => {
    const nb = nonBlank(iterValues(e, a[0], a[1], ctx));
    return nb.length ? nb.reduce((p, v) => p * toNumber(v), 1) : null;
  },
});
def('CONCATENATEX', {
  agg: true,
  impl: (e, a, ctx) => {
    need(a, 2, 5, 'CONCATENATEX');
    const tv = T(e, a[0], ctx);
    const items = tv.rows.map((_, i) => {
      const rc = e.rowCtx(ctx, tv, i);
      return { v: S(e, a[1], rc), k: has(a, 3) ? S(e, a[3], rc) : null };
    });
    if (has(a, 3)) {
      const desc = kw(a[4]) === 'DESC';
      items.sort((x, y) => (desc ? -1 : 1) * sortCompare(x.k, y.k));
    }
    const delim = has(a, 2) ? toText(S(e, a[2], ctx)) : '';
    return items.map((x) => toText(x.v)).join(delim);
  },
});

// ======================= logic & information =======================
def('IF IF.EAGER', {
  impl: (e, a, ctx) => {
    need(a, 2, 3, 'IF');
    return toBool(S(e, a[0], ctx)) ? S(e, a[1], ctx) : has(a, 2) ? S(e, a[2], ctx) : null;
  },
});
def('SWITCH', {
  impl: (e, a, ctx) => {
    if (a.length < 3) throw new DaxError('SWITCH cần ít nhất: biểu thức, giá trị, kết quả.');
    const v = S(e, a[0], ctx);
    let i = 1;
    for (; i + 1 < a.length; i += 2) {
      const w = S(e, a[i], ctx);
      if (v === null ? w === null || compare(v, w) === 0 : w !== null && compare(v, w) === 0) return S(e, a[i + 1], ctx);
    }
    return i < a.length ? S(e, a[i], ctx) : null;
  },
});
def('AND', {
  impl: (e, a, ctx) => {
    if (a.length !== 2) throw new DaxError('AND chỉ nhận đúng 2 tham số. Với nhiều điều kiện hãy dùng toán tử &&.');
    return toBool(S(e, a[0], ctx)) && toBool(S(e, a[1], ctx));
  },
});
def('OR', {
  impl: (e, a, ctx) => {
    if (a.length !== 2) throw new DaxError('OR chỉ nhận đúng 2 tham số. Với nhiều điều kiện hãy dùng toán tử ||.');
    return toBool(S(e, a[0], ctx)) || toBool(S(e, a[1], ctx));
  },
});
def('NOT', { impl: (e, a, ctx) => !toBool(S(e, a[0], ctx)) });
def('TRUE', { impl: () => true });
def('FALSE', { impl: () => false });
def('BLANK', { impl: () => null });
def('ISBLANK', { impl: (e, a, ctx) => S(e, a[0], ctx) === null });
def('ISNUMBER', { impl: (e, a, ctx) => typeof S(e, a[0], ctx) === 'number' });
def('ISTEXT', { impl: (e, a, ctx) => typeof S(e, a[0], ctx) === 'string' });
def('ISLOGICAL', { impl: (e, a, ctx) => typeof S(e, a[0], ctx) === 'boolean' });
def('ISEMPTY', { agg: true, impl: (e, a, ctx) => T(e, a[0], ctx).rows.length === 0 });
def('COALESCE', {
  impl: (e, a, ctx) => {
    for (const x of a) {
      const v = S(e, x, ctx);
      if (v !== null) return v;
    }
    return null;
  },
});
def('IFERROR', {
  impl: (e, a, ctx) => {
    try {
      const v = S(e, a[0], ctx);
      return typeof v === 'number' && !Number.isFinite(v) ? S(e, a[1], ctx) : v;
    } catch (err) {
      if (err instanceof DaxError) return S(e, a[1], ctx);
      throw err;
    }
  },
});
def('ISERROR', {
  impl: (e, a, ctx) => {
    try {
      const v = S(e, a[0], ctx);
      return typeof v === 'number' && !Number.isFinite(v);
    } catch (err) {
      if (err instanceof DaxError) return true;
      throw err;
    }
  },
});

function distinctVisible(e, c, ctx) {
  return e.distinctTV([c], e.visibleIds(c.table, ctx)).rows.map((r) => r[0]);
}
def('HASONEVALUE', { agg: true, impl: (e, a, ctx) => distinctVisible(e, e.resolveColumn(a[0], ctx, 'HASONEVALUE'), ctx).length === 1 });
def('SELECTEDVALUE', {
  agg: true,
  impl: (e, a, ctx) => {
    need(a, 1, 2, 'SELECTEDVALUE');
    const vals = distinctVisible(e, e.resolveColumn(a[0], ctx, 'SELECTEDVALUE'), ctx);
    return vals.length === 1 ? vals[0] : has(a, 1) ? S(e, a[1], ctx) : null;
  },
});
function directFilters(e, ctx, c) {
  return ctx.filters.filter((f) => (f.kind === 'cols' ? f.cols.includes(c) : f.base === c.table));
}
def('ISFILTERED', {
  agg: true,
  impl: (e, a, ctx) => {
    if (a[0].t === 'name') {
      const tb = e.tableOfArg(a[0], 'ISFILTERED');
      return tb.cols.some((c) => directFilters(e, ctx, c).length > 0);
    }
    return directFilters(e, ctx, e.resolveColumn(a[0], ctx, 'ISFILTERED')).length > 0;
  },
});
def('ISCROSSFILTERED', {
  agg: true,
  impl: (e, a, ctx) => {
    const tb = a[0].t === 'name' ? e.tableOfArg(a[0], 'ISCROSSFILTERED') : e.resolveColumn(a[0], ctx, 'ISCROSSFILTERED').table;
    return e.visibleIds(tb, ctx).length < tb.rows.length || tb.cols.some((c) => directFilters(e, ctx, c).length > 0);
  },
});
def('HASONEFILTER', {
  agg: true,
  impl: (e, a, ctx) => {
    const c = e.resolveColumn(a[0], ctx, 'HASONEFILTER');
    const fs = directFilters(e, ctx, c).filter((f) => f.kind === 'cols');
    if (!fs.length) return false;
    const i = fs[fs.length - 1].cols.indexOf(c);
    return new Set(fs[fs.length - 1].tuples.map((t) => valueKey(t[i]))).size === 1;
  },
});
def('ISINSCOPE', { agg: true, impl: (e, a, ctx) => !!ctx.scope && ctx.scope.has(e.resolveColumn(a[0], ctx, 'ISINSCOPE').key) });
def('CONTAINS', {
  agg: true,
  impl: (e, a, ctx) => {
    const tv = T(e, a[0], ctx);
    const pairs = [];
    for (let i = 1; i + 1 < a.length; i += 2) {
      const c = e.resolveColumn(a[i], ctx, 'CONTAINS');
      const idx = tv.refIndex(c);
      if (idx < 0) throw new DaxError(`CONTAINS: bảng không có cột ${c.label}.`);
      pairs.push([idx, S(e, a[i + 1], ctx)]);
    }
    return tv.rows.some((r) => pairs.every(([i, v]) => compare(r[i], v) === 0));
  },
});
def('USERPRINCIPALNAME USERNAME', { impl: () => 'hocvien@vidu.vn' });

// ======================= math =======================
const num1 = (name, f) =>
  def(name, {
    impl: (e, a, ctx) => {
      const v = S(e, a[0], ctx);
      return v === null ? null : f(toNumber(v), a.length > 1 ? toNumber(S(e, a[1], ctx)) : undefined);
    },
  });
num1('ABS', Math.abs);
num1('ROUND', (x, n = 0) => roundHalfAway(x, n));
num1('ROUNDUP', (x, n = 0) => (Math.sign(x) * Math.ceil(Math.abs(x) * 10 ** n - 1e-9)) / 10 ** n);
num1('ROUNDDOWN', (x, n = 0) => (Math.sign(x) * Math.floor(Math.abs(x) * 10 ** n + 1e-9)) / 10 ** n);
num1('TRUNC', (x, n = 0) => Math.trunc(x * 10 ** n) / 10 ** n);
num1('INT', Math.floor);
num1('SQRT', (x) => {
  if (x < 0) throw new DaxError('SQRT không nhận số âm.');
  return Math.sqrt(x);
});
num1('EXP', Math.exp);
num1('LN', Math.log);
num1('LOG10', Math.log10);
num1('LOG', (x, b = 10) => Math.log(x) / Math.log(b));
num1('SIGN', Math.sign);
num1('POWER', (x, p) => Math.pow(x, p));
num1('MOD', (x, d) => {
  if (d === 0) throw new DaxError('MOD: số chia bằng 0.');
  return x - d * Math.floor(x / d);
});
num1('QUOTIENT', (x, d) => Math.trunc(x / d));
num1('CEILING', (x, s = 1) => Math.ceil(x / s) * s);
num1('FLOOR', (x, s = 1) => Math.floor(x / s) * s);
num1('MROUND', (x, s) => Math.round(x / s) * s);
def('PI', { impl: () => Math.PI });

// ======================= statistical distributions =======================
const numArg = (e, a, i, ctx, name) => {
  const v = S(e, a[i], ctx);
  if (v === null) throw new DaxError(`${name}: tham số thứ ${i + 1} đang trống.`);
  return toNumber(v);
};
const positiveSd = (sd, name) => {
  if (!(sd > 0)) throw new DaxError(`${name}: độ lệch chuẩn phải lớn hơn 0.`);
  return sd;
};
def('NORM.S.DIST', {
  impl: (e, a, ctx) => {
    need(a, 2, 2, 'NORM.S.DIST');
    const z = numArg(e, a, 0, ctx, 'NORM.S.DIST');
    return S(e, a[1], ctx) ? normCdf(z) : normPdf(z);
  },
});
def('NORM.DIST', {
  impl: (e, a, ctx) => {
    need(a, 4, 4, 'NORM.DIST');
    const [x, mu] = [numArg(e, a, 0, ctx, 'NORM.DIST'), numArg(e, a, 1, ctx, 'NORM.DIST')];
    const sd = positiveSd(numArg(e, a, 2, ctx, 'NORM.DIST'), 'NORM.DIST');
    const z = (x - mu) / sd;
    return S(e, a[3], ctx) ? normCdf(z) : normPdf(z) / sd;
  },
});
def('NORM.S.INV', { impl: (e, a, ctx) => (need(a, 1, 1, 'NORM.S.INV'), normInv(numArg(e, a, 0, ctx, 'NORM.S.INV'))) });
def('NORM.INV', {
  impl: (e, a, ctx) => {
    need(a, 3, 3, 'NORM.INV');
    const p = numArg(e, a, 0, ctx, 'NORM.INV');
    const mu = numArg(e, a, 1, ctx, 'NORM.INV');
    const sd = positiveSd(numArg(e, a, 2, ctx, 'NORM.INV'), 'NORM.INV');
    return mu + sd * normInv(p);
  },
});
def('DIVIDE', {
  impl: (e, a, ctx) => {
    need(a, 2, 3, 'DIVIDE');
    const x = S(e, a[0], ctx);
    const y = S(e, a[1], ctx);
    if (y === null || toNumber(y) === 0) return has(a, 2) ? S(e, a[2], ctx) : null;
    if (x === null) return null;
    return toNumber(x) / toNumber(y);
  },
});
def('VALUE', {
  impl: (e, a, ctx) => {
    const v = S(e, a[0], ctx);
    return v === null ? null : toNumber(typeof v === 'string' ? v.replace(/,/g, '') : v);
  },
});
def('CURRENCY CONVERT', { impl: (e, a, ctx) => S(e, a[0], ctx) });

// ======================= text =======================
const txt = (name, f, min = 1) =>
  def(name, {
    impl: (e, a, ctx) => {
      need(a, min, 4, name);
      return f(...a.map((x) => (x.t === 'empty' ? undefined : S(e, x, ctx))));
    },
  });
txt('LEN', (s) => toText(s).length);
txt('UPPER', (s) => toText(s).toUpperCase());
txt('LOWER', (s) => toText(s).toLowerCase());
txt('TRIM', (s) => toText(s).trim().replace(/\s+/g, ' '));
txt('LEFT', (s, n = 1) => toText(s).slice(0, toNumber(n)));
txt('RIGHT', (s, n = 1) => {
  const t = toText(s);
  return toNumber(n) ? t.slice(-toNumber(n)) : '';
});
txt('MID', (s, start, n) => toText(s).substr(toNumber(start) - 1, toNumber(n)), 3);
txt('CONCATENATE', (x, y) => toText(x) + toText(y), 2);
txt('REPT', (s, n) => toText(s).repeat(Math.max(0, toNumber(n))), 2);
txt('SUBSTITUTE', (s, o, n) => toText(s).split(toText(o)).join(toText(n)), 3);
txt('EXACT', (x, y) => toText(x) === toText(y), 2);
txt('UNICHAR', (n) => String.fromCodePoint(toNumber(n)));
txt('CONTAINSSTRING', (within, find) => toText(within).toLowerCase().includes(toText(find).toLowerCase()), 2);
txt('CONTAINSSTRINGEXACT', (within, find) => toText(within).includes(toText(find)), 2);
for (const [name, ci] of [['SEARCH', true], ['FIND', false]]) {
  txt(name, (find, within, start = 1, notFound) => {
    const w = ci ? toText(within).toLowerCase() : toText(within);
    const f = ci ? toText(find).toLowerCase() : toText(find);
    const i = w.indexOf(f, toNumber(start) - 1);
    if (i === -1) {
      if (notFound !== undefined) return notFound;
      throw new DaxError(`${name}: không tìm thấy "${toText(find)}". Thêm tham số thứ 4 để trả về giá trị mặc định.`);
    }
    return i + 1;
  }, 2);
}
def('FORMAT', {
  impl: (e, a, ctx) => {
    need(a, 2, 3, 'FORMAT');
    return formatValue(S(e, a[0], ctx), toText(S(e, a[1], ctx)));
  },
});
def('COMBINEVALUES', {
  impl: (e, a, ctx) => {
    const d = toText(S(e, a[0], ctx));
    return a.slice(1).map((x) => toText(S(e, x, ctx))).join(d);
  },
});

// ======================= dates =======================
const dateFn = (name, f) =>
  def(name, {
    impl: (e, a, ctx) => {
      const v = toDate(S(e, a[0], ctx));
      return v === null ? null : f(v, ...a.slice(1).map((x) => (x.t === 'empty' ? undefined : S(e, x, ctx))));
    },
  });
dateFn('YEAR', (d) => d.y);
dateFn('MONTH', (d) => d.m);
dateFn('DAY', (d) => d.d);
dateFn('QUARTER', (d) => Math.ceil(d.m / 3));
dateFn('WEEKDAY', (d, type = 1) => {
  const t = toNumber(type);
  if (t === 2) return ((d.dow + 6) % 7) + 1;
  if (t === 3) return (d.dow + 6) % 7;
  return d.dow + 1;
});
dateFn('WEEKNUM', (d, type = 1) => {
  const startDow = toNumber(type) === 2 ? 1 : 0;
  const jan1 = DDate.fromYMD(d.y, 1, 1);
  const offset = (jan1.dow - startDow + 7) % 7;
  return Math.floor((d.s - jan1.s + offset) / 7) + 1;
});
dateFn('EOMONTH', (d, n = 0) => endOfMonth(addMonths(DDate.fromYMD(d.y, d.m, 1), toNumber(n))));
dateFn('EDATE', (d, n = 0) => addMonths(d, toNumber(n)));
def('DATE', {
  impl: (e, a, ctx) => {
    need(a, 3, 3, 'DATE');
    const [y, m, d] = a.map((x) => toNumber(S(e, x, ctx)));
    const j = new Date(Date.UTC(y, m - 1, d));
    return DDate.fromYMD(j.getUTCFullYear(), j.getUTCMonth() + 1, j.getUTCDate());
  },
});
def('DATEVALUE', { impl: (e, a, ctx) => toDate(S(e, a[0], ctx)) });
def('TODAY NOW', { impl: (e) => e.model.today });
def('DATEDIFF', {
  impl: (e, a, ctx) => {
    need(a, 3, 3, 'DATEDIFF');
    const d1 = toDate(S(e, a[0], ctx));
    const d2 = toDate(S(e, a[1], ctx));
    if (d1 === null || d2 === null) return null;
    const unit = kw(a[2]);
    switch (unit) {
      case 'DAY':
        return d2.s - d1.s;
      case 'WEEK':
        return Math.floor((d2.s - d2.dow - (d1.s - d1.dow)) / 7);
      case 'MONTH':
        return (d2.y - d1.y) * 12 + (d2.m - d1.m);
      case 'QUARTER':
        return (d2.y - d1.y) * 4 + (Math.ceil(d2.m / 3) - Math.ceil(d1.m / 3));
      case 'YEAR':
        return d2.y - d1.y;
      default:
        throw new DaxError('DATEDIFF cần đơn vị DAY, WEEK, MONTH, QUARTER hoặc YEAR.');
    }
  },
});

// ======================= filter & table functions =======================
const table = (names, impl, extra = {}) => def(names, { kind: 'table', impl, ...extra });

table('FILTER', (e, a, ctx) => {
  need(a, 2, 2, 'FILTER');
  const tv = T(e, a[0], ctx);
  const keep = [];
  for (let i = 0; i < tv.rows.length; i++) if (toBool(S(e, a[1], e.rowCtx(ctx, tv, i)))) keep.push(i);
  return new TV(tv.cols, keep.map((i) => tv.rows[i]), tv.base, tv.base ? keep.map((i) => tv.ids[i]) : null);
});
def('CALCULATE', { agg: true, impl: (e, a, ctx) => (need(a, 1, Infinity, 'CALCULATE'), e.calculate(a[0], a.slice(1), ctx, false)) });
table('CALCULATETABLE', (e, a, ctx) => e.calculate(a[0], a.slice(1), ctx, true));
table('RELATEDTABLE', (e, a, ctx) => e.calculate(a[0], [], ctx, true));
table('KEEPFILTERS', (e, a, ctx) => T(e, a[0], ctx));

function allTable(e, a, ctx, name) {
  if (!a.length || a[0].t === 'empty') throw new DaxError(`${name}() không tham số chỉ dùng được làm bộ điều chỉnh trong CALCULATE.`);
  if (a[0].t === 'name') {
    const v = e.lookupVar(ctx, a[0].v);
    if (v && v.value instanceof TV) return v.value;
    const tb = e.tableOfArg(a[0], name);
    return e.baseTV(tb, e.allIds(tb));
  }
  const cols = a.map((x) => e.resolveColumn(x, ctx, name));
  if (new Set(cols.map((c) => c.table)).size > 1) throw new DaxError(`Các cột trong ${name} phải thuộc cùng một bảng.`);
  return e.distinctTV(cols, e.allIds(cols[0].table));
}
table('ALL ALLNOBLANKROW', (e, a, ctx, node) => allTable(e, a, ctx, node.name));
table('REMOVEFILTERS', () => {
  throw new DaxError('REMOVEFILTERS chỉ dùng được làm tham số của CALCULATE/CALCULATETABLE. Nếu cần bảng không bị lọc, dùng ALL.');
});
table('USERELATIONSHIP CROSSFILTER', (e, a, ctx, node) => {
  throw new DaxError(`${node.name} chỉ dùng được làm tham số của CALCULATE/CALCULATETABLE.`);
});
table('ALLEXCEPT', (e, a, ctx) => {
  const tb = e.tableOfArg(a[0], 'ALLEXCEPT');
  const keep = new Set(a.slice(1).map((x) => e.resolveColumn(x, ctx, 'ALLEXCEPT')));
  const filters = ctx.filters.filter((f) => [...e.coveredCols(f)].some((c) => keep.has(c)));
  return e.baseTV(tb, e.visibleIds(tb, { ...ctx, filters }));
});
table('ALLSELECTED', (e, a, ctx) => {
  if (!a.length || a[0].t === 'empty') throw new DaxError('ALLSELECTED() không tham số chỉ dùng được trong CALCULATE.');
  const cols = e.colsOfArgs(a, ctx, 'ALLSELECTED');
  const filters = e.allSelectedFilters(ctx, ctx.filters, cols, false);
  const sctx = { ...ctx, filters };
  if (a[0].t === 'name') {
    const tb = e.tableOfArg(a[0], 'ALLSELECTED');
    return e.baseTV(tb, e.visibleIds(tb, sctx));
  }
  const list = a.map((x) => e.resolveColumn(x, ctx, 'ALLSELECTED'));
  if (new Set(list.map((c) => c.table)).size > 1) throw new DaxError('Các cột trong ALLSELECTED phải thuộc cùng một bảng.');
  return e.distinctTV(list, e.visibleIds(list[0].table, sctx));
});
table('VALUES DISTINCT', (e, a, ctx, node) => {
  need(a, 1, 1, node.name);
  if (a[0].t === 'col') {
    const c = e.resolveColumn(a[0], ctx, node.name);
    return e.distinctTV([c], e.visibleIds(c.table, ctx));
  }
  const tv = T(e, a[0], ctx);
  if (node.name === 'VALUES' || tv.base) return tv;
  const seen = new Set();
  const rows = tv.rows.filter((r) => {
    const k = tkey(r);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return new TV(tv.cols, rows);
});
table('FILTERS', (e, a, ctx) => {
  const c = e.resolveColumn(a[0], ctx, 'FILTERS');
  const fs = directFilters(e, ctx, c);
  return fs.length ? e.distinctTV([c], e.visibleIds(c.table, { ...ctx, filters: fs })) : e.distinctTV([c], e.allIds(c.table));
});
table('TREATAS', (e, a, ctx) => {
  const tv = T(e, a[0], ctx);
  const cols = a.slice(1).map((x) => e.resolveColumn(x, ctx, 'TREATAS'));
  if (cols.length !== tv.cols.length) throw new DaxError(`TREATAS: bảng có ${tv.cols.length} cột nhưng có ${cols.length} cột đích.`);
  return new TV(cols.map((c) => ({ name: c.label, ref: c })), tv.rows);
});

// ---- relationships
def('RELATED', {
  impl: (e, a, ctx) => {
    const c = e.resolveColumn(a[0], ctx, 'RELATED');
    for (let r = ctx.row; r; r = r.up) {
      const tv = r.tv;
      const i = tv.refIndex(c);
      if (i >= 0) return tv.rows[r.i][i];
      if (tv.base) {
        if (tv.base === c.table) return c.table.rows[tv.ids[r.i]][c.idx];
        const acc = e.accessor(tv.base, c, ctx.rel);
        if (acc) return acc(tv.ids[r.i]);
      }
    }
    throw new DaxError(`RELATED(${c.label}) cần một ngữ cảnh dòng trên bảng phía nhiều (ví dụ Sales) có quan hệ tới bảng '${c.table.name}'.`);
  },
});
def('LOOKUPVALUE', {
  impl: (e, a, ctx) => {
    if (a.length < 3) throw new DaxError('LOOKUPVALUE cần: cột kết quả, cột tìm, giá trị tìm.');
    const res = e.resolveColumn(a[0], ctx, 'LOOKUPVALUE');
    const tb = res.table;
    const pairs = [];
    let i = 1;
    for (; i + 1 < a.length; i += 2) {
      const c = e.resolveColumn(a[i], ctx, 'LOOKUPVALUE');
      const acc = e.accessor(tb, c, ctx.rel);
      if (!acc) throw new DaxError(`LOOKUPVALUE: cột ${c.label} không liên quan tới bảng '${tb.name}'.`);
      pairs.push([acc, S(e, a[i + 1], ctx)]);
    }
    const alt = i < a.length ? a[i] : null;
    const found = new Map();
    tb.rows.forEach((row, id) => {
      if (pairs.every(([acc, v]) => compare(acc(id), v) === 0)) found.set(valueKey(row[res.idx]), row[res.idx]);
    });
    if (found.size === 1) return [...found.values()][0];
    if (found.size === 0) return alt ? S(e, alt, ctx) : null;
    throw new DaxError('LOOKUPVALUE tìm thấy nhiều giá trị khác nhau cho điều kiện đã cho.');
  },
});
def('EARLIER EARLIEST', {
  impl: (e, a, ctx, node) => {
    const c = e.resolveColumn(a[0], ctx, node.name);
    const hits = [];
    for (let r = ctx.row; r; r = r.up) {
      const i = r.tv.refIndex(c);
      if (i >= 0) hits.push(r.tv.rows[r.i][i]);
      else if (r.tv.base === c.table) hits.push(c.table.rows[r.tv.ids[r.i]][c.idx]);
    }
    const n = node.name === 'EARLIEST' ? hits.length - 1 : has(a, 1) ? toNumber(S(e, a[1], ctx)) : 1;
    if (n < 1 || n >= hits.length) throw new DaxError(`${node.name}(${c.label}) cần một ngữ cảnh dòng bên ngoài. Thường nên thay bằng biến VAR.`);
    return hits[n];
  },
});

// ---- table construction
table('ADDCOLUMNS', (e, a, ctx) => {
  if (a.length < 3 || a.length % 2 === 0) throw new DaxError('ADDCOLUMNS cần: bảng, rồi từng cặp "Tên cột", biểu thức.');
  const tv = T(e, a[0], ctx);
  const names = [];
  for (let i = 1; i < a.length; i += 2) {
    if (a[i].t !== 'str') throw new DaxError('ADDCOLUMNS: tên cột mới phải là chuỗi trong ngoặc kép.');
    names.push(a[i].v);
  }
  const rows = tv.rows.map((r, ri) => {
    const rc = e.rowCtx(ctx, tv, ri);
    const ext = [];
    for (let i = 2; i < a.length; i += 2) ext.push(S(e, a[i], rc));
    return [...r.slice(0, tv.cols.length), ...ext];
  });
  return new TV([...tv.cols, ...names.map((n) => ({ name: n, ref: null }))], rows, tv.base, tv.ids);
});
table('SELECTCOLUMNS', (e, a, ctx) => {
  const tv = T(e, a[0], ctx);
  const cols = [];
  const exprs = [];
  for (let i = 1; i < a.length; i += 2) {
    const nameNode = a[i];
    let expr = a[i + 1];
    let name;
    if (nameNode.t === 'str') name = nameNode.v;
    else if (nameNode.t === 'col') {
      expr = nameNode;
      i -= 1;
      name = nameNode.col;
    } else throw new DaxError('SELECTCOLUMNS: cần cặp "Tên cột", biểu thức.');
    if (!expr) throw new DaxError('SELECTCOLUMNS: thiếu biểu thức cho cột ' + name + '.');
    let ref = null;
    if (expr.t === 'col' && expr.table) {
      const tb = e.model.table(expr.table);
      ref = (tb && tb.col(expr.col)) || null;
    }
    cols.push({ name, ref });
    exprs.push(expr);
  }
  const rows = tv.rows.map((_, ri) => {
    const rc = e.rowCtx(ctx, tv, ri);
    return exprs.map((x) => S(e, x, rc));
  });
  return new TV(cols, rows);
});
table('ROW', (e, a, ctx) => {
  const cols = [];
  const row = [];
  for (let i = 0; i < a.length; i += 2) {
    if (a[i].t !== 'str') throw new DaxError('ROW cần cặp "Tên cột", biểu thức.');
    cols.push({ name: a[i].v, ref: null });
    row.push(S(e, a[i + 1], ctx));
  }
  return new TV(cols, [row]);
});

function groupValueGetter(e, tv, c, ctx) {
  const i = tv.refIndex(c);
  if (i >= 0) return (ri) => tv.rows[ri][i];
  if (tv.base) {
    const acc = e.accessor(tv.base, c, ctx.rel);
    if (acc) return (ri) => acc(tv.ids[ri]);
  }
  throw new DaxError(`Không nhóm được theo ${c.label}: bảng nguồn không chứa và không liên kết tới cột này.`);
}

table('SUMMARIZE', (e, a, ctx) => {
  const tv = T(e, a[0], ctx);
  let i = 1;
  const cols = [];
  while (i < a.length && a[i].t === 'col') cols.push(e.resolveColumn(a[i++], ctx, 'SUMMARIZE'));
  const getters = cols.map((c) => groupValueGetter(e, tv, c, ctx));
  const groups = new Map();
  tv.rows.forEach((_, ri) => {
    const t = getters.map((g) => g(ri));
    const k = tkey(t);
    if (!groups.has(k)) groups.set(k, { t, ids: [] });
    groups.get(k).ids.push(ri);
  });
  const list = [...groups.values()].sort((x, y) => tupleCompare(x.t, y.t));
  const ext = [];
  for (; i < a.length; i += 2) {
    if (a[i].t !== 'str') throw new DaxError('SUMMARIZE: sau các cột nhóm là các cặp "Tên", biểu thức.');
    ext.push([a[i].v, a[i + 1]]);
  }
  const rows = list.map((g) => {
    if (!ext.length) return g.t;
    let gctx;
    if (tv.base) {
      const f = e.filterFromTV(new TV(tv.cols, [], tv.base, g.ids.map((ri) => tv.ids[ri])), ctx.rel);
      gctx = { ...ctx, row: null, filters: e.addFilter(e.transition(ctx), f) };
    } else gctx = e.groupCtx({ ...ctx, filters: e.transition(ctx) }, cols, g.t);
    return [...g.t, ...ext.map(([, x]) => S(e, x, { ...gctx, scope: ctx.scope }))];
  });
  return new TV([...cols.map((c) => ({ name: c.label, ref: c })), ...ext.map(([n]) => ({ name: n, ref: null }))], rows);
});

table('SUMMARIZECOLUMNS', (e, a, ctx) => {
  const cols = [];
  const filterArgs = [];
  let i = 0;
  for (; i < a.length && a[i].t !== 'str'; i++) {
    if (a[i].t === 'col') cols.push(e.resolveColumn(a[i], ctx, 'SUMMARIZECOLUMNS'));
    else filterArgs.push(a[i]);
  }
  const ext = [];
  for (; i < a.length; i += 2) {
    if (a[i].t !== 'str' || !a[i + 1]) throw new DaxError('SUMMARIZECOLUMNS: các cột tính toán phải theo cặp "Tên", biểu thức.');
    ext.push([a[i].v, a[i + 1]]);
  }
  const mods = [];
  for (const f of filterArgs) e.modsFromArg(f, ctx, mods, false);
  let filters = e.transition(ctx);
  for (const m of mods) if (m.type === 'filter') filters = e.addFilter(filters, m.f, m.keep);
  const ctx0 = { ...ctx, filters, row: null, selected: filters };
  const outCols = [...cols.map((c) => ({ name: c.label, ref: c })), ...ext.map(([n]) => ({ name: n, ref: null }))];
  if (!cols.length) {
    const vals = ext.map(([, x]) => S(e, x, { ...ctx0, scope: new Set() }));
    return new TV(outCols, ext.length && vals.every((v) => v === null) ? [] : [vals]);
  }
  const combos = e.groupCombos(cols, ctx0).sort(tupleCompare);
  const rows = [];
  for (const t of combos) {
    if (!ext.length) {
      rows.push(t);
      continue;
    }
    const gctx = e.groupCtx(ctx0, cols, t);
    const vals = ext.map(([, x]) => S(e, x, gctx));
    if (vals.some((v) => v !== null)) rows.push([...t, ...vals]);
  }
  return new TV(outCols, rows);
});

table('TOPN', (e, a, ctx) => {
  if (a.length < 2) throw new DaxError('TOPN cần: số dòng, bảng, biểu thức sắp xếp.');
  const n = toNumber(S(e, a[0], ctx));
  const tv = T(e, a[1], ctx);
  const orders = [];
  for (let i = 2; i < a.length; i++) {
    let asc = false;
    const o = a[i + 1];
    if (o && (kw(o) === 'ASC' || kw(o) === 'DESC' || o.t === 'num' || (o.t === 'call' && (o.name === 'TRUE' || o.name === 'FALSE')))) {
      asc = kw(o) === 'ASC' || (o.t === 'num' && o.v === 1) || (o.t === 'call' && o.name === 'TRUE');
      orders.push({ expr: a[i], asc });
      i++;
    } else orders.push({ expr: a[i], asc });
  }
  if (!orders.length) throw new DaxError('TOPN cần biểu thức để sắp xếp, ví dụ TOPN(5, Product, [Total Sales]).');
  const keyed = tv.rows.map((_, ri) => {
    const rc = e.rowCtx(ctx, tv, ri);
    return { ri, k: orders.map((o) => S(e, o.expr, rc)) };
  });
  const cmp = (x, y) => {
    for (let j = 0; j < orders.length; j++) {
      const d = compareRank(x.k[j], y.k[j]);
      if (d) return orders[j].asc ? d : -d;
    }
    return 0;
  };
  keyed.sort(cmp);
  if (n <= 0) return new TV(tv.cols, [], tv.base, tv.base ? [] : null);
  let take = Math.min(n, keyed.length);
  while (take < keyed.length && take > 0 && cmp(keyed[take - 1], keyed[take]) === 0) take++;
  const pick = keyed.slice(0, take).map((x) => x.ri);
  return new TV(tv.cols, pick.map((ri) => tv.rows[ri]), tv.base, tv.base ? pick.map((ri) => tv.ids[ri]) : null);
});

function compareRank(x, y) {
  return sortCompare(x === null ? 0 : x, y === null ? 0 : y);
}

def('RANKX', {
  agg: true,
  impl: (e, a, ctx) => {
    need(a, 2, 5, 'RANKX');
    const tv = T(e, a[0], ctx);
    const vals = tv.rows.map((_, ri) => S(e, a[1], e.rowCtx(ctx, tv, ri)));
    const v = has(a, 2) ? S(e, a[2], ctx) : S(e, a[1], ctx);
    const o = a[3];
    const asc = o && (kw(o) === 'ASC' || (o.t === 'num' && o.v === 1) || (o.t === 'call' && o.name === 'TRUE'));
    const dense = kw(a[4]) === 'DENSE';
    const better = (x) => (asc ? compareRank(x, v) < 0 : compareRank(x, v) > 0);
    if (dense) {
      const set = new Set(vals.filter(better).map((x) => valueKey(x === null ? 0 : x)));
      return set.size + 1;
    }
    return vals.filter(better).length + 1;
  },
});

table('CROSSJOIN', (e, a, ctx) => {
  const tvs = a.map((x) => T(e, x, ctx));
  let rows = [[]];
  for (const tv of tvs) {
    this_check(e, rows.length * tv.rows.length);
    rows = rows.flatMap((r) => tv.rows.map((s) => [...r, ...s.slice(0, tv.cols.length)]));
  }
  return new TV(tvs.flatMap((tv) => tv.cols), rows);
});
function this_check(e, n) {
  e.checkSize(n);
}
table('GENERATE GENERATEALL', (e, a, ctx, node) => {
  const t1 = T(e, a[0], ctx);
  let cols2 = null;
  const rows = [];
  t1.rows.forEach((r, ri) => {
    const t2 = T(e, a[1], e.rowCtx(ctx, t1, ri));
    cols2 = cols2 || t2.cols;
    if (!t2.rows.length && node.name === 'GENERATEALL') rows.push([...r.slice(0, t1.cols.length), ...t2.cols.map(() => null)]);
    for (const s of t2.rows) rows.push([...r.slice(0, t1.cols.length), ...s.slice(0, t2.cols.length)]);
    this_check(e, rows.length);
  });
  return new TV([...t1.cols, ...(cols2 || [])], rows);
});
table('UNION', (e, a, ctx) => {
  const tvs = a.map((x) => T(e, x, ctx));
  const w = tvs[0].cols.length;
  if (tvs.some((t) => t.cols.length !== w)) throw new DaxError('UNION: các bảng phải có cùng số cột.');
  const cols = tvs[0].cols.map((c, i) => ({ name: c.name, ref: tvs.every((t) => t.cols[i].ref === c.ref) ? c.ref : null }));
  return new TV(cols, tvs.flatMap((t) => t.rows.map((r) => r.slice(0, w))));
});
for (const name of ['INTERSECT', 'EXCEPT']) {
  table(name, (e, a, ctx) => {
    const t1 = T(e, a[0], ctx);
    const t2 = T(e, a[1], ctx);
    const w = t1.cols.length;
    if (t2.cols.length !== w) throw new DaxError(`${name}: hai bảng phải có cùng số cột.`);
    const set = new Set(t2.rows.map((r) => tkey(r.slice(0, w))));
    const keep = [];
    t1.rows.forEach((r, i) => {
      if (set.has(tkey(r.slice(0, w))) === (name === 'INTERSECT')) keep.push(i);
    });
    return new TV(t1.cols, keep.map((i) => t1.rows[i]), t1.base, t1.base ? keep.map((i) => t1.ids[i]) : null);
  });
}
table('GENERATESERIES', (e, a, ctx) => {
  const start = S(e, a[0], ctx);
  const end = S(e, a[1], ctx);
  const step = has(a, 2) ? toNumber(S(e, a[2], ctx)) : 1;
  if (step <= 0) throw new DaxError('GENERATESERIES cần bước nhảy lớn hơn 0.');
  const rows = [];
  const isD = start instanceof DDate;
  const s0 = toNumber(start);
  const s1 = toNumber(end);
  e.checkSize(Math.floor((s1 - s0) / step) + 1);
  for (let k = 0, x = s0; x <= s1 + 1e-9; k++, x = s0 + k * step) rows.push([isD ? new DDate(x) : Math.round(x * 1e10) / 1e10]);
  return new TV([{ name: 'Value', ref: null }], rows);
});
table('CALENDAR', (e, a, ctx) => {
  const s = toDate(S(e, a[0], ctx));
  const t = toDate(S(e, a[1], ctx));
  if (!s || !t) throw new DaxError('CALENDAR cần ngày bắt đầu và ngày kết thúc.');
  e.checkSize(t.s - s.s + 1);
  const rows = [];
  for (let x = s.s; x <= t.s; x++) rows.push([new DDate(x)]);
  return new TV([{ name: 'Date', ref: null }], rows);
});
table('CALENDARAUTO', (e) => {
  const dc = e.model.dateCol;
  const all = dc.table.rows.map((r) => r[dc.idx]).filter(Boolean);
  const lo = all.reduce((m, d) => (d.s < m.s ? d : m));
  const hi = all.reduce((m, d) => (d.s > m.s ? d : m));
  const rows = [];
  for (let x = DDate.fromYMD(lo.y, 1, 1).s; x <= DDate.fromYMD(hi.y, 12, 31).s; x++) rows.push([new DDate(x)]);
  return new TV([{ name: 'Date', ref: null }], rows);
});
table('DATATABLE', () => {
  throw new DaxError('DATATABLE chưa được hỗ trợ trong trình giả lập; dùng bảng { (1, "a"), (2, "b") } thay thế.');
});

// ======================= time intelligence =======================
// Visible dates of the date column argument (column reference or a table of dates).
function datesArg(e, node, ctx, fname) {
  if (node.t === 'col') {
    const c = e.resolveColumn(node, ctx, fname);
    const ids = e.visibleIds(c.table, ctx);
    const dates = [...new Map(ids.map((id) => c.table.rows[id][c.idx]).filter(Boolean).map((d) => [d.s, d])).values()].sort((x, y) => x.s - y.s);
    return { col: c, dates };
  }
  const tv = T(e, node, ctx);
  const ci = tv.cols.findIndex((c) => c.ref && c.ref.type === 'date');
  if (ci < 0) throw new DaxError(`${fname} cần cột ngày của bảng Date, ví dụ 'Date'[Date].`);
  const dates = [...new Map(tv.rows.map((r) => r[ci]).filter(Boolean).map((d) => [d.s, d])).values()].sort((x, y) => x.s - y.s);
  return { col: tv.cols[ci].ref, dates };
}
function allDatesSet(c) {
  if (!c._dateSet) c._dateSet = new Map(c.table.rows.map((r) => r[c.idx]).filter(Boolean).map((d) => [d.s, d]));
  return c._dateSet;
}
function datesTV(c, serials) {
  const all = allDatesSet(c);
  const rows = [...new Set(serials)].filter((s) => all.has(s)).sort((x, y) => x - y).map((s) => [all.get(s)]);
  return new TV([{ name: c.label, ref: c }], rows);
}
function range(a, b) {
  const out = [];
  for (let x = a; x <= b; x++) out.push(x);
  return out;
}
const periodMonths = (unit) => ({ MONTH: 1, QUARTER: 3, YEAR: 12 })[unit];
function periodStart(d, unit) {
  if (unit === 'YEAR') return DDate.fromYMD(d.y, 1, 1);
  if (unit === 'QUARTER') return DDate.fromYMD(d.y, Math.floor((d.m - 1) / 3) * 3 + 1, 1);
  return DDate.fromYMD(d.y, d.m, 1);
}
function periodEnd(d, unit) {
  const s = periodStart(d, unit);
  return new DDate(addMonths(s, periodMonths(unit)).s - 1);
}
function shiftDates(dates, n, unit) {
  const out = [];
  for (const d of dates) {
    if (unit === 'DAY') {
      out.push(d.s + n);
      continue;
    }
    const s = addMonths(d, n * periodMonths(unit));
    out.push(s.s);
    if (d.d === daysInMonth(d.y, d.m)) for (let x = s.s + 1; x <= endOfMonth(s).s; x++) out.push(x);
  }
  return out;
}
function unitOf(node, fname) {
  const u = kw(node);
  if (!['DAY', 'MONTH', 'QUARTER', 'YEAR'].includes(u)) throw new DaxError(`${fname} cần đơn vị DAY, MONTH, QUARTER hoặc YEAR.`);
  return u;
}
function toDatePeriod(e, a, ctx, unit, fname, yearEndNode) {
  const { col, dates } = datesArg(e, a[0], ctx, fname);
  if (!dates.length) return datesTV(col, []);
  const last = dates[dates.length - 1];
  let start = periodStart(last, unit);
  if (unit === 'YEAR' && yearEndNode && yearEndNode.t !== 'empty') {
    const ye = toText(S(e, yearEndNode, ctx));
    const m = /^(\d{1,2})[/-](\d{1,2})$/.exec(ye.trim());
    if (!m) throw new DaxError('Ngày kết thúc năm tài chính viết dạng "6/30".');
    const em = +m[1];
    const ed = +m[2];
    let s = new DDate(DDate.fromYMD(last.y, em, ed).s + 1);
    if (s.s > last.s) s = new DDate(DDate.fromYMD(last.y - 1, em, ed).s + 1);
    start = s;
  }
  return datesTV(col, range(start.s, last.s));
}
table('DATESYTD', (e, a, ctx) => toDatePeriod(e, a, ctx, 'YEAR', 'DATESYTD', a[1]));
table('DATESQTD', (e, a, ctx) => toDatePeriod(e, a, ctx, 'QUARTER', 'DATESQTD'));
table('DATESMTD', (e, a, ctx) => toDatePeriod(e, a, ctx, 'MONTH', 'DATESMTD'));
for (const [name, fn] of [['TOTALYTD', 'DATESYTD'], ['TOTALQTD', 'DATESQTD'], ['TOTALMTD', 'DATESMTD']]) {
  def(name, {
    agg: true,
    impl: (e, a, ctx) => {
      need(a, 2, 4, name);
      const datesNode = { t: 'call', name: fn, args: fn === 'DATESYTD' && has(a, 3) ? [a[1], a[3]] : [a[1]] };
      const filters = [datesNode];
      if (has(a, 2)) filters.push(a[2]);
      return e.calculate(a[0], filters, ctx, false);
    },
  });
}
table('DATEADD', (e, a, ctx) => {
  need(a, 3, 3, 'DATEADD');
  const { col, dates } = datesArg(e, a[0], ctx, 'DATEADD');
  return datesTV(col, shiftDates(dates, toNumber(S(e, a[1], ctx)), unitOf(a[2], 'DATEADD')));
});
table('SAMEPERIODLASTYEAR', (e, a, ctx) => {
  const { col, dates } = datesArg(e, a[0], ctx, 'SAMEPERIODLASTYEAR');
  return datesTV(col, shiftDates(dates, -1, 'YEAR'));
});
table('PARALLELPERIOD', (e, a, ctx) => {
  const { col, dates } = datesArg(e, a[0], ctx, 'PARALLELPERIOD');
  if (!dates.length) return datesTV(col, []);
  const unit = unitOf(a[2], 'PARALLELPERIOD');
  const n = toNumber(S(e, a[1], ctx)) * periodMonths(unit);
  const s = addMonths(periodStart(dates[0], unit), n);
  const t = new DDate(addMonths(periodStart(dates[dates.length - 1], unit), n + periodMonths(unit)).s - 1);
  return datesTV(col, range(s.s, t.s));
});
for (const [name, unit, dir] of [
  ['PREVIOUSDAY', 'DAY', -1], ['PREVIOUSMONTH', 'MONTH', -1], ['PREVIOUSQUARTER', 'QUARTER', -1], ['PREVIOUSYEAR', 'YEAR', -1],
  ['NEXTDAY', 'DAY', 1], ['NEXTMONTH', 'MONTH', 1], ['NEXTQUARTER', 'QUARTER', 1], ['NEXTYEAR', 'YEAR', 1],
]) {
  table(name, (e, a, ctx) => {
    const { col, dates } = datesArg(e, a[0], ctx, name);
    if (!dates.length) return datesTV(col, []);
    const ref = dir < 0 ? dates[0] : dates[dates.length - 1];
    if (unit === 'DAY') return datesTV(col, [ref.s + dir]);
    const s = addMonths(periodStart(ref, unit), dir * periodMonths(unit));
    return datesTV(col, range(s.s, periodEnd(s, unit).s));
  });
}
table('DATESBETWEEN', (e, a, ctx) => {
  need(a, 3, 3, 'DATESBETWEEN');
  const c = e.resolveColumn(a[0], ctx, 'DATESBETWEEN');
  const all = [...allDatesSet(c).keys()];
  const s = toDate(S(e, a[1], ctx));
  const t = toDate(S(e, a[2], ctx));
  const lo = s ? s.s : Math.min(...all);
  const hi = t ? t.s : Math.max(...all);
  return datesTV(c, all.filter((x) => x >= lo && x <= hi));
});
table('DATESINPERIOD', (e, a, ctx) => {
  need(a, 4, 4, 'DATESINPERIOD');
  const c = e.resolveColumn(a[0], ctx, 'DATESINPERIOD');
  const start = toDate(S(e, a[1], ctx));
  if (!start) return datesTV(c, []);
  const n = toNumber(S(e, a[2], ctx));
  const unit = unitOf(a[3], 'DATESINPERIOD');
  let other;
  if (unit === 'DAY') other = start.s + n;
  else {
    const shifted = addMonths(start, n * periodMonths(unit));
    // month-end dates move to month ends, so -3 MONTH from 30 Apr covers 1 Feb to 30 Apr
    other = start.d === daysInMonth(start.y, start.m) ? endOfMonth(shifted).s : shifted.s;
  }
  return n < 0 ? datesTV(c, range(other + 1, start.s)) : datesTV(c, range(start.s, other - 1));
});
for (const [name, pick] of [['FIRSTDATE', 0], ['LASTDATE', 1]]) {
  table(name, (e, a, ctx) => {
    const { col, dates } = datesArg(e, a[0], ctx, name);
    if (!dates.length) return datesTV(col, []);
    return datesTV(col, [pick ? dates[dates.length - 1].s : dates[0].s]);
  });
}
for (const [name, unit, end] of [
  ['STARTOFMONTH', 'MONTH', 0], ['STARTOFQUARTER', 'QUARTER', 0], ['STARTOFYEAR', 'YEAR', 0],
  ['ENDOFMONTH', 'MONTH', 1], ['ENDOFQUARTER', 'QUARTER', 1], ['ENDOFYEAR', 'YEAR', 1],
]) {
  table(name, (e, a, ctx) => {
    const { col, dates } = datesArg(e, a[0], ctx, name);
    if (!dates.length) return datesTV(col, []);
    return datesTV(col, [end ? periodEnd(dates[dates.length - 1], unit).s : periodStart(dates[0], unit).s]);
  });
}
function nonBlankDate(e, a, ctx, last, name) {
  const c = e.resolveColumn(a[0], ctx, name);
  const tv = e.distinctTV([c], e.visibleIds(c.table, ctx));
  const order = last ? [...tv.rows.keys()].reverse() : [...tv.rows.keys()];
  for (const i of order) {
    const v = S(e, a[1], e.rowCtx(ctx, tv, i));
    if (v !== null) return { row: tv.rows[i], value: v, tv };
  }
  return { row: null, value: null, tv };
}
for (const [name, last] of [['FIRSTNONBLANK', 0], ['LASTNONBLANK', 1]]) {
  table(name, (e, a, ctx) => {
    const r = nonBlankDate(e, a, ctx, last, name);
    return new TV(r.tv.cols, r.row ? [r.row] : []);
  });
}
def('FIRSTNONBLANKVALUE', { agg: true, impl: (e, a, ctx) => nonBlankDate(e, a, ctx, 0, 'FIRSTNONBLANKVALUE').value });
def('LASTNONBLANKVALUE', { agg: true, impl: (e, a, ctx) => nonBlankDate(e, a, ctx, 1, 'LASTNONBLANKVALUE').value });
for (const [name, fn] of [['CLOSINGBALANCEMONTH', 'ENDOFMONTH'], ['CLOSINGBALANCEQUARTER', 'ENDOFQUARTER'], ['CLOSINGBALANCEYEAR', 'ENDOFYEAR']]) {
  def(name, {
    agg: true,
    impl: (e, a, ctx) => {
      const filters = [{ t: 'call', name: fn, args: [a[1]] }];
      if (has(a, 2)) filters.push(a[2]);
      return e.calculate(a[0], filters, ctx, false);
    },
  });
}
for (const [name, unit] of [['OPENINGBALANCEMONTH', 'MONTH'], ['OPENINGBALANCEQUARTER', 'QUARTER'], ['OPENINGBALANCEYEAR', 'YEAR']]) {
  def(name, {
    agg: true,
    impl: (e, a, ctx) => {
      const { col, dates } = datesArg(e, a[1], ctx, name);
      if (!dates.length) return null;
      const day = periodStart(dates[0], unit).s - 1;
      const f = new ColFilter([col], allDatesSet(col).has(day) ? [[allDatesSet(col).get(day)]] : []);
      return e.calculate(a[0], [], { ...ctx, filters: e.addFilter(e.transition(ctx), f), row: null }, false);
    },
  });
}

