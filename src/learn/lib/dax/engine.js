// DAX evaluation engine: filter context, row context, context transition, relationships.
// It implements the commonly used part of DAX (see functions.js) with the documented
// semantics; it is a teaching simulator, not the VertiPaq engine.
import { DaxError, parseQuery } from './parser.js';
import { valueKey, toBool, toText, arith, compare, strictEqual, sortCompare, DDate } from './values.js';
import { FN } from './functions.js';

const STEP_LIMIT = 12_000_000;
const MAX_ROWS = 200_000;

export class TV {
  constructor(cols, rows, base = null, ids = null) {
    this.cols = cols; // [{ name, ref: Column|null }]
    this.rows = rows; // [[values]]
    this.base = base; // Table when every row is a row of that table
    this.ids = ids; // row ids into base
    this._ix = null;
  }
  refIndex(ref) {
    if (!this._ix) {
      this._ix = new Map();
      this.cols.forEach((c, i) => {
        if (c.ref && !this._ix.has(c.ref)) this._ix.set(c.ref, i);
      });
    }
    const i = this._ix.get(ref);
    return i === undefined ? -1 : i;
  }
  nameIndex(name) {
    const n = name.toLowerCase();
    let i = this.cols.findIndex((c) => !c.ref && c.name.toLowerCase() === n);
    if (i === -1) i = this.cols.findIndex((c) => c.name.toLowerCase() === n);
    if (i === -1) i = this.cols.findIndex((c) => c.ref && c.ref.name.toLowerCase() === n);
    return i;
  }
}

const tkey = (tuple) => (tuple.length === 1 ? valueKey(tuple[0]) : tuple.map(valueKey).join('\u0001'));

let FID = 0;
export class ColFilter {
  constructor(cols, tuples) {
    this.id = ++FID;
    this.kind = 'cols';
    this.cols = cols;
    this.tuples = tuples;
    this.set = new Set(tuples.map(tkey));
    this.proj = new Map();
  }
  projectSet(idxs) {
    const k = idxs.join(',');
    let s = this.proj.get(k);
    if (!s) {
      s = new Set(this.tuples.map((t) => tkey(idxs.map((i) => t[i]))));
      this.proj.set(k, s);
    }
    return s;
  }
  tables() {
    return new Set(this.cols.map((c) => c.table));
  }
}

// A filter on whole rows of a table; "covers" lists the other (one-side) tables of its
// expanded table that the filter also restricts.
export class RowFilter {
  constructor(base, idSet, covers) {
    this.id = ++FID;
    this.kind = 'rows';
    this.base = base;
    this.idSet = idSet;
    this.covers = covers;
    this.mapped = new Map();
  }
  tables() {
    return new Set([this.base, ...this.covers]);
  }
}

const REL0 = { key: '', active: new Map(), cross: new Map() };

export class Engine {
  constructor(model) {
    this.model = model;
    this.steps = 0;
    this.visCache = new Map();
    this.pathCache = new Map();
    this.fkeys = new WeakMap();
    this.fsigs = new WeakMap();
    this.memo = new Map();
    this.stack = [];
  }

  tick() {
    if (++this.steps > STEP_LIMIT) {
      throw new DaxError('Biểu thức quá nặng nên trình giả lập đã dừng. Thường do lặp lồng nhau trên bảng lớn (ví dụ FILTER(Sales, ...) bên trong một hàm lặp khác).');
    }
  }

  rootCtx() {
    return { filters: [], row: null, vars: null, rel: REL0, scope: null, selected: null, extra: new Map() };
  }

  // ---------------- relationships ----------------
  relActive(r, rel) {
    if (rel.cross.get(r.id) === 'none') return false;
    const o = rel.active.get(r.id);
    return o === undefined ? r.active : o;
  }
  relCross(r, rel) {
    const c = rel.cross.get(r.id);
    return c && c !== 'none' ? c : r.cross;
  }
  // many -> one chain of relationships from table a to table b (null when unreachable)
  path(a, b, rel) {
    if (a === b) return [];
    const key = `${a.name}>${b.name}#${rel.key}`;
    if (this.pathCache.has(key)) return this.pathCache.get(key);
    const seen = new Set([a]);
    let frontier = [[a, []]];
    let found = null;
    while (frontier.length && !found) {
      const next = [];
      for (const [t, p] of frontier) {
        for (const r of this.model.rels) {
          if (r.from.table !== t || !this.relActive(r, rel) || seen.has(r.to.table)) continue;
          const np = [...p, r];
          if (r.to.table === b) {
            found = np;
            break;
          }
          seen.add(r.to.table);
          next.push([r.to.table, np]);
        }
        if (found) break;
      }
      frontier = next;
    }
    this.pathCache.set(key, found);
    return found;
  }
  expanded(t, rel) {
    const out = new Set([t]);
    for (const u of this.model.tableList) if (u !== t && this.path(t, u, rel)) out.add(u);
    return out;
  }
  findRel(c1, c2) {
    const r = this.model.rels.find((x) => (x.from === c1 && x.to === c2) || (x.from === c2 && x.to === c1));
    if (!r) throw new DaxError(`Không có quan hệ nào giữa ${c1.label} và ${c2.label} trong mô hình.`);
    return r;
  }
  withRel(rel, change) {
    const active = new Map(rel.active);
    const cross = new Map(rel.cross);
    change(active, cross);
    const key = JSON.stringify([[...active].sort(), [...cross].sort()]);
    return { key, active, cross };
  }

