// Mini report builder for the Power BI track (parts E/F): report state, visual data and grading.
// Pure logic (no React) so tools/verify-pq.mjs can run it in Node.
//
// report = {
//   theme: 'default' | 'accessible' | 'green',
//   measures: [{ name, expr }],               // report measures ("New measure")
//   bins: [{ name, ref, size }],              // numeric column groups ("New group" > Bin)
//   visuals: [{ id, type, x, y, w, h, fields: { well: [item] }, title, altText,
//               labels, totals, sort: { by: 'axis' | n, desc }, topN: { n, bottom },
//               cf: [{ mode, col, op, value }], analytics: [{ type, value }], selection: [values] }],
//   interactions: { sourceId: { targetId: 'none' } },
// }
// item: { measure: 'Total Sales' } | { ref: 'Sales[Quantity]', agg: 'sum' } | { ref: 'Product[Category]' }
// runtime (not saved): { selected: { visualId: { refs, values } }, drill: { visualId: { level, path, expanded } } }
import { createModel, runMeasure, DaxError } from '../dax/index.js';
import { buildJson, fullState, parseRef, columnDef } from './model.js';

export const PAGE_W = 960;
export const PAGE_H = 540;

const W = (id, label, accepts, max = 0) => ({ id, label, accepts, max });
const CATEGORY_WELLS = [W('axis', 'X-axis', 'column'), W('legend', 'Legend', 'column', 1), W('values', 'Y-axis', 'value'), W('tooltips', 'Tooltips', 'value')];

export const VISUALS = {
  column: { label: 'Clustered column chart', family: 'category', wells: CATEGORY_WELLS },
  stacked: { label: 'Stacked column chart', family: 'category', wells: CATEGORY_WELLS },
  bar: { label: 'Clustered bar chart', family: 'category', wells: [W('axis', 'Y-axis', 'column'), W('legend', 'Legend', 'column', 1), W('values', 'X-axis', 'value'), W('tooltips', 'Tooltips', 'value')] },
  line: { label: 'Line chart', family: 'category', wells: CATEGORY_WELLS },
  pie: { label: 'Donut chart', family: 'category', wells: [W('axis', 'Legend', 'column', 1), W('values', 'Values', 'value', 1), W('tooltips', 'Tooltips', 'value')] },
  card: { label: 'Card', family: 'card', wells: [W('values', 'Fields', 'value', 1)] },
  table: { label: 'Table', family: 'table', wells: [W('columns', 'Columns', 'any')] },
  scatter: { label: 'Scatter chart', family: 'scatter', wells: [W('details', 'Values', 'column', 1), W('x', 'X Axis', 'value', 1), W('y', 'Y Axis', 'value', 1), W('size', 'Size', 'value', 1), W('legend', 'Legend', 'column', 1)] },
  boxplot: { label: 'Box and whisker (AppSource)', family: 'box', wells: [W('axis', 'Category', 'column', 1), W('sample', 'Sampling', 'column', 1), W('values', 'Values', 'value', 1)] },
  slicer: { label: 'Slicer', family: 'slicer', wells: [W('field', 'Field', 'column', 1)] },
};
export const VISUAL_ORDER = ['column', 'stacked', 'bar', 'line', 'pie', 'card', 'table', 'scatter', 'boxplot', 'slicer'];

export const AGG = {
  sum: { label: 'Sum', fn: 'SUM', numeric: true },
  avg: { label: 'Average', fn: 'AVERAGE', numeric: true },
  min: { label: 'Minimum', fn: 'MIN', numeric: true },
  max: { label: 'Maximum', fn: 'MAX', numeric: true },
  median: { label: 'Median', fn: 'MEDIAN', numeric: true },
  stdev: { label: 'Standard deviation', fn: 'STDEV.P', numeric: true },
  var: { label: 'Variance', fn: 'VAR.P', numeric: true },
  count: { label: 'Count', fn: 'COUNTA' },
  distinct: { label: 'Count (Distinct)', fn: 'DISTINCTCOUNT' },
};

export const ANALYTICS = {
  constant: { label: 'Constant line', needs: 'value' },
  min: { label: 'Min line' },
  max: { label: 'Max line' },
  average: { label: 'Average line' },
  median: { label: 'Median line' },
  percentile: { label: 'Percentile line', needs: 'percent' },
  trend: { label: 'Trend line', only: ['line', 'scatter'] },
};
export const analyticsFor = (type) => (['column', 'stacked', 'bar', 'line', 'scatter'].includes(type) ? Object.keys(ANALYTICS).filter((k) => !ANALYTICS[k].only || ANALYTICS[k].only.includes(type)) : []);

