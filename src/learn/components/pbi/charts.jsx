// SVG / HTML renderers for the report builder visuals. Each takes the result of computeVisual().
import { analyticsValue, linearFit, ANALYTICS, fmtNumber } from '../../lib/pbi/report';

const compactFmt = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });
const compact = (x) => (typeof x === 'number' ? compactFmt.format(x) : x === null || x === undefined ? '' : String(x));
const textW = (s, px = 11) => String(s).length * px * 0.56;
// long numeric category labels (bins) are shown in compact form: 200000 -> 200 N
const catText = (s) => (/^-?\d+(\.\d+)?$/.test(String(s)) && Math.abs(Number(s)) >= 10000 ? compactFmt.format(Number(s)) : String(s));
const clip = (s, max) => (String(s).length > max ? `${String(s).slice(0, Math.max(1, max - 1))}…` : String(s));
const ANALYTICS_COLORS = { constant: '#6b7280', min: '#0f766e', max: '#b45309', average: '#7c3aed', median: '#db2777', percentile: '#2563eb', trend: '#111827' };

function niceTicks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) {
    if (min === 0) max = 1;
    else if (min > 0) min = 0;
    else max = 0;
  }
  const step0 = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out = [];
  for (let t = lo; t <= hi + step / 2; t += step) out.push(Math.round(t / step) * step);
  return out;
}

const sameKeys = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// is the point (category keys, optional legend value) part of the visual's own selection?
function selState(sel, res, cat, legendValue) {
  if (!sel) return 'none';
  const keys = [...cat.keys, ...(res.legendRef && sel.refs.length > cat.keys.length ? [legendValue] : [])];
  return sameKeys(sel.values, keys) ? 'on' : 'off';
}

function Legend({ items, colors, x = 0, y = 12, maxW }) {
  const widths = items.map((name) => Math.min(textW(name, 10.5), 110) + 22);
  const starts = widths.map((_, i) => x + widths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <g fontSize="10.5" fill="currentColor">
      {items.map((name, i) =>
        starts[i] + widths[i] > maxW ? null : (
          <g key={name} transform={`translate(${starts[i]},${y})`}>
            <circle cx="5" cy="-3.5" r="4.5" fill={colors[i % colors.length]} />
            <text x="13">{clip(name, 18)}</text>
          </g>
        ),
      )}
    </g>
  );
}

function AnalyticsLines({ lines, values, scale, from, to, horizontal }) {
  return (lines || []).map((l, i) => {
    if (l.type === 'trend') return null; // drawn by the chart itself
    const val = analyticsValue(l, values);
    if (val === null) return null;
    const p = scale(val);
    const label = `${l.type === 'percentile' ? `P${l.value}` : ANALYTICS[l.type].label.replace(' line', '')}: ${compact(val)}`;
    const color = ANALYTICS_COLORS[l.type];
    return horizontal ? (
      <g key={i} className="rl-analytics">
        <line x1={p} x2={p} y1={from} y2={to} stroke={color} strokeWidth="1.5" strokeDasharray="5 3" />
        <text x={p + 3} y={from + 10} fontSize="10" fill={color}>{label}</text>
        <title>{`${label} (${fmtNumber(val)})`}</title>
      </g>
    ) : (
      <g key={i} className="rl-analytics">
        <line x1={from} x2={to} y1={p} y2={p} stroke={color} strokeWidth="1.5" strokeDasharray="5 3" />
        <text x={to - 3} y={p - 3} fontSize="10" textAnchor="end" fill={color}>{label}</text>
        <title>{`${label} (${fmtNumber(val)})`}</title>
      </g>
    );
  });
}

// color of one bar under the visual's conditional formatting (first rule that applies)
function cfColor(v, value, min, max, fallback) {
  for (const c of v.cf || []) {
    if (c.mode === 'gradient' && typeof value === 'number' && max > min) {
      const t = (value - min) / (max - min);
      return `color-mix(in srgb, ${fallback} ${Math.round(25 + t * 75)}%, #e5e7eb)`;
    }
    if (c.mode === 'rule' && typeof value === 'number' && (c.op === '<' ? value < Number(c.value) : value > Number(c.value))) return c.color || '#dc2626';
  }
  return fallback;
}