  // ---------------- filters ----------------
  accessor(T, c, rel) {
    if (c.table === T) {
      const ci = c.idx;
      const rows = T.rows;
      return (id) => rows[id][ci];
    }
    const p = this.path(T, c.table, rel);
    if (!p) return null;
    const rows = c.table.rows;
    const ci = c.idx;
    return (id) => {
      let r = id;
      for (const h of p) {
        r = h.map[r];
        if (r < 0) return null;
      }
      return rows[r][ci];
    };
  }

  filterTest(f, T, rel) {
    if (f.kind === 'cols') {
      const accs = f.cols.map((c) => this.accessor(T, c, rel));
      const reach = [];
      accs.forEach((a, i) => a && reach.push(i));
      if (!reach.length) return null;
      if (reach.length === 1) {
        const a = accs[reach[0]];
        const set = f.cols.length === 1 ? f.set : f.projectSet(reach);
        return (id) => set.has(valueKey(a(id)));
      }
      const set = reach.length === f.cols.length ? f.set : f.projectSet(reach);
      const ra = reach.map((i) => accs[i]);
      return (id) => set.has(ra.map((a) => valueKey(a(id))).join('\u0001'));
    }
    // row filter
    if (f.base === T) return (id) => f.idSet.has(id);
    if (f.covers.has(T)) {
      const p = this.path(f.base, T, rel);
      if (p) {
        const mk = `${T.name}#${rel.key}`;
        let allowed = f.mapped.get(mk);
        if (!allowed) {
          allowed = new Set();
          for (const id of f.idSet) {
            let r = id;
            for (const h of p) {
              r = h.map[r];
              if (r < 0) break;
            }
            if (r >= 0) allowed.add(r);
          }
          f.mapped.set(mk, allowed);
        }
        return (id) => allowed.has(id);
      }
    }
    const p = this.path(T, f.base, rel);
    if (p) {
      return (id) => {
        let r = id;
        for (const h of p) {
          r = h.map[r];
          if (r < 0) return false;
        }
        return f.idSet.has(r);
      };
    }
    return null;
  }

  // Row ids of T reachable through one many->one hop from a small filter on the one side.
  hopCandidates(f, T, rel) {
    const U = f.kind === 'rows' ? f.base : f.cols.length === 1 ? f.cols[0].table : null;
    if (!U || U === T) return null;
    const p = this.path(T, U, rel);
    if (!p || p.length !== 1) return null;
    const h = p[0];
    let uIds;
    if (f.kind === 'rows') {
      if (f.idSet.size > 400) return null;
      uIds = f.idSet;
    } else {
      if (f.set.size > 400) return null;
      const ix = U.index(f.cols[0]);
      uIds = [];
      for (const k of f.set) {
        const l = ix.get(k);
        if (l) for (const id of l) uIds.push(id);
      }
    }
    const tix = T.index(h.from);
    const out = [];
    for (const uid of uIds) {
      const l = tix.get(valueKey(U.rows[uid][h.to.idx]));
      if (l) for (const id of l) out.push(id);
    }
    return out;
  }

  // canonical text of a filter list, used to memoize measure results
  fsig(filters) {
    let k = this.fsigs.get(filters);
    if (k === undefined) {
      k = filters
        .map((f) => {
          if (!f.sig) {
            f.sig = f.kind === 'cols'
              ? `c:${f.cols.map((c) => c.key).join(',')}:${[...f.set].sort().join('\u0002')}`
              : `r:${f.base.name}:${[...f.covers].map((t) => t.name).sort().join(',')}:${[...f.idSet].sort((a, b) => a - b).join(',')}`;
          }
          return f.sig;
        })
        .sort()
        .join('\u0003');
      this.fsigs.set(filters, k);
    }
    return k;
  }

  fkey(filters) {
    let k = this.fkeys.get(filters);
    if (k === undefined) {
      k = filters.map((f) => f.id).sort((a, b) => a - b).join(',');
      this.fkeys.set(filters, k);
    }
    return k;
  }