export const THEMES = {
  default: { label: 'Mặc định', colors: ['#2f6fdf', '#f08a3c', '#22a39f', '#8e5bd6', '#d94f70', '#7a8b2e', '#c29a14', '#5a6b7d'] },
  accessible: { label: 'Dễ phân biệt màu', colors: ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#f0e442', '#000000'] },
  green: { label: 'Xanh lá', colors: ['#2f6b4f', '#8fbf9f', '#c9a227', '#4e8fb3', '#b3563c', '#6f5ba7', '#7c8a5c', '#3e4a45'] },
};

// ---------------------------------------------------------------- fields
const NONE_BY_DEFAULT = /(key|^year$|^monthnumber$|^weekdaynumber$|^orderid$)/i;
export const isNumericType = (t) => t === 'int' || t === 'decimal';

export function columnType(base, report, ref) {
  const bin = (report?.bins || []).find((b) => lc(`${parseRef(b.ref).table}[${b.name}]`) === lc(ref));
  if (bin) return Number.isInteger(bin.size) ? 'int' : 'decimal';
  return columnDef(base, ref)?.column.type || null;
}
const lc = (s) => String(s).toLowerCase();

// numeric column that Power BI would sum by default (keys, years and month numbers are not)
export function isSummarizable(base, report, ref) {
  return isNumericType(columnType(base, report, ref)) && !NONE_BY_DEFAULT.test(parseRef(ref).column);
}

// The well a field goes to when it is dropped on the visual itself (or clicked in the Data pane).
export function defaultWell(base, report, type, fields, field) {
  const wantValue = !!field.measure || isSummarizable(base, report, field.ref);
  const wells = VISUALS[type].wells.filter((w) => w.id !== 'tooltips');
  const fits = (w) => (wantValue ? w.accepts !== 'column' : w.accepts !== 'value');
  const room = (w) => !w.max || (fields[w.id] || []).length < w.max;
  return wells.find((w) => fits(w) && room(w)) || wells.find(fits) || null;
}

// Move the fields of a visual into the wells of another visual type.
export function convertFields(base, report, fields, type) {
  const out = {};
  const all = Object.entries(fields).flatMap(([k, list]) => (k === 'tooltips' ? [] : list));
  for (const item of all) {
    const field = item.measure ? { measure: item.measure } : { ref: item.ref };
    const well = defaultWell(base, report, type, out, item.agg ? { measure: 'x' } : field);
    if (!well || (well.max && (out[well.id] || []).length >= well.max)) continue;
    let next;
    try {
      next = well.accepts === 'column' ? (item.measure ? null : { ref: item.ref }) : isValueItem(item) || well.accepts === 'any' ? item : itemFor(base, report, field, well.accepts);
    } catch {
      next = null;
    }
    if (next) out[well.id] = [...(out[well.id] || []), next];
  }
  return out;
}

export function autoTitle(v) {
  const f = v.fields || {};
  const names = (k) => (f[k] || []).map(itemLabel);
  switch (VISUALS[v.type].family) {
    case 'card':
    case 'slicer':
      return '';
    case 'table':
      return '';
    case 'scatter':
      return names('x').length && names('y').length ? `${names('y')[0]} and ${names('x')[0]}${names('details').length ? ` by ${names('details')[0]}` : ''}` : '';
    case 'box':
      return names('values').length ? `${names('values')[0]}${names('axis').length ? ` by ${names('axis')[0]}` : ''}` : '';
    default: {
      const vals = names('values');
      const axis = names('axis');
      if (!vals.length) return '';
      return `${vals.join(' and ')}${axis.length ? ` by ${axis.join(', ')}` : ''}${names('legend').length ? ` and ${names('legend')[0]}` : ''}`;
    }
  }
}

// The item a field becomes when dropped into a well of the given kind.
export function itemFor(base, report, field, accepts) {
  if (field.measure) {
    if (accepts === 'column') throw new DaxError('Ô này chỉ nhận cột, không nhận measure.');
    return { measure: field.measure };
  }
  const t = columnType(base, report, field.ref);
  if (accepts === 'column') return { ref: field.ref };
  const name = parseRef(field.ref).column;
  if (accepts === 'any') return isNumericType(t) && !NONE_BY_DEFAULT.test(name) ? { ref: field.ref, agg: 'sum' } : { ref: field.ref };
  return { ref: field.ref, agg: isNumericType(t) && !NONE_BY_DEFAULT.test(name) ? 'sum' : 'count' };
}

export function itemLabel(item) {
  if (item.measure) return item.measure;
  const col = parseRef(item.ref).column;
  if (!item.agg) return col;
  if (item.agg === 'distinct') return `Count of ${col} (Distinct)`;
  return `${AGG[item.agg].label} of ${col}`;
}
export const isValueItem = (item) => !!(item.measure || item.agg);

export function daxRef(ref) {
  const { table, column } = parseRef(ref);
  return `'${table}'[${column}]`;
}
export function itemExpr(item) {
  if (item.measure) return `[${item.measure}]`;
  return `${AGG[item.agg].fn} ( ${daxRef(item.ref)} )`;
}

// Shorthand used by lessons and exercises: '[Total Sales]', 'sum(Sales[Quantity])', 'Product[Category]'.
export function parseItem(text) {
  if (typeof text !== 'string') return text;
  const m = /^\[(.+)\]$/.exec(text.trim());
  if (m) return { measure: m[1] };
  const a = /^(\w+)\((.+)\)$/.exec(text.trim());
  if (a) return { ref: a[2].trim(), agg: a[1].toLowerCase() };
  return { ref: text.trim() };
}

// ---------------------------------------------------------------- report state
let nextId = 1;
export const newId = () => `v${Date.now().toString(36)}${(nextId++).toString(36)}`;

// Fill defaults and expand shorthand. Visuals without a position are laid out three per row.
export function makeReport(spec = {}) {
  const visuals = (spec.visuals || []).map((v, i) => {
    const fields = {};
    for (const [k, list] of Object.entries(v.fields || {})) fields[k] = (Array.isArray(list) ? list : [list]).map(parseItem);
    const auto = { x: 10 + (i % 3) * 315, y: 10 + Math.floor(i / 3) * 262, w: 305, h: 252 };
    return { id: v.id || `v${i + 1}`, type: v.type, ...auto, ...pick(v, ['x', 'y', 'w', 'h']), fields, ...omit(v, ['id', 'type', 'x', 'y', 'w', 'h', 'fields']) };
  });
  return {
    theme: spec.theme || 'default',
    measures: spec.measures || [],
    bins: spec.bins || [],
    visuals,
    interactions: spec.interactions || {},
  };
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

export function validReport(r) {
  return !!r && typeof r === 'object' && Array.isArray(r.visuals) && r.visuals.every((v) => VISUALS[v.type] && v.fields);
}

// A free spot on the page for a new visual.
export function freeSpot(report, w = 305, h = 252) {
  const taken = report.visuals;
  for (let y = 10; y + h <= PAGE_H + 400; y += 10) {
    for (let x = 10; x + w <= PAGE_W; x += 10) {
      if (!taken.some((v) => x < v.x + v.w + 5 && x + w + 5 > v.x && y < v.y + v.h + 5 && y + h + 5 > v.y)) return { x, y, w, h };
    }
  }
  return { x: 10, y: 10, w, h };
}

// ---------------------------------------------------------------- model
const modelCache = new Map();

// The course model plus the report's bins (extra columns) and measures.
export function reportModel(base, report) {
  const key = JSON.stringify([report.bins || [], report.measures || []]);
  let entry = modelCache.get(key);
  if (entry && entry.base === base) return entry.model;
  const json = buildJson(base, fullState(base));
  json.dateTable = { table: 'Date', column: 'Date' };
  for (const b of report.bins || []) {
    const { table, column } = parseRef(b.ref);
    const t = json.tables.find((x) => lc(x.name) === lc(table));
    if (!t) throw new DaxError(`Không có bảng ${table}.`);
    const idx = t.columns.findIndex((c) => lc(c.name) === lc(column));
    if (idx < 0) throw new DaxError(`Không có cột ${b.ref}.`);
    t.columns = [...t.columns, { name: b.name, type: Number.isInteger(b.size) ? t.columns[idx].type : 'decimal', description: `Nhóm ${column} theo khoảng ${b.size}.` }];
    t.rows = t.rows.map((r) => [...r, binValue(r[idx], b.size)]);
  }
  json.measures = [...json.measures, ...(report.measures || []).map((m) => ({ table: 'Sales', name: m.name, expression: m.expr }))];
  const model = createModel(json);
  if (modelCache.size > 20) modelCache.clear();
  modelCache.set(key, { base, model });
  return model;
}

export function binValue(v, size) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const r = Math.floor(n / size) * size;
  return Number.isInteger(size) ? r : Math.round(r * 1e9) / 1e9;
}

// Throws a DaxError when the measure does not compile against the report model.
export function checkMeasure(base, report, measure) {
  if (!/^[\p{L}\p{N} _%()-]+$/u.test(measure.name.trim())) throw new DaxError('Tên measure chỉ gồm chữ, số, khoảng trắng và _ % ( ) -.');
  const clash = [...base.measures, ...report.measures].some((m) => lc(m.name) === lc(measure.name.trim()) && m !== measure.replacing);
  if (clash) throw new DaxError(`Đã có measure tên "${measure.name.trim()}".`);
  const others = report.measures.filter((m) => m !== measure.replacing);
  const model = reportModel(base, { ...report, measures: [...others, { name: measure.name.trim(), expr: measure.expr }] });
  runMeasure(model, `M = [${measure.name.trim()}]`, {});
}

// ---------------------------------------------------------------- filters
export function daxLiteral(v, type) {
  if (v === null || v === undefined) return 'BLANK ()';
  if (type === 'date') {
    const [y, m, d] = String(v).slice(0, 10).split('-').map(Number);
    return `DATE ( ${y}, ${m}, ${d} )`;
  }
  if (type === 'bool') return v ? 'TRUE ()' : 'FALSE ()';
  if (isNumericType(type)) return String(v);
  return `"${String(v).replace(/"/g, '""')}"`;
}

function eqFilter(base, report, ref, v) {
  const t = columnType(base, report, ref);
  return v === null ? `ISBLANK ( ${daxRef(ref)} )` : `${daxRef(ref)} = ${daxLiteral(v, t)}`;
}
function inFilter(base, report, ref, values) {
  if (values.length === 1) return eqFilter(base, report, ref, values[0]);
  const t = columnType(base, report, ref);
  return `${daxRef(ref)} IN { ${values.map((v) => daxLiteral(v, t)).join(', ')} }`;
}

// Filters other visuals put on visual v: slicer selections and cross-filter selections,
// unless Edit interactions set the pair to 'none'.
export function filtersFor(base, report, v, runtime = {}) {
  const out = [];
  for (const s of report.visuals) {
    if (s.id === v.id) continue;
    if (report.interactions?.[s.id]?.[v.id] === 'none') continue;
    if (s.type === 'slicer') {
      const ref = s.fields.field?.[0]?.ref;
      if (ref && s.selection?.length) out.push(inFilter(base, report, ref, s.selection));
      continue;
    }
    const sel = runtime.selected?.[s.id];
    if (sel) sel.refs.forEach((ref, i) => out.push(eqFilter(base, report, ref, sel.values[i])));
  }
  return out;
}

// ---------------------------------------------------------------- computing visuals
const measureRun = (model, items, rows, filters, total = false) => {
  const list = items.length ? items : [{ measure: null, expr: '1' }];
  const exprs = list.map((it) => it.expr || itemExpr(it));
  const r = runMeasure(model, `M = ${exprs[exprs.length - 1]}`, { rows, extras: exprs.slice(0, -1), filters, total });
  return r.matrix;
};

const keyText = (v) => (v === null || v === undefined ? '(Blank)' : typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v));