export function CategoryChart({ v, res, w, h, colors, sel, onPick }) {
  const horizontal = v.type === 'bar';
  const stacked = v.type === 'stacked';
  const line = v.type === 'line';
  const { categories: cats, series } = res;
  if (!cats.length) return <Empty w={w} h={h} text="Không có dữ liệu với bộ lọc hiện tại." />;
  const showLegend = series.length > 1;
  const top = showLegend ? 20 : 6;
  const first = series[0].values;
  let lo = 0;
  let hi = 0;
  cats.forEach((_, i) => {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      series.forEach((s) => ((s.values[i] ?? 0) >= 0 ? (pos += s.values[i] ?? 0) : (neg += s.values[i])));
      hi = Math.max(hi, pos);
      lo = Math.min(lo, neg);
    } else series.forEach((s) => {
      if (typeof s.values[i] === 'number') {
        hi = Math.max(hi, s.values[i]);
        lo = Math.min(lo, s.values[i]);
      }
    });
  });
  if (line) {
    const all = series.flatMap((s) => s.values).filter((x) => typeof x === 'number');
    lo = Math.min(0, ...all);
  }
  for (const l of v.analytics || []) {
    const a = l.type === 'trend' ? null : analyticsValue(l, first);
    if (a !== null) {
      hi = Math.max(hi, a);
      lo = Math.min(lo, a);
    }
  }
  const ticks = niceTicks(lo, hi, horizontal ? 4 : 5);
  const t0 = ticks[0];
  const t1 = ticks[ticks.length - 1];
  const labelMax = horizontal ? Math.min(Math.max(...cats.map((c) => textW(c.label))), w * 0.35) : Math.max(...ticks.map((t) => textW(compact(t))));
  const left = labelMax + 10;
  const bottom = horizontal ? 18 : 22;
  const right = 8;
  const plotW = w - left - right;
  const plotH = h - top - bottom;
  const n = cats.length;
  const band = (horizontal ? plotH : plotW) / n;
  const valueScale = horizontal ? (x) => left + ((x - t0) / (t1 - t0)) * plotW : (x) => top + plotH - ((x - t0) / (t1 - t0)) * plotH;
  const zero = valueScale(Math.max(t0, Math.min(0, t1)));
  const nonNull = first.filter((x) => typeof x === 'number');
  const vmin = Math.min(...nonNull);
  const vmax = Math.max(...nonNull);
  const maxChars = Math.max(2, Math.floor((horizontal ? labelMax : band) / 6.2));
  const pick = (i, s) => {
    const refs = [...res.refs];
    const values = [...cats[i].keys];
    if (res.legendRef && s !== undefined) {
      refs.push(res.legendRef);
      values.push(cats[i].legendKey?.[series[s].name] ?? series[s].name);
    }
    onPick?.(refs, values, i);
  };
  const tip = (i, s) =>
    [
      `${res.axisLabel}: ${cats[i].label}`,
      res.legendRef ? `${res.legendLabel}: ${series[s].name}` : null,
      `${res.legendRef ? res.valueLabel : series[s].name}: ${fmtNumber(series[s].values[i])}`,
      ...Object.entries(cats[i].tips || {}).map(([k, x]) => `${k}: ${fmtNumber(x)}`),
    ]
      .filter(Boolean)
      .join('\n');

  const bars = [];
  const labels = [];
  if (!line) {
    cats.forEach((c, i) => {
      let accPos = 0;
      let accNeg = 0;
      series.forEach((s, si) => {
        const val = s.values[i];
        if (typeof val !== 'number') return;
        const inner = band * 0.72;
        const sub = stacked ? inner : inner / series.length;
        const off = band * 0.14 + (stacked ? 0 : sub * si);
        let a;
        let b;
        if (stacked) {
          const startV = val >= 0 ? accPos : accNeg;
          if (val >= 0) accPos += val;
          else accNeg += val;
          a = valueScale(startV);
          b = valueScale(startV + val);
        } else {
          a = zero;
          b = valueScale(val);
        }
        const state = selState(sel, res, c, c.legendKey?.[s.name] ?? s.name);
        const fill = series.length === 1 ? cfColor(v, val, vmin, vmax, colors[0]) : colors[si % colors.length];
        const geo = horizontal ? { x: Math.min(a, b), y: top + i * band + off, width: Math.max(1, Math.abs(b - a)), height: Math.max(1, sub - 1) } : { x: left + i * band + off, y: Math.min(a, b), width: Math.max(1, sub - 1), height: Math.max(1, Math.abs(b - a)) };
        bars.push(
          <rect key={`${i}-${si}`} {...geo} fill={fill} opacity={state === 'off' ? 0.3 : 1} className="rl-mark" onClick={(e) => (e.stopPropagation(), pick(i, res.legendRef ? si : undefined))}>
            <title>{tip(i, si)}</title>
          </rect>,
        );
        if (v.labels && !stacked) {
          labels.push(
            horizontal ? (
              <text key={`l${i}-${si}`} x={geo.x + geo.width + 3} y={geo.y + geo.height / 2 + 3.5} fontSize="10" fill="currentColor">{compact(val)}</text>
            ) : (
              <text key={`l${i}-${si}`} x={geo.x + geo.width / 2} y={geo.y - 3} fontSize="10" textAnchor="middle" fill="currentColor">{compact(val)}</text>
            ),
          );
        }
      });
    });
  }
  const lines = [];
  if (line) {
    series.forEach((s, si) => {
      const pts = s.values.map((val, i) => (typeof val === 'number' ? [left + i * band + band / 2, valueScale(val), i] : null)).filter(Boolean);
      const color = colors[si % colors.length];
      lines.push(<polyline key={`p${si}`} points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="none" stroke={color} strokeWidth="2" />);
      pts.forEach((p) => {
        const state = selState(sel, res, cats[p[2]], cats[p[2]].legendKey?.[s.name] ?? s.name);
        lines.push(
          <circle key={`c${si}-${p[2]}`} cx={p[0]} cy={p[1]} r={state === 'on' ? 5 : 3.2} fill={color} opacity={state === 'off' ? 0.35 : 1} className="rl-mark" onClick={(e) => (e.stopPropagation(), pick(p[2], res.legendRef ? si : undefined))}>
            <title>{tip(p[2], si)}</title>
          </circle>,
        );
        if (v.labels) lines.push(<text key={`t${si}-${p[2]}`} x={p[0]} y={p[1] - 6} fontSize="10" textAnchor="middle" fill="currentColor">{compact(s.values[p[2]])}</text>);
      });
    });
  }
  const trendPts = first.map((val, i) => (typeof val === 'number' ? [i, val] : null)).filter(Boolean);
  return (
    <svg width={w} height={h} className="rl-svg" onClick={() => onPick?.(null)}>
      {showLegend && <Legend items={series.map((s) => s.name)} colors={colors} maxW={w} />}
      <g className="rl-grid">
        {ticks.map((t) =>
          horizontal ? (
            <g key={t}>
              <line x1={valueScale(t)} x2={valueScale(t)} y1={top} y2={top + plotH} />
              <text x={valueScale(t)} y={h - 5} textAnchor="middle">{compact(t)}</text>
            </g>
          ) : (
            <g key={t}>
              <line x1={left} x2={left + plotW} y1={valueScale(t)} y2={valueScale(t)} />
              <text x={left - 5} y={valueScale(t) + 3.5} textAnchor="end">{compact(t)}</text>
            </g>
          ),
        )}
      </g>
      <g className="rl-cats">
        {cats.map((c, i) =>
          horizontal ? (
            <text key={i} x={left - 5} y={top + i * band + band / 2 + 3.5} textAnchor="end">{clip(catText(c.label), maxChars)}<title>{c.label}</title></text>
          ) : n * 7 > plotW ? null : (
            <text key={i} x={left + i * band + band / 2} y={top + plotH + 14} textAnchor="middle">{clip(catText(c.label), maxChars)}<title>{c.label}</title></text>
          ),
        )}
      </g>
      {bars}
      {lines}
      {labels}
      <AnalyticsLines
        lines={v.analytics}
        values={first}
        scale={valueScale}
        horizontal={horizontal}
        from={horizontal ? top : left}
        to={horizontal ? top + plotH : left + plotW}
      />
      {line &&
        (v.analytics || []).some((l) => l.type === 'trend') &&
        (() => {
          const fit = linearFit(trendPts);
          if (!fit) return null;
          const x = (i) => left + i * band + band / 2;
          const i0 = trendPts[0][0];
          const i1 = trendPts[trendPts.length - 1][0];
          return (
            <line x1={x(i0)} y1={valueScale(fit.a + fit.b * i0)} x2={x(i1)} y2={valueScale(fit.a + fit.b * i1)} stroke={ANALYTICS_COLORS.trend} strokeWidth="1.5" strokeDasharray="6 4">
              <title>Trend line</title>
            </line>
          );
        })()}
    </svg>
  );
}