  visibleIds(T, ctx) {
    const key = `${T.name}|${this.fkey(ctx.filters)}|${ctx.rel.key}`;
    const hit = this.visCache.get(key);
    if (hit) return hit;
    const rel = ctx.rel;
    const tests = [];
    let cand = null;
    for (const f of ctx.filters) {
      const t = this.filterTest(f, T, rel);
      if (!t) continue;
      tests.push(t);
      let ids;
      if (f.kind === 'cols' && f.cols.length === 1 && f.cols[0].table === T && f.set.size <= 400) {
        const ix = T.index(f.cols[0]);
        ids = [];
        for (const k of f.set) {
          const l = ix.get(k);
          if (l) for (const id of l) ids.push(id);
        }
      } else if (f.kind === 'rows' && f.base === T) ids = [...f.idSet];
      else ids = this.hopCandidates(f, T, rel);
      if (ids && (!cand || ids.length < cand.length)) cand = ids;
    }
    // bidirectional relationships: filters on the many side reach this (one side) table
    for (const r of this.model.rels) {
      if (r.to.table !== T || !this.relActive(r, rel) || this.relCross(r, rel) !== 'both') continue;
      const M = r.from.table;
      const relevant = ctx.filters.some((f) =>
        [...f.tables()].some((X) => X !== T && !this.path(T, X, rel) && (X === M || this.path(M, X, rel))),
      );
      if (!relevant) continue;
      const blocked = this.withRel(rel, (a, c) => c.set(r.id, 'single'));
      const mIds = this.visibleIds(M, { ...ctx, rel: blocked });
      const keys = new Set(mIds.map((id) => valueKey(M.rows[id][r.from.idx])));
      const ci = r.to.idx;
      tests.push((id) => keys.has(valueKey(T.rows[id][ci])));
    }
    let out;
    if (cand) {
      cand = [...new Set(cand)].sort((a, b) => a - b);
      out = tests.length ? cand.filter((id) => tests.every((t) => t(id))) : cand;
    } else {
      const n = T.rows.length;
      out = [];
      for (let id = 0; id < n; id++) {
        let ok = true;
        for (const t of tests) {
          if (!t(id)) {
            ok = false;
            break;
          }
        }
        if (ok) out.push(id);
      }
    }
    this.steps += out.length >> 4;
    this.visCache.set(key, out);
    return out;
  }

  coveredCols(f) {
    if (f.kind === 'cols') return new Set(f.cols);
    const s = new Set(f.base.cols);
    for (const t of f.covers) for (const c of t.cols) s.add(c);
    return s;
  }

  removeCols(filters, colSet) {
    let changed = false;
    const out = [];
    for (const f of filters) {
      if (f.kind === 'cols') {
        const keep = [];
        f.cols.forEach((c, i) => !colSet.has(c) && keep.push(i));
        if (keep.length === f.cols.length) out.push(f);
        else {
          changed = true;
          if (keep.length) {
            const seen = new Set();
            const tuples = [];
            for (const t of f.tuples) {
              const p = keep.map((i) => t[i]);
              const k = tkey(p);
              if (!seen.has(k)) {
                seen.add(k);
                tuples.push(p);
              }
            }
            out.push(new ColFilter(keep.map((i) => f.cols[i]), tuples));
          }
        }
      } else {
        if (f.base.cols.every((c) => colSet.has(c))) {
          changed = true;
          continue;
        }
        const covers = new Set([...f.covers].filter((t) => !t.cols.every((c) => colSet.has(c))));
        if (covers.size !== f.covers.size) {
          changed = true;
          out.push(new RowFilter(f.base, f.idSet, covers));
        } else out.push(f);
      }
    }
    return changed ? out : filters;
  }

  addFilter(filters, f, keep = false) {
    let next = filters;
    if (!keep) {
      next = this.removeCols(next, this.coveredCols(f));
      const dc = this.model.dateCol;
      if (dc && ((f.kind === 'cols' && f.cols.includes(dc)) || (f.kind === 'rows' && f.base === dc.table))) {
        next = this.removeCols(next, new Set(dc.table.cols));
      }
    }
    return [...next, f];
  }

  filterFromTV(tv, rel) {
    if (tv.base) return new RowFilter(tv.base, new Set(tv.ids), new Set([...this.expanded(tv.base, rel)].filter((t) => t !== tv.base)));
    const idx = [];
    const refs = [];
    tv.cols.forEach((c, i) => {
      if (c.ref && !refs.includes(c.ref)) {
        refs.push(c.ref);
        idx.push(i);
      }
    });
    if (!refs.length) return null;
    return new ColFilter(refs, tv.rows.map((r) => idx.map((i) => r[i])));
  }

  // Context transition: every row context becomes a filter.
  transition(ctx) {
    if (!ctx.row) return ctx.filters;
    const chain = [];
    for (let r = ctx.row; r; r = r.up) chain.unshift(r);
    let filters = ctx.filters;
    for (const rc of chain) {
      const tv = rc.tv;
      if (tv.base) {
        filters = this.addFilter(filters, new RowFilter(tv.base, new Set([tv.ids[rc.i]]), new Set()));
      } else {
        const refs = [];
        const vals = [];
        tv.cols.forEach((c, i) => {
          if (c.ref && !refs.includes(c.ref)) {
            refs.push(c.ref);
            vals.push(tv.rows[rc.i][i]);
          }
        });
        if (refs.length) filters = this.addFilter(filters, new ColFilter(refs, [vals]));
      }
    }
    return filters;
  }

  // ---------------- tables ----------------
  baseTV(T, ids) {
    return new TV(
      T.cols.map((c) => ({ name: c.label, ref: c })),
      ids.map((id) => T.rows[id]),
      T,
      ids,
    );
  }
  allIds(T) {
    return T.rows.map((_, i) => i);
  }
  // distinct tuples of columns (same table) over the given row ids, sorted
  distinctTV(cols, ids) {
    const T = cols[0].table;
    const seen = new Map();
    for (const id of ids) {
      const row = T.rows[id];
      const t = cols.map((c) => row[c.idx]);
      const k = tkey(t);
      if (!seen.has(k)) seen.set(k, t);
    }
    const rows = [...seen.values()].sort(tupleCompare);
    return new TV(cols.map((c) => ({ name: c.label, ref: c })), rows);
  }
  checkSize(n) {
    if (n > MAX_ROWS) throw new DaxError(`Bảng trung gian quá lớn (hơn ${MAX_ROWS.toLocaleString('vi-VN')} dòng). Kiểm tra CROSSJOIN hoặc GENERATESERIES.`);
  }