// -> result object for the renderer; throws DaxError for invalid configurations.
export function computeVisual(base, report, v, runtime = {}) {
  const model = reportModel(base, report);
  const filters = filtersFor(base, report, v, runtime);
  const f = v.fields || {};
  const fam = VISUALS[v.type].family;

  if (fam === 'card') {
    const item = f.values?.[0];
    if (!item) return { kind: 'empty', need: 'Kéo một measure hoặc một cột số vào ô Fields.' };
    const m = measureRun(model, [item], [], filters, true);
    return { kind: 'card', value: m.rows[0]?.values[0] ?? null, label: itemLabel(item) };
  }

  if (fam === 'slicer') {
    const item = f.field?.[0];
    if (!item) return { kind: 'empty', need: 'Kéo một cột vào ô Field.' };
    const m = measureRun(model, [], [item.ref], filters, false);
    return { kind: 'slicer', ref: item.ref, label: itemLabel(item), values: m.rows.filter((r) => !r.total).map((r) => r.keys[0]) };
  }

  if (fam === 'table') {
    const items = f.columns || [];
    if (!items.length) return { kind: 'empty', need: 'Kéo cột hoặc measure vào ô Columns.' };
    const groups = items.filter((it) => !isValueItem(it));
    const values = items.filter(isValueItem);
    const m = measureRun(model, values, groups.map((g) => g.ref), filters, v.totals !== false && values.length > 0 && groups.length > 0);
    const order = items.map((it) => (isValueItem(it) ? { value: values.indexOf(it) } : { group: groups.indexOf(it) }));
    const toRow = (r) => order.map((o) => (o.group !== undefined ? (r.total ? null : r.keys[o.group]) : r.values[o.value] ?? null));
    let rows = m.rows.filter((r) => !r.total).map((r) => ({ cells: toRow(r), keys: r.keys }));
    const total = m.rows.find((r) => r.total && groups.length);
    rows = sortRows(rows, v.sort, (r, by) => r.cells[by], 0, false);
    if (v.topN?.n && values.length) rows = topN(rows, v.topN, (r) => r.cells[order.findIndex((o) => o.value === 0)]);
    return {
      kind: 'table',
      columns: items.map((it) => ({ label: itemLabel(it), value: isValueItem(it), ref: it.ref })),
      groupRefs: groups.map((g) => g.ref),
      rows,
      total: total ? toRow(total) : null,
    };
  }

  if (fam === 'scatter') {
    const x = f.x?.[0];
    const y = f.y?.[0];
    if (!x || !y) return { kind: 'empty', need: 'Cần một giá trị ở X Axis và một ở Y Axis.' };
    const size = f.size?.[0];
    const rows = [f.details?.[0]?.ref, f.legend?.[0]?.ref].filter(Boolean);
    const m = measureRun(model, [x, y, size].filter(Boolean), rows, filters, rows.length === 0);
    const points = m.rows
      .filter((r) => !r.total || rows.length === 0)
      .filter((r) => r.values[0] !== null && r.values[1] !== null)
      .map((r) => ({ keys: r.keys, label: f.details?.[0] ? keyText(r.keys[0]) : 'Tất cả', legend: f.legend?.[0] ? keyText(r.keys[rows.length - 1]) : null, x: r.values[0], y: r.values[1], size: size ? r.values[2] : null }));
    return { kind: 'scatter', points, refs: rows, xLabel: itemLabel(x), yLabel: itemLabel(y), sizeLabel: size ? itemLabel(size) : null, legendLabel: f.legend?.[0] ? itemLabel(f.legend[0]) : null };
  }

  if (fam === 'box') {
    const val = f.values?.[0];
    const sample = f.sample?.[0];
    if (!val || !sample) return { kind: 'empty', need: 'Cần một cột ở Sampling (mỗi điểm dữ liệu là một giá trị của cột này) và một giá trị ở Values.' };
    const cat = f.axis?.[0];
    const rows = [cat?.ref, sample.ref].filter(Boolean);
    const m = measureRun(model, [val], rows, filters, false);
    const groups = new Map();
    for (const r of m.rows) {
      if (r.total || r.values[0] === null) continue;
      const k = cat ? keyText(r.keys[0]) : 'Tất cả';
      if (!groups.has(k)) groups.set(k, { label: k, key: cat ? r.keys[0] : null, values: [] });
      groups.get(k).values.push(r.values[0]);
    }
    return { kind: 'box', refs: cat ? [cat.ref] : [], valueLabel: itemLabel(val), groups: [...groups.values()].map((g) => ({ ...g, ...boxStats(g.values) })) };
  }

  // category charts
  const axis = f.axis || [];
  const values = f.values || [];
  if (!axis.length || !values.length) return { kind: 'empty', need: v.type === 'pie' ? 'Cần một cột ở Legend và một giá trị ở Values.' : 'Cần ít nhất một cột ở trục và một giá trị.' };
  const legend = v.type !== 'pie' ? f.legend?.[0] : null;
  const shownValues = legend ? values.slice(0, 1) : values;
  const tooltips = f.tooltips || [];
  const drill = runtime.drill?.[v.id] || { level: 0, path: [] };
  const level = Math.min(drill.level || 0, axis.length - 1);
  const levelRefs = drill.expanded ? axis.slice(0, level + 1).map((a) => a.ref) : [axis[level].ref];
  const drillFilters = drill.expanded ? [] : (drill.path || []).slice(0, level).map((val, i) => eqFilter(base, report, axis[i].ref, val));
  const rows = [...levelRefs, legend?.ref].filter(Boolean);
  const m = measureRun(model, [...shownValues, ...tooltips], rows, [...filters, ...drillFilters], false);
  const nAxis = levelRefs.length;
  const cats = new Map();
  const seriesNames = [];
  for (const r of m.rows) {
    if (r.total) continue;
    const ck = r.keys.slice(0, nAxis);
    const k = JSON.stringify(ck);
    if (!cats.has(k)) cats.set(k, { keys: ck, label: ck.map(keyText).join(' '), values: {}, tips: {} });
    const c = cats.get(k);
    if (legend) {
      const s = keyText(r.keys[nAxis]);
      if (!seriesNames.includes(s)) seriesNames.push(s);
      c.values[s] = r.values[0];
      c.legendKey ??= {};
      c.legendKey[s] = r.keys[nAxis];
    } else {
      shownValues.forEach((it, i) => (c.values[itemLabel(it)] = r.values[i]));
    }
    tooltips.forEach((it, i) => (c.tips[itemLabel(it)] = r.values[shownValues.length + i]));
  }
  if (!legend) seriesNames.push(...shownValues.map(itemLabel));
  let categories = [...cats.values()];
  const firstVal = (c) => seriesNames.reduce((s, n) => s + (c.values[n] ?? 0), 0);
  const defaultSort = v.type === 'line' ? { by: 'axis', desc: false } : { by: 0, desc: true };
  categories = sortRows(categories, v.sort || defaultSort, (c, by) => (by === 'axis' ? null : legend ? firstVal(c) : c.values[seriesNames[by]] ?? null), 0, true);
  if (v.topN?.n) categories = topN(categories, v.topN, firstVal);
  return {
    kind: 'category',
    refs: levelRefs,
    legendRef: legend?.ref || null,
    legendLabel: legend ? itemLabel(legend) : null,
    valueLabel: itemLabel(shownValues[0]),
    axisLabel: levelRefs.map((r) => parseRef(r).column).join(' / '),
    level,
    levels: axis.length,
    drill,
    categories: categories.map((c) => ({ keys: c.keys, label: c.label, tips: c.tips, legendKey: c.legendKey || null })),
    series: seriesNames.map((name) => ({ name, values: categories.map((c) => c.values[name] ?? null) })),
  };
}