export function PieChart({ v, res, w, h, colors, sel, onPick }) {
  const vals = res.series[0].values.map((x) => (typeof x === 'number' && x > 0 ? x : 0));
  const total = vals.reduce((a, b) => a + b, 0);
  if (!total) return <Empty w={w} h={h} text="Không có dữ liệu với bộ lọc hiện tại." />;
  const side = w > h * 1.25;
  const legendW = side ? Math.min(150, w * 0.4) : 0;
  const legendH = side ? 0 : 18;
  const r = Math.max(10, Math.min((w - legendW) / 2, (h - legendH) / 2) - 8);
  const cx = (w - legendW) / 2;
  const cy = legendH + (h - legendH) / 2;
  const ri = r * 0.55;
  const cum = vals.map((_, i) => vals.slice(0, i).reduce((s, x) => s + x, 0) / total);
  const arcs = res.categories.map((c, i) => {
    const frac = vals[i] / total;
    const a0 = -Math.PI / 2 + cum[i] * Math.PI * 2;
    const a1 = a0 + frac * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (ang, rad) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
    const d = frac >= 0.9999 ? `M ${p(0, r)} A ${r} ${r} 0 1 1 ${p(Math.PI, r)} A ${r} ${r} 0 1 1 ${p(0, r)} M ${p(0, ri)} A ${ri} ${ri} 0 1 0 ${p(Math.PI, ri)} A ${ri} ${ri} 0 1 0 ${p(0, ri)} Z` : `M ${p(a0, r)} A ${r} ${r} 0 ${large} 1 ${p(a1, r)} L ${p(a1, ri)} A ${ri} ${ri} 0 ${large} 0 ${p(a0, ri)} Z`;
    const mid = (a0 + a1) / 2;
    const state = selState(sel, res, c);
    return (
      <g key={i}>
        <path d={d} fill={colors[i % colors.length]} opacity={state === 'off' ? 0.3 : 1} fillRule="evenodd" className="rl-mark" stroke="var(--card)" strokeWidth="1" onClick={(e) => (e.stopPropagation(), onPick?.(res.refs, c.keys, i))}>
          <title>{`${c.label}: ${fmtNumber(res.series[0].values[i])} (${fmtNumber(frac * 100, 1)}%)`}</title>
        </path>
        {frac > 0.06 && (
          <text x={cx + ((r + ri) / 2) * Math.cos(mid)} y={cy + ((r + ri) / 2) * Math.sin(mid) + 3.5} textAnchor="middle" fontSize="10" fill="#fff" pointerEvents="none">
            {v.labels ? compact(res.series[0].values[i]) : `${Math.round(frac * 100)}%`}
          </text>
        )}
      </g>
    );
  });
  return (
    <svg width={w} height={h} className="rl-svg" onClick={() => onPick?.(null)}>
      {arcs}
      {side ? (
        <g fontSize="10.5" fill="currentColor">
          {res.categories.slice(0, Math.floor(h / 16)).map((c, i) => (
            <g key={i} transform={`translate(${w - legendW + 6},${14 + i * 16})`}>
              <circle cx="5" cy="-3.5" r="4.5" fill={colors[i % colors.length]} />
              <text x="13">{clip(c.label, Math.floor((legendW - 16) / 6))}</text>
            </g>
          ))}
        </g>
      ) : (
        <Legend items={res.categories.map((c) => c.label)} colors={colors} maxW={w} />
      )}
    </svg>
  );
}