  rowCtx(ctx, tv, i) {
    return { ...ctx, row: { tv, i, up: ctx.row } };
  }

  // ---------------- name resolution ----------------
  lookupVar(ctx, name) {
    const n = name.toLowerCase();
    for (let v = ctx.vars; v; v = v.up) if (v.name === n) return v;
    return null;
  }
  measureByName(ctx, name) {
    const n = name.toLowerCase();
    return ctx.extra.get(n) || this.model.measures.get(n) || null;
  }
  resolveColumn(node, ctx, fname) {
    if (node.t !== 'col') throw new DaxError(`${fname} cần một tham chiếu cột dạng Bảng[Cột].`);
    if (node.table) {
      const T = this.model.table(node.table);
      if (!T) throw new DaxError(`Không tìm thấy bảng '${node.table}'.`);
      const c = T.col(node.col);
      if (!c) {
        if (this.measureByName(ctx, node.col)) throw new DaxError(`${fname} cần một cột, nhưng [${node.col}] là measure.`);
        throw new DaxError(`Bảng '${T.name}' không có cột [${node.col}].`);
      }
      return c;
    }
    for (let r = ctx.row; r; r = r.up) {
      const B = r.tv.base;
      const c = B && B.col(node.col);
      if (c) return c;
    }
    if (this.measureByName(ctx, node.col)) throw new DaxError(`${fname} cần một cột, nhưng [${node.col}] là measure.`);
    const hits = this.model.tableList.map((t) => t.col(node.col)).filter(Boolean);
    if (hits.length === 1) return hits[0];
    throw new DaxError(`Không xác định được cột [${node.col}]. Hãy viết kèm tên bảng, ví dụ Sales[${node.col}].`);
  }

  colValue(node, ctx) {
    if (!node.table) {
      for (let r = ctx.row; r; r = r.up) {
        const i = r.tv.nameIndex(node.col);
        if (i >= 0) return r.tv.rows[r.i][i];
      }
      const m = this.measureByName(ctx, node.col);
      if (m) return this.evalMeasure(m, ctx);
      throw new DaxError(`Không tìm thấy measure hoặc cột [${node.col}].`);
    }
    const T = this.model.table(node.table);
    const c = T && T.col(node.col);
    if (!c) {
      const m = this.measureByName(ctx, node.col);
      if (m) return this.evalMeasure(m, ctx);
      if (!T) throw new DaxError(`Không tìm thấy bảng '${node.table}'.`);
      throw new DaxError(`Bảng '${T.name}' không có cột [${node.col}].`);
    }
    for (let r = ctx.row; r; r = r.up) {
      const tv = r.tv;
      const i = tv.refIndex(c);
      if (i >= 0) return tv.rows[r.i][i];
      if (tv.base === T) return T.rows[tv.ids[r.i]][c.idx];
    }
    throw new DaxError(
      `Không xác định được một giá trị duy nhất cho cột ${c.label}. Cột chỉ đọc được trong ngữ cảnh dòng (calculated column, hàm lặp như SUMX/FILTER/ADDCOLUMNS). Trong measure, hãy bọc bằng hàm tổng hợp như SUM, MAX hoặc dùng SUMX.`,
    );
  }

  evalMeasure(m, ctx) {
    if (this.stack.includes(m)) throw new DaxError(`Measure [${m.name}] tham chiếu vòng tới chính nó.`);
    this.stack.push(m);
    try {
      const filters = this.transition(ctx);
      const key = `${m.name}|${this.fsig(filters)}|${ctx.rel.key}|${ctx.scope ? [...ctx.scope].join(',') : ''}|${ctx.selected ? this.fsig(ctx.selected) : '-'}`;
      if (this.memo.has(key)) return this.memo.get(key);
      const v = this.evalScalar(m.ast, { ...ctx, filters, row: null, vars: null });
      this.memo.set(key, v);
      return v;
    } finally {
      this.stack.pop();
    }
  }

  // ---------------- evaluation ----------------
  isTableNode(node, ctx) {
    switch (node.t) {
      case 'name': {
        const v = this.lookupVar(ctx, node.v);
        if (v) return v.value instanceof TV;
        return !!this.model.table(node.v);
      }
      case 'call': {
        const f = FN[node.name];
        return !!f && f.kind === 'table';
      }
      case 'ctor':
        return true;
      case 'let':
        return this.isTableNode(node.body, { ...ctx, vars: node.vars.reduce((up, v) => ({ name: v.name.toLowerCase(), value: this.isTableNode(v.expr, ctx) ? new TV([], []) : 0, up }), ctx.vars) });
      default:
        return false;
    }
  }