// Sort rows by axis order (engine order, already sorted by the axis and Sort by column) or a value.
function sortRows(list, sort, valueOf, defBy = 0, axisIsEngineOrder = false) {
  if (!sort) return list;
  const idx = list.map((x, i) => [x, i]);
  if (sort.by === 'axis') {
    if (axisIsEngineOrder) return sort.desc ? idx.reverse().map((p) => p[0]) : list;
    return list;
  }
  const by = sort.by ?? defBy;
  idx.sort((a, b) => {
    const va = valueOf(a[0], by);
    const vb = valueOf(b[0], by);
    if (va === vb) return a[1] - b[1];
    if (va === null) return 1;
    if (vb === null) return -1;
    const d = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'vi');
    return sort.desc ? -d : d;
  });
  return idx.map((p) => p[0]);
}

// Keep the top (or bottom) N by value, in the current display order.
function topN(list, { n, bottom }, valueOf) {
  const ranked = list.map((x, i) => [x, i, valueOf(x) ?? -Infinity]).sort((a, b) => (bottom ? a[2] - b[2] : b[2] - a[2]) || a[1] - b[1]);
  const keep = new Set(ranked.slice(0, n).map((r) => r[1]));
  return list.filter((_, i) => keep.has(i));
}

// ---------------------------------------------------------------- statistics helpers
export function quantile(sorted, p) {
  if (!sorted.length) return null;
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  return sorted[lo] + (h - lo) * ((sorted[Math.min(lo + 1, sorted.length - 1)] ?? sorted[lo]) - sorted[lo]);
}