export function ScatterChart({ v, res, w, h, colors, sel, onPick }) {
  const pts = res.points;
  if (!pts.length) return <Empty w={w} h={h} text="Không có dữ liệu với bộ lọc hiện tại." />;
  const legends = [...new Set(pts.map((p) => p.legend).filter((x) => x !== null))];
  const top = legends.length ? 20 : 8;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const yVals = [...ys, ...(v.analytics || []).filter((l) => l.type !== 'trend').map((l) => analyticsValue(l, ys)).filter((x) => x !== null)];
  const xt = niceTicks(Math.min(0, ...xs), Math.max(...xs), 4);
  const yt = niceTicks(Math.min(0, ...yVals), Math.max(...yVals), 4);
  const left = Math.max(...yt.map((t) => textW(compact(t)))) + 10;
  const bottom = 30;
  const plotW = w - left - 10;
  const plotH = h - top - bottom;
  const sx = (x) => left + ((x - xt[0]) / (xt[xt.length - 1] - xt[0])) * plotW;
  const sy = (y) => top + plotH - ((y - yt[0]) / (yt[yt.length - 1] - yt[0])) * plotH;
  const sizes = pts.map((p) => p.size).filter((x) => typeof x === 'number');
  const smax = Math.max(1, ...sizes);
  const radius = (p) => (typeof p.size === 'number' ? 3 + Math.sqrt(Math.max(0, p.size) / smax) * 11 : 4.5);
  return (
    <svg width={w} height={h} className="rl-svg" onClick={() => onPick?.(null)}>
      {legends.length > 0 && <Legend items={legends} colors={colors} maxW={w} />}
      <g className="rl-grid">
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={left} x2={left + plotW} y1={sy(t)} y2={sy(t)} />
            <text x={left - 5} y={sy(t) + 3.5} textAnchor="end">{compact(t)}</text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={`x${t}`} x={sx(t)} y={top + plotH + 13} textAnchor="middle">{compact(t)}</text>
        ))}
      </g>
      <text x={left + plotW / 2} y={h - 3} textAnchor="middle" fontSize="10.5" className="rl-axis-title">{res.xLabel}</text>
      {pts.map((p, i) => {
        const state = sel ? (sameKeys(sel.values, p.keys) ? 'on' : 'off') : 'none';
        const color = p.legend !== null ? colors[legends.indexOf(p.legend) % colors.length] : colors[0];
        return (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={radius(p)} fill={color} fillOpacity={state === 'off' ? 0.2 : 0.75} stroke={color} className="rl-mark" onClick={(e) => (e.stopPropagation(), res.refs.length && onPick?.(res.refs, p.keys, i))}>
            <title>{[p.label, p.legend !== null ? `${res.legendLabel}: ${p.legend}` : null, `${res.xLabel}: ${fmtNumber(p.x)}`, `${res.yLabel}: ${fmtNumber(p.y)}`, res.sizeLabel ? `${res.sizeLabel}: ${fmtNumber(p.size)}` : null].filter(Boolean).join('\n')}</title>
          </circle>
        );
      })}
      <AnalyticsLines lines={v.analytics} values={ys} scale={sy} from={left} to={left + plotW} />
      {(v.analytics || []).some((l) => l.type === 'trend') &&
        (() => {
          const fit = linearFit(pts.map((p) => [p.x, p.y]));
          if (!fit) return null;
          const x0 = Math.min(...xs);
          const x1 = Math.max(...xs);
          return <line x1={sx(x0)} y1={sy(fit.a + fit.b * x0)} x2={sx(x1)} y2={sy(fit.a + fit.b * x1)} stroke={ANALYTICS_COLORS.trend} strokeWidth="1.5" strokeDasharray="6 4"><title>Trend line</title></line>;
        })()}
    </svg>
  );
}