  evalLet(node, ctx, asTable) {
    let vars = ctx.vars;
    for (const v of node.vars) {
      const c = { ...ctx, vars };
      const value = this.isTableNode(v.expr, c) ? this.evalTable(v.expr, c) : this.evalScalar(v.expr, c);
      vars = { name: v.name.toLowerCase(), value, up: vars };
    }
    const c = { ...ctx, vars };
    return asTable ? this.evalTable(node.body, c) : this.evalScalar(node.body, c);
  }

  toScalar(tv, what = 'bảng') {
    if (!tv.rows.length) return null;
    if (tv.cols.length !== 1) throw new DaxError(`Một ${what} có nhiều cột được dùng ở chỗ cần một giá trị đơn.`);
    if (tv.rows.length > 1) {
      throw new DaxError(`Một ${what} có nhiều giá trị được dùng ở chỗ cần một giá trị đơn. Ví dụ VALUES() trả về nhiều dòng: dùng SELECTEDVALUE, MAX hoặc kiểm tra HASONEVALUE trước.`);
    }
    return tv.rows[0][0];
  }

  evalScalar(node, ctx) {
    this.tick();
    switch (node.t) {
      case 'num':
      case 'str':
        return node.v;
      case 'empty':
        return null;
      case 'col':
        return this.colValue(node, ctx);
      case 'name': {
        const v = this.lookupVar(ctx, node.v);
        if (v) return v.value instanceof TV ? this.toScalar(v.value, `biến ${node.v}`) : v.value;
        const up = node.v.toUpperCase();
        if (up === 'TRUE') return true;
        if (up === 'FALSE') return false;
        if (this.model.table(node.v)) throw new DaxError(`Bảng '${node.v}' được dùng ở chỗ cần một giá trị. Hãy dùng hàm như COUNTROWS('${node.v}') hoặc SUMX('${node.v}', ...).`);
        throw new DaxError(`Không tìm thấy biến, bảng hay hàm tên "${node.v}".`);
      }
      case 'call': {
        const f = FN[node.name];
        if (!f) throw new DaxError(`Hàm ${node.name} chưa có trong trình giả lập DAX này (hoặc tên hàm bị gõ sai).`);
        if (f.kind === 'table') return this.toScalar(f.impl(this, node.args, ctx, node), `kết quả của ${node.name}`);
        return f.impl(this, node.args, ctx, node);
      }
      case 'un': {
        const v = this.evalScalar(node.e, ctx);
        if (node.op === 'NOT') return !toBool(v);
        return v === null ? null : arith('-', 0, v);
      }
      case 'bin':
        return this.evalBinary(node, ctx);
      case 'in': {
        const v = this.evalScalar(node.l, ctx);
        const tv = this.evalTable(node.r, ctx);
        if (tv.cols.length !== 1) throw new DaxError('Vế phải của IN phải là bảng một cột, ví dụ { "A", "B" }.');
        return tv.rows.some((r) => (v === null || r[0] === null ? v === r[0] : compare(v, r[0]) === 0));
      }
      case 'let':
        return this.evalLet(node, ctx, false);
      case 'ctor':
        return this.toScalar(this.evalTable(node, ctx), 'bảng { }');
      default:
        throw new DaxError('Biểu thức không hợp lệ.');
    }
  }

  evalBinary(node, ctx) {
    const op = node.op;
    if (op === '&&') return toBool(this.evalScalar(node.l, ctx)) ? toBool(this.evalScalar(node.r, ctx)) : false;
    if (op === '||') return toBool(this.evalScalar(node.l, ctx)) ? true : toBool(this.evalScalar(node.r, ctx));
    const a = this.evalScalar(node.l, ctx);
    const b = this.evalScalar(node.r, ctx);
    switch (op) {
      case '=':
        return compare(a, b) === 0;
      case '==':
        return strictEqual(a, b);
      case '<>':
        return compare(a, b) !== 0;
      case '<':
        return compare(a, b) < 0;
      case '>':
        return compare(a, b) > 0;
      case '<=':
        return compare(a, b) <= 0;
      case '>=':
        return compare(a, b) >= 0;
      case '&':
        return toText(a) + toText(b);
      default:
        return arith(op, a, b);
    }
  }

  evalTable(node, ctx) {
    this.tick();
    switch (node.t) {
      case 'name': {
        const v = this.lookupVar(ctx, node.v);
        if (v) {
          if (v.value instanceof TV) return v.value;
          throw new DaxError(`Biến ${node.v} chứa một giá trị, không phải bảng.`);
        }
        const T = this.model.table(node.v);
        if (!T) throw new DaxError(`Không tìm thấy bảng hoặc biến "${node.v}".`);
        return this.baseTV(T, this.visibleIds(T, ctx));
      }
      case 'call': {
        const f = FN[node.name];
        if (!f) throw new DaxError(`Hàm ${node.name} chưa có trong trình giả lập DAX này (hoặc tên hàm bị gõ sai).`);
        if (f.kind !== 'table') throw new DaxError(`${node.name} trả về một giá trị, không phải bảng.`);
        return f.impl(this, node.args, ctx, node);
      }
      case 'ctor': {
        const rows = node.rows.map((r) => r.map((e) => this.evalScalar(e, ctx)));
        const width = Math.max(1, ...rows.map((r) => r.length));
        if (rows.some((r) => r.length !== width)) throw new DaxError('Các dòng trong { } phải có cùng số cột.');
        const cols = width === 1 ? [{ name: 'Value', ref: null }] : Array.from({ length: width }, (_, i) => ({ name: `Value${i + 1}`, ref: null }));
        return new TV(cols, rows);
      }
      case 'let':
        return this.evalLet(node, ctx, true);
      case 'col':
        throw new DaxError(`Cột ${node.table ? `'${node.table}'` : ''}[${node.col}] được dùng ở chỗ cần một bảng. Dùng VALUES(...) hoặc ALL(...) để lấy bảng giá trị của cột.`);
      default:
        throw new DaxError('Ở đây cần một biểu thức trả về bảng.');
    }
  }