export function boxStats(values) {
  const s = [...values].sort((a, b) => a - b);
  const q1 = quantile(s, 0.25);
  const median = quantile(s, 0.5);
  const q3 = quantile(s, 0.75);
  const iqr = q3 - q1;
  const loF = q1 - 1.5 * iqr;
  const hiF = q3 + 1.5 * iqr;
  const inside = s.filter((x) => x >= loF && x <= hiF);
  return {
    n: s.length,
    q1,
    median,
    q3,
    mean: s.reduce((a, b) => a + b, 0) / s.length,
    lo: inside[0] ?? q1,
    hi: inside[inside.length - 1] ?? q3,
    outliers: s.filter((x) => x < loF || x > hiF),
  };
}

// Values the Analytics pane lines are computed over (the plotted points of the first series).
export function analyticsValue(line, values) {
  const s = values.filter((x) => typeof x === 'number').sort((a, b) => a - b);
  if (!s.length) return null;
  switch (line.type) {
    case 'constant':
      return Number(line.value) || 0;
    case 'min':
      return s[0];
    case 'max':
      return s[s.length - 1];
    case 'average':
      return s.reduce((a, b) => a + b, 0) / s.length;
    case 'median':
      return quantile(s, 0.5);
    case 'percentile':
      return quantile(s, Math.min(100, Math.max(0, Number(line.value) || 0)) / 100);
    default:
      return null;
  }
}

