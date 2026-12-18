import { useState } from 'react';

// Result views for the DAX simulator: a plain table (queries, calculated columns) and a
// matrix visual (measures) with optional subtotal rows and a Total row.

const PAGE = 100;

function fmtDax(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') {
    // years and small counts read better without a thousands separator (2025, not 2.025)
    if (Number.isInteger(v)) return Math.abs(v) < 10000 ? String(v) : v.toLocaleString('vi-VN');
    const digits = Math.abs(v) < 10 ? 4 : 2;
    return v.toLocaleString('vi-VN', { maximumFractionDigits: digits });
  }
  return String(v);
}

function Cell({ v }) {
  const s = fmtDax(v);
  if (s === null) return <span className="sql-null">(trống)</span>;
  return s;
}

const isNum = (rows, i) => rows.length > 0 && rows.every((r) => r[i] === null || typeof r[i] === 'number');

function Meta({ caption, count, cols, ms, unit = 'dòng' }) {
  return (
    <p className="text-xs text-text-secondary mb-2 flex flex-wrap gap-x-3">
      {caption && <span className="font-semibold text-text-primary">{caption}</span>}
      <span>
        {count.toLocaleString('vi-VN')} {unit} · {cols} cột
      </span>
      {typeof ms === 'number' && <span>{ms < 1 ? '<1' : Math.round(ms)} ms</span>}
    </p>
  );
}

// result: { columns, rows, ms }
export function DaxTable({ result, highlightRow = -1, caption }) {
  const [limit, setLimit] = useState(PAGE);
  const { columns, rows, ms } = result;
  if (!columns?.length) return <p className="text-sm text-text-secondary">Truy vấn không trả về cột nào.</p>;
  const numeric = columns.map((_, i) => isNum(rows, i));
  return (
    <div>
      <Meta caption={caption} count={rows.length} cols={columns.length} ms={ms} />
      <div className="sql-result">
        <table>
          <thead>
            <tr>
              <th className="sql-rownum">#</th>
              {columns.map((c, i) => <th key={i} className={numeric[i] ? 'text-right' : ''}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r, i) => (
              <tr key={i} className={i === highlightRow ? 'sql-row-bad' : ''}>
                <td className="sql-rownum">{i + 1}</td>
                {r.map((v, j) => (
                  <td key={j} className={numeric[j] ? 'text-right tabular-nums' : ''}><Cell v={v} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE * 4)} className="mt-2 text-sm font-semibold text-accent hover:underline">
          Hiện thêm ({rows.length - limit} dòng nữa)
        </button>
      )}
    </div>
  );
}

const sameKeys = (a, b) => a && b && a.level === b.level && JSON.stringify(a.keys) === JSON.stringify(b.keys);

// matrix: { cols, measures, rows: [{ level, keys, values, total? }] }
export function DaxMatrix({ matrix, highlight, caption, ms, graded = true }) {
  const { cols, measures, rows } = matrix;
  const hierarchical = rows.some((r) => !r.total && r.level < cols.length);
  const keyHeaders = hierarchical ? [cols.join(' > ')] : cols;
  const last = measures.length - 1;
  return (
    <div>
      <Meta caption={caption} count={rows.length} cols={keyHeaders.length + measures.length} ms={ms} unit="dòng ma trận" />
      <div className="sql-result">
        <table>
          <thead>
            <tr>
              {keyHeaders.map((c, i) => <th key={`k${i}`}>{c}</th>)}
              {measures.map((m, i) => (
                <th key={`m${i}`} className={`text-right ${graded && i === last && measures.length > 1 ? 'text-accent' : ''}`}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const bad = highlight && sameKeys(highlight, r);
              const strong = r.total || (hierarchical && r.level < cols.length);
              return (
                <tr key={i} className={bad ? 'sql-row-bad' : ''} style={strong ? { fontWeight: 700 } : undefined}>
                  {r.total ? (
                    <td colSpan={keyHeaders.length}>Tổng</td>
                  ) : hierarchical ? (
                    <td style={{ paddingLeft: `${12 + (r.level - 1) * 20}px` }}>{fmtDax(r.keys[r.keys.length - 1]) ?? '(trống)'}</td>
                  ) : (
                    r.keys.map((k, j) => <td key={j}><Cell v={k} /></td>)
                  )}
                  {r.values.map((v, j) => (
                    <td key={j} className="text-right tabular-nums"><Cell v={v} /></td>
                  ))}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={keyHeaders.length + measures.length} className="text-text-secondary">Mọi ô đều trống nên visual không hiện dòng nào.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Renders whatever the worker returned: { kind:'measure', matrix } | { columns, rows } | { results: [...] }
export default function DaxOutput({ output, highlight, caption }) {
  if (!output) return null;
  if (output.matrix) return <DaxMatrix matrix={output.matrix} highlight={highlight?.at} caption={caption} ms={output.ms} />;
  if (output.results) {
    return (
      <div className="space-y-4">
        {output.results.map((r, i) => <DaxTable key={i} result={{ ...r, ms: i === output.results.length - 1 ? output.ms : undefined }} caption={output.results.length > 1 ? `EVALUATE ${i + 1}` : caption} />)}
      </div>
    );
  }
  return <DaxTable result={output} caption={caption} highlightRow={highlight && !highlight.at && highlight.row !== undefined ? highlight.row : -1} />;
}

export function VisualSpec({ visual }) {
  if (!visual) return null;
  const parts = [];
  if (visual.rows?.length) parts.push(['Dòng', visual.rows.join(', ')]);
  if (visual.filters?.length) parts.push(['Bộ lọc', visual.filters.join(' và ')]);
  if (visual.extras?.length) parts.push(['Measure đối chiếu', visual.extras.join(', ')]);
  parts.push(['Tổng phụ', visual.subtotals ? 'có' : 'không']);
  if (visual.total === false) parts.push(['Dòng Tổng', 'ẩn']);
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
      {parts.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-text-secondary">{k}</dt>
          <dd className="font-mono text-text-primary break-words">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