  // ---------------- CALCULATE ----------------
  modsFromArg(node, ctx, mods, keep) {
    if (node.t === 'empty') return;
    if (node.t === 'call') {
      const n = node.name;
      if (n === 'KEEPFILTERS') return this.modsFromArg(node.args[0], ctx, mods, true);
      if (n === 'ALL' || n === 'ALLNOBLANKROW' || n === 'REMOVEFILTERS') {
        if (!node.args.length || node.args[0].t === 'empty') mods.push({ type: 'remove', all: true });
        else mods.push({ type: 'remove', cols: this.colsOfArgs(node.args, ctx, n) });
        return;
      }
      if (n === 'ALLEXCEPT') {
        const T = this.tableOfArg(node.args[0], n);
        const except = new Set(node.args.slice(1).map((a) => this.resolveColumn(a, ctx, n)));
        const cols = new Set();
        for (const t of this.expanded(T, ctx.rel)) for (const c of t.cols) if (!except.has(c)) cols.add(c);
        mods.push({ type: 'remove', cols });
        return;
      }
      if (n === 'ALLSELECTED') {
        const all = !node.args.length || node.args[0].t === 'empty';
        const cols = all ? null : this.colsOfArgs(node.args, ctx, n);
        mods.push({ type: 'remove', all, cols, restore: true });
        return;
      }
      if (n === 'USERELATIONSHIP') {
        const r = this.findRel(this.resolveColumn(node.args[0], ctx, n), this.resolveColumn(node.args[1], ctx, n));
        mods.push({ type: 'rel', apply: (a) => {
          for (const x of this.model.rels) {
            const same = (x.from.table === r.from.table && x.to.table === r.to.table) || (x.from.table === r.to.table && x.to.table === r.from.table);
            if (same) a.set(x.id, x === r);
          }
        } });
        return;
      }
      if (n === 'CROSSFILTER') {
        const r = this.findRel(this.resolveColumn(node.args[0], ctx, n), this.resolveColumn(node.args[1], ctx, n));
        const d = node.args[2] && node.args[2].t === 'name' ? node.args[2].v.toUpperCase() : '';
        const dir = d === 'BOTH' ? 'both' : d === 'NONE' ? 'none' : d.startsWith('ONEWAY') ? 'single' : null;
        if (!dir) throw new DaxError('CROSSFILTER cần hướng lọc: BOTH, ONEWAY hoặc NONE.');
        mods.push({ type: 'rel', apply: (a, c) => c.set(r.id, dir) });
        return;
      }
    }
    if (this.isTableNode(node, ctx)) {
      const f = this.filterFromTV(this.evalTable(node, ctx), ctx.rel);
      if (f) mods.push({ type: 'filter', f, keep });
      return;
    }
    // Boolean predicate: CALCULATE(x, T[c] = v) means FILTER(ALL(T[c]), T[c] = v).
    const cols = [];
    this.collectCols(node, ctx, cols);
    if (!cols.length) throw new DaxError('Điều kiện lọc trong CALCULATE cần tham chiếu ít nhất một cột, ví dụ Product[Category] = "Điện tử".');
    const tables = new Set(cols.map((c) => c.table));
    if (tables.size > 1) {
      throw new DaxError(`Một điều kiện lọc dạng True/False chỉ được dùng cột của một bảng (đang dùng ${[...tables].map((t) => t.name).join(', ')}). Tách thành nhiều điều kiện hoặc dùng FILTER.`);
    }
    const all = this.distinctTV(cols, this.allIds(cols[0].table));
    const keepRows = all.rows.filter((_, i) => toBool(this.evalScalar(node, this.rowCtx(ctx, all, i))));
    mods.push({ type: 'filter', f: new ColFilter(cols, keepRows), keep });
  }

  collectCols(node, ctx, out) {
    if (!node || typeof node !== 'object') return;
    if (node.t === 'col') {
      if (!node.table) {
        if (this.measureByName(ctx, node.col)) {
          throw new DaxError(
            `Measure [${node.col}] không được dùng trực tiếp trong điều kiện lọc True/False của CALCULATE. Dùng FILTER, ví dụ CALCULATE(..., FILTER(VALUES(Customer[CustomerKey]), [${node.col}] > 1000000)).`,
          );
        }
        const c = this.resolveColumn(node, ctx, 'Điều kiện lọc');
        if (!out.includes(c)) out.push(c);
        return;
      }
      const T = this.model.table(node.table);
      const c = T && T.col(node.col);
      if (!c) {
        if (this.measureByName(ctx, node.col)) throw new DaxError(`Measure ${node.table}[${node.col}] không được dùng trực tiếp trong điều kiện lọc True/False. Dùng FILTER.`);
        throw new DaxError(`Không tìm thấy cột '${node.table}'[${node.col}].`);
      }
      if (!out.includes(c)) out.push(c);
      return;
    }
    if (node.t === 'call') {
      const f = FN[node.name];
      if (f && (f.kind === 'table' || f.agg)) return;
      for (const a of node.args) this.collectCols(a, ctx, out);
      return;
    }
    if (node.t === 'let') {
      for (const v of node.vars) this.collectCols(v.expr, ctx, out);
      this.collectCols(node.body, ctx, out);
      return;
    }
    for (const k of ['l', 'r', 'e']) if (node[k]) this.collectCols(node[k], ctx, out);
  }