// Least squares y = a + b x.
export function linearFit(points) {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((s, p) => s + p[0], 0) / n;
  const my = points.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  if (!sxx) return null;
  const b = sxy / sxx;
  return { a: my - b * mx, b };
}

// ---------------------------------------------------------------- grading
// A visual's data as plain rows, for comparing two reports.
export function gridOf(res) {
  switch (res.kind) {
    case 'card':
      return [[res.value]];
    case 'slicer':
      return res.values.map((x) => [keyText(x)]);
    case 'table':
      return res.rows.map((r) => r.cells.map((c, i) => (res.columns[i].value ? c : keyText(c))));
    case 'scatter':
      return res.points.map((p) => [p.label, p.legend, p.x, p.y, p.size].filter((x) => x !== null));
    case 'box':
      return res.groups.map((g) => [g.label, g.lo, g.q1, g.median, g.q3, g.hi]);
    case 'category': {
      const out = [];
      res.categories.forEach((c, i) => {
        if (res.legendRef) res.series.forEach((s) => s.values[i] !== null && out.push([c.label, s.name, s.values[i]]));
        else out.push([c.label, ...res.series.map((s) => s.values[i])]);
      });
      return out;
    }
    default:
      return [];
  }
}

const near = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)) : a === b);
const rowKey = (r) => JSON.stringify(r.map((x) => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x)));