export function BoxChart({ res, w, h, colors, sel, onPick }) {
  const gs = res.groups;
  if (!gs.length) return <Empty w={w} h={h} text="Không có dữ liệu với bộ lọc hiện tại." />;
  const all = gs.flatMap((g) => [g.lo, g.hi, ...g.outliers]);
  const ticks = niceTicks(Math.min(0, ...all), Math.max(...all), 5);
  const left = Math.max(...ticks.map((t) => textW(compact(t)))) + 10;
  const top = 8;
  const plotW = w - left - 8;
  const plotH = h - top - 22;
  const band = plotW / gs.length;
  const sy = (y) => top + plotH - ((y - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * plotH;
  return (
    <svg width={w} height={h} className="rl-svg" onClick={() => onPick?.(null)}>
      <g className="rl-grid">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left} x2={left + plotW} y1={sy(t)} y2={sy(t)} />
            <text x={left - 5} y={sy(t) + 3.5} textAnchor="end">{compact(t)}</text>
          </g>
        ))}
      </g>
      {gs.map((g, i) => {
        const cx = left + i * band + band / 2;
        const bw = Math.min(46, band * 0.5);
        const color = colors[0];
        const state = sel ? (sel.values[0] === g.key ? 'on' : 'off') : 'none';
        return (
          <g key={i} opacity={state === 'off' ? 0.3 : 1} className="rl-mark" onClick={(e) => (e.stopPropagation(), res.refs.length && onPick?.(res.refs, [g.key], i))}>
            <title>{[g.label, `Số điểm: ${g.n}`, `Max (trong râu): ${fmtNumber(g.hi)}`, `Q3: ${fmtNumber(g.q3)}`, `Trung vị: ${fmtNumber(g.median)}`, `Trung bình: ${fmtNumber(g.mean)}`, `Q1: ${fmtNumber(g.q1)}`, `Min (trong râu): ${fmtNumber(g.lo)}`, `Ngoại lai: ${g.outliers.length}`].join('\n')}</title>
            <line x1={cx} x2={cx} y1={sy(g.hi)} y2={sy(g.q3)} stroke={color} />
            <line x1={cx} x2={cx} y1={sy(g.q1)} y2={sy(g.lo)} stroke={color} />
            <line x1={cx - bw / 4} x2={cx + bw / 4} y1={sy(g.hi)} y2={sy(g.hi)} stroke={color} />
            <line x1={cx - bw / 4} x2={cx + bw / 4} y1={sy(g.lo)} y2={sy(g.lo)} stroke={color} />
            <rect x={cx - bw / 2} y={sy(g.q3)} width={bw} height={Math.max(1, sy(g.q1) - sy(g.q3))} fill={color} fillOpacity="0.25" stroke={color} />
            <line x1={cx - bw / 2} x2={cx + bw / 2} y1={sy(g.median)} y2={sy(g.median)} stroke={color} strokeWidth="2.5" />
            <text x={cx} y={sy(g.mean) + 4} textAnchor="middle" fontSize="11" fill={color}>×</text>
            {g.outliers.map((o, k) => (
              <circle key={k} cx={cx} cy={sy(o)} r="2.6" fill="none" stroke={color} />
            ))}
            <text x={cx} y={top + plotH + 14} textAnchor="middle" className="rl-cat">{clip(g.label, Math.floor(band / 6.2))}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function CardVisual({ res }) {
  return (
    <div className="rl-card">
      <p className="rl-card-value" title={fmtNumber(res.value)}>{res.value === null ? '(Blank)' : compact(res.value)}</p>
      <p className="rl-card-label">{res.label}</p>
    </div>
  );
}

export function TableVisual({ v, res, colors, sel, onPick }) {
  const stats = res.columns.map((c, i) => {
    if (!c.value) return null;
    const nums = res.rows.map((r) => r.cells[i]).filter((x) => typeof x === 'number');
    return { min: Math.min(...nums), max: Math.max(...nums, 0) };
  });
  const style = (i, val) => {
    const out = {};
    for (const c of v.cf || []) {
      if (c.col !== i || typeof val !== 'number') continue;
      const s = stats[i];
      if (c.mode === 'background' && s.max > s.min) out.background = `color-mix(in srgb, ${colors[0]} ${Math.round(((val - s.min) / (s.max - s.min)) * 60)}%, transparent)`;
      if (c.mode === 'dataBars' && s.max > 0) out.backgroundImage = `linear-gradient(to right, color-mix(in srgb, ${colors[0]} 35%, transparent) ${Math.max(0, (val / s.max) * 100)}%, transparent 0)`;
      if (c.mode === 'rule' && (c.op === '<' ? val < Number(c.value) : val > Number(c.value))) {
        out.color = c.color || '#dc2626';
        out.fontWeight = 600;
      }
    }
    return out;
  };
  if (!res.rows.length) return <p className="rl-empty">Không có dữ liệu với bộ lọc hiện tại.</p>;
  return (
    <div className="rl-table-wrap" onClick={() => onPick?.(null)}>
      <table className="rl-table">
        <thead>
          <tr>{res.columns.map((c, i) => <th key={i} className={c.value ? 'num' : ''}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {res.rows.map((r, ri) => {
            const state = sel && res.groupRefs.length ? (sameKeys(sel.values, r.keys) ? 'on' : 'off') : 'none';
            return (
              <tr key={ri} className={state === 'off' ? 'dim' : state === 'on' ? 'on' : ''} onClick={(e) => (e.stopPropagation(), res.groupRefs.length && onPick?.(res.groupRefs, r.keys, ri))}>
                {r.cells.map((c, i) => (
                  <td key={i} className={res.columns[i].value ? 'num' : ''} style={style(i, c)}>
                    {res.columns[i].value ? fmtNumber(c) : c === null ? '' : typeof c === 'boolean' ? (c ? 'True' : 'False') : String(c)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        {res.total && (
          <tfoot>
            <tr>{res.total.map((c, i) => <td key={i} className={res.columns[i].value ? 'num' : ''}>{i === 0 && !res.columns[0].value ? 'Total' : res.columns[i].value ? fmtNumber(c) : ''}</td>)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

export function SlicerVisual({ res, selection = [], onSelect, readOnly }) {
  const set = new Set(selection.map((x) => JSON.stringify(x)));
  const toggle = (val) => {
    const k = JSON.stringify(val);
    const next = set.has(k) ? selection.filter((x) => JSON.stringify(x) !== k) : [...selection, val];
    onSelect(next);
  };
  return (
    <div className="rl-slicer">
      <p className="rl-slicer-title">{res.label}</p>
      <ul>
        {res.values.map((val) => {
          const k = JSON.stringify(val);
          return (
            <li key={k}>
              <label>
                <input type="checkbox" checked={set.has(k)} onChange={() => toggle(val)} disabled={readOnly && !onSelect} />
                <span>{val === null ? '(Blank)' : typeof val === 'boolean' ? (val ? 'True' : 'False') : String(val)}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {selection.length > 0 && (
        <button type="button" className="rl-slicer-clear" onClick={() => onSelect([])}>Bỏ chọn</button>
      )}
    </div>
  );
}

export function Empty({ w, h, text }) {
  return (
    <div className="rl-empty" style={{ width: w, height: h }}>
      {text}
    </div>
  );
}