  tableOfArg(node, fname) {
    const name = node.t === 'name' ? node.v : null;
    const T = name && this.model.table(name);
    if (!T) throw new DaxError(`${fname} cần tên một bảng của mô hình.`);
    return T;
  }

  // ALL(T) / ALL(c1, c2) -> set of columns whose filters are removed
  colsOfArgs(args, ctx, fname) {
    const cols = new Set();
    for (const a of args) {
      if (a.t === 'name') {
        const T = this.tableOfArg(a, fname);
        for (const t of this.expanded(T, ctx.rel)) for (const c of t.cols) cols.add(c);
      } else cols.add(this.resolveColumn(a, ctx, fname));
    }
    return cols;
  }

  // ALLSELECTED: drop the current filters on the columns, then restore the filters that were
  // set outside the visual / SUMMARIZECOLUMNS (ctx.selected).
  allSelectedFilters(ctx, filters, cols, all) {
    let out = all ? [] : this.removeCols(filters, cols);
    for (const s of ctx.selected || []) {
      const covered = this.coveredCols(s);
      if (!all && ![...covered].some((c) => cols.has(c))) continue;
      if (all || s.kind === 'rows') out = [...out, s];
      else {
        const outside = new Set(s.cols.filter((c) => !cols.has(c)));
        out = [...out, ...(outside.size ? this.removeCols([s], outside) : [s])];
      }
    }
    return out;
  }

  calculate(exprNode, argNodes, ctx, asTable) {
    const mods = [];
    for (const a of argNodes) this.modsFromArg(a, ctx, mods, false);
    let filters = this.transition(ctx);
    let rel = ctx.rel;
    const relMods = mods.filter((m) => m.type === 'rel');
    if (relMods.length) rel = this.withRel(rel, (a, c) => relMods.forEach((m) => m.apply(a, c)));
    for (const m of mods) {
      if (m.type !== 'remove') continue;
      if (m.restore) filters = this.allSelectedFilters(ctx, filters, m.cols, m.all);
      else filters = m.all ? [] : this.removeCols(filters, m.cols);
    }
    for (const m of mods) if (m.type === 'filter') filters = this.addFilter(filters, m.f, m.keep);
    const nctx = { ...ctx, filters, rel, row: null };
    return asTable ? this.evalTable(exprNode, nctx) : this.evalScalar(exprNode, nctx);
  }

  // ---------------- grouping for SUMMARIZECOLUMNS and visuals ----------------
  groupCombos(cols, ctx) {
    const byTable = new Map();
    cols.forEach((c, i) => {
      if (!byTable.has(c.table)) byTable.set(c.table, []);
      byTable.get(c.table).push(i);
    });
    let combos = [new Array(cols.length).fill(null)];
    for (const [T, idxs] of byTable) {
      const tv = this.distinctTV(idxs.map((i) => cols[i]), this.visibleIds(T, ctx));
      const next = [];
      for (const base of combos) {
        for (const r of tv.rows) {
          const c = base.slice();
          idxs.forEach((ci, j) => (c[ci] = r[j]));
          next.push(c);
        }
      }
      this.checkSize(next.length);
      combos = next;
    }
    return combos;
  }

  groupCtx(ctx0, cols, tuple) {
    let filters = ctx0.filters;
    const byTable = new Map();
    cols.forEach((c, i) => {
      if (!byTable.has(c.table)) byTable.set(c.table, [[], []]);
      byTable.get(c.table)[0].push(c);
      byTable.get(c.table)[1].push(tuple[i]);
    });
    for (const [, [cs, vs]] of byTable) filters = this.addFilter(filters, new ColFilter(cs, [vs]));
    return { ...ctx0, filters, row: null, scope: new Set(cols.map((c) => c.key)) };
  }

  sortKey(c) {
    if (!c.sortBy) return (v) => v;
    if (!c._sortMap) {
      c._sortMap = new Map();
      for (const row of c.table.rows) {
        const k = valueKey(row[c.idx]);
        if (!c._sortMap.has(k)) c._sortMap.set(k, row[c.sortBy.idx]);
      }
    }
    return (v) => c._sortMap.get(valueKey(v)) ?? v;
  }