// Rows compared with their numbers sorted, so the order of value fields does not matter.
function normRow(r) {
  const nums = r.filter((x) => typeof x === 'number').sort((a, b) => a - b);
  const rest = r.filter((x) => typeof x !== 'number');
  return [...rest, ...nums];
}

export function sameGrid(got, want, ordered) {
  if (got.length !== want.length) return { ok: false, why: `có ${got.length} dòng dữ liệu, cần ${want.length}` };
  const g = got.map(normRow);
  const w = want.map(normRow);
  if (g.some((r, i) => r.length !== w[i]?.length) && g[0]?.length !== w[0]?.length) return { ok: false, why: `mỗi điểm dữ liệu có ${g[0]?.length ?? 0} giá trị, cần ${w[0]?.length ?? 0}` };
  if (ordered) {
    for (let i = 0; i < w.length; i++) {
      if (g[i].length !== w[i].length || g[i].some((x, j) => !near(x, w[i][j]))) {
        const sameSet = sameGrid(got, want, false).ok;
        return { ok: false, why: sameSet ? 'số liệu đúng nhưng thứ tự chưa đúng' : `dòng ${i + 1} khác: có ${fmtRow(got[i])}, cần ${fmtRow(want[i])}` };
      }
    }
    return { ok: true };
  }
  const bag = new Map();
  for (const r of w) bag.set(rowKey(r), (bag.get(rowKey(r)) || 0) + 1);
  for (const r of g) {
    const k = rowKey(r);
    if (!bag.get(k)) return { ok: false, why: `có dòng ${fmtRow(r.filter((x) => x !== null))} không có trong kết quả mong đợi` };
    bag.set(k, bag.get(k) - 1);
  }
  return { ok: true };
}
const fmtRow = (r) => r.map((x) => (typeof x === 'number' ? fmtNumber(x) : x)).join(' · ');

export function fmtNumber(x, digits = 2) {
  if (x === null || x === undefined) return '';
  if (typeof x !== 'number') return String(x);
  return x.toLocaleString('vi-VN', { maximumFractionDigits: digits });
}

const typeNames = (types) => types.map((t) => VISUALS[t].label).join(' hoặc ');