  // A Power BI style matrix: rows grouped by columns, optional subtotals and grand total.
  matrix({ rows = [], filters = [], measures, subtotals = false, total = true }) {
    const root = this.rootCtx();
    const mods = [];
    for (const f of filters) this.modsFromArg(f, root, mods, false);
    let fl = [];
    for (const m of mods) if (m.type === 'filter') fl = this.addFilter(fl, m.f, m.keep);
    const ctx0 = { ...root, filters: fl, selected: fl };
    const cols = rows.map((r) => (typeof r === 'string' ? this.model.colRef(r) : r));
    const keys = cols.map((c) => this.sortKey(c));
    const evalAll = (ctx) => measures.map((m) => this.evalScalar(m.ast, ctx));
    const out = [];
    if (cols.length) {
      const leaf = this.groupCombos(cols, ctx0);
      leaf.sort((a, b) => {
        for (let i = 0; i < cols.length; i++) {
          const d = sortCompare(keys[i](a[i]), keys[i](b[i]));
          if (d) return d;
        }
        return 0;
      });
      const levels = subtotals ? cols.map((_, k) => k + 1) : [cols.length];
      const emitted = [];
      for (const lv of levels) {
        const seen = new Set();
        for (const t of leaf) {
          const prefix = t.slice(0, lv);
          const k = tkey(prefix);
          if (seen.has(k)) continue;
          seen.add(k);
          const values = evalAll(this.groupCtx(ctx0, cols.slice(0, lv), prefix));
          if (values.every((v) => v === null)) continue;
          emitted.push({ level: lv, keys: prefix, values });
        }
      }
      // hierarchical order: a subtotal row comes right before its children
      emitted.sort((a, b) => {
        const n = Math.min(a.level, b.level);
        for (let i = 0; i < n; i++) {
          const d = sortCompare(keys[i](a.keys[i]), keys[i](b.keys[i]));
          if (d) return d;
        }
        return a.level - b.level;
      });
      out.push(...emitted.map(({ level, keys: k, values }) => ({ level, keys: k, values })));
    }
    if (total || !cols.length) {
      const values = evalAll({ ...ctx0, scope: new Set() });
      out.push({ level: 0, keys: [], values, total: true });
    }
    return { cols: cols.map((c) => c.name), measures: measures.map((m) => m.name), rows: out };
  }

  // Calculated column: evaluate the expression once per row (row context, empty filter context).
  calcColumn(T, ast) {
    const ids = this.allIds(T);
    const tv = this.baseTV(T, ids);
    const root = this.rootCtx();
    return ids.map((_, i) => this.evalScalar(ast, this.rowCtx(root, tv, i)));
  }

  // DEFINE ... EVALUATE ...
  query(text, { extraMeasures = [] } = {}) {
    const q = parseQuery(text);
    const ctx = this.rootCtx();
    for (const m of extraMeasures) ctx.extra.set(m.name.toLowerCase(), m);
    const added = [];
    try {
      for (const d of q.defines) {
        if (d.kind === 'measure') {
          ctx.extra.set(d.name.toLowerCase(), { name: d.name, ast: d.expr });
        } else if (d.kind === 'var') {
          const value = this.isTableNode(d.expr, ctx) ? this.evalTable(d.expr, ctx) : this.evalScalar(d.expr, ctx);
          ctx.vars = { name: d.name.toLowerCase(), value, up: ctx.vars };
        } else if (d.kind === 'column') {
          const T = this.model.table(d.table);
          if (!T) throw new DaxError(`Không tìm thấy bảng '${d.table}'.`);
          if (T.col(d.name)) throw new DaxError(`Bảng '${T.name}' đã có cột [${d.name}].`);
          const values = this.calcColumn(T, d.expr);
          const col = T.addColumn({ name: d.name, type: inferType(values) });
          T.rows.forEach((r, i) => (r[col.idx] = values[i]));
          added.push([T, col]);
          this.visCache.clear();
          this.memo.clear();
        }
      }
      return q.evaluates.map((ev) => {
        const tv = this.evalTable(ev.expr, ctx);
        let rows = tv.rows;
        if (ev.orderBy.length) {
          const keyed = rows.map((r, i) => ({ r, k: ev.orderBy.map((o) => this.evalScalar(o.expr, this.rowCtx(ctx, tv, i))) }));
          keyed.sort((a, b) => {
            for (let i = 0; i < ev.orderBy.length; i++) {
              const d = sortCompare(a.k[i], b.k[i]);
              if (d) return ev.orderBy[i].desc ? -d : d;
            }
            return 0;
          });
          rows = keyed.map((x) => x.r);
        }
        return { columns: tv.cols.map((c) => c.name), rows: rows.map((r) => tv.cols.map((_, i) => r[i])) };
      });
    } finally {
      for (const [T, col] of added.reverse()) {
        T.cols.pop();
        T.colMap.delete(col.name.toLowerCase());
        T.rows.forEach((r) => r.pop());
        T.indexes.delete(col.idx);
      }
      if (added.length) this.visCache.clear();
    }
  }
}

export function inferType(values) {
  const v = values.find((x) => x !== null && x !== undefined);
  if (v instanceof DDate) return 'date';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'decimal';
  if (typeof v === 'boolean') return 'bool';
  return 'text';
}

export function tupleCompare(a, b) {
  for (let i = 0; i < a.length; i++) {
    const d = sortCompare(a[i], b[i]);
    if (d) return d;
  }
  return 0;
}

export { tkey };