// expect: [{ visual: solution visual id, types: [...], ordered, analytics: [...], cf: { mode, col }, altText, title }]
// plus top-level { theme }. Data are compared with no cross-filter selection.
export function gradeReport(base, user, solution, expect = {}) {
  const items = expect.visuals || solution.visuals.filter((v) => v.type !== 'slicer').map((v) => ({ visual: v.id }));
  const used = new Set();
  for (const e of items) {
    const sv = solution.visuals.find((v) => v.id === e.visual);
    const want = gridOf(computeVisual(base, solution, sv));
    const types = e.types || [sv.type];
    const candidates = user.visuals.filter((v) => types.includes(v.type) && !used.has(v.id));
    const name = e.name || sv.title || VISUALS[sv.type].label;
    if (!candidates.length) return { ok: false, message: `Chưa có ${typeNames(types)} cho "${name}".` };
    let best = null;
    for (const uv of candidates) {
      let res;
      try {
        res = computeVisual(base, user, uv);
      } catch (err) {
        best ??= { uv, why: `đang lỗi: ${err.message}` };
        continue;
      }
      if (res.kind === 'empty') {
        best ??= { uv, why: 'chưa đủ field' };
        continue;
      }
      const cmp = sameGrid(gridOf(res), want, e.ordered);
      if (cmp.ok) {
        const miss = featureMiss(uv, e, res);
        if (!miss) {
          best = { uv, ok: true };
          break;
        }
        best = { uv, why: miss, close: true };
      } else if (!best?.close) best = { uv, why: cmp.why };
    }
    if (!best.ok) return { ok: false, message: `${VISUALS[best.uv.type].label}${best.uv.title ? ` "${best.uv.title}"` : ''}: ${best.why}. (Cần cho "${name}".)` };
    used.add(best.uv.id);
  }
  if (expect.theme && user.theme !== expect.theme) return { ok: false, message: `Báo cáo cần dùng theme "${THEMES[expect.theme].label}".` };
  if (expect.measures) {
    for (const name of expect.measures) if (!user.measures.some((m) => lc(m.name) === lc(name))) return { ok: false, message: `Chưa có measure "${name}".` };
  }
  return { ok: true, message: items.length === 1 ? 'Visual đúng yêu cầu.' : `Cả ${items.length} visual đều đúng yêu cầu.` };
}

function featureMiss(uv, e, res) {
  for (const a of e.analytics || []) {
    const t = typeof a === 'string' ? a : a.type;
    const line = (uv.analytics || []).find((l) => l.type === t && (typeof a === 'string' || a.value === undefined || Number(l.value) === Number(a.value)));
    if (!line) return `số liệu đúng, còn thiếu ${ANALYTICS[t].label}${typeof a === 'object' && a.value !== undefined ? ` (${a.value})` : ''} trong Analytics pane`;
  }
  if (e.cf) {
    const ok = (uv.cf || []).some((c) => c.mode === e.cf.mode && (e.cf.col === undefined || (res.kind === 'table' && lc(res.columns[c.col]?.label || '') === lc(e.cf.col))) && (e.cf.op === undefined || (c.op === e.cf.op && Number(c.value) === Number(e.cf.value))));
    if (!ok) return `số liệu đúng, còn thiếu định dạng có điều kiện (${CF_MODES[e.cf.mode]}${e.cf.col ? ` trên cột ${e.cf.col}` : ''})`;
  }
  if (e.axis) {
    const got = (uv.fields.axis || []).map((it) => lc(it.ref || ''));
    if (got.length !== e.axis.length || e.axis.some((r, i) => lc(r) !== got[i])) return `số liệu đúng, trục cần đúng thứ tự ${e.axis.map((r) => parseRef(r).column).join(' > ')}`;
  }
  if (e.tooltips) {
    const got = (uv.fields.tooltips || []).map((it) => lc(itemLabel(it)));
    const missing = e.tooltips.filter((t) => !got.includes(lc(t)));
    if (missing.length) return `số liệu đúng, ô Tooltips còn thiếu ${missing.join(', ')}`;
  }
  if (e.altText && !(uv.altText || '').trim()) return 'số liệu đúng, còn thiếu alt text';
  if (e.title && !(uv.title || '').trim()) return 'số liệu đúng, còn thiếu tiêu đề';
  if (e.labels && !uv.labels) return 'số liệu đúng, còn thiếu nhãn dữ liệu (Data labels)';
  return null;
}

export const CF_MODES = { dataBars: 'Data bars', background: 'Background color', rule: 'Màu theo quy tắc', gradient: 'Màu chuyển theo giá trị' };
export const cfModesFor = (type) => (type === 'table' ? ['dataBars', 'background', 'rule'] : ['column', 'stacked', 'bar'].includes(type) ? ['gradient', 'rule'] : []);
