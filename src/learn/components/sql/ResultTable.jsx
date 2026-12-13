import { useState } from 'react';

const PAGE = 100;

function Cell({ v }) {
  if (v === null || v === undefined) return <span className="sql-null">NULL</span>;
  if (typeof v === 'boolean') return String(v);
  if (v instanceof Uint8Array) return <span className="sql-null">BLOB</span>;
  return String(v);
}

// result: { columns, rows, truncated, ms }
export default function ResultTable({ result, highlightRow = -1, caption }) {
  const [limit, setLimit] = useState(PAGE);
  if (!result) return null;
  const { columns, rows, truncated, ms } = result;

  if (!columns.length) {
    return <p className="text-sm text-text-secondary">Câu lệnh chạy xong nhưng không trả về bảng kết quả.</p>;
  }

  const shown = rows.slice(0, limit);
  const numeric = columns.map((_, i) => rows.length > 0 && rows.every((r) => r[i] === null || typeof r[i] === 'number'));

  return (
    <div>
      <p className="text-xs text-text-secondary mb-2 flex flex-wrap gap-x-3">
        {caption && <span className="font-semibold text-text-primary">{caption}</span>}
        <span>
          {rows.length.toLocaleString('vi-VN')}
          {truncated ? '+' : ''} dòng · {columns.length} cột
        </span>
        {typeof ms === 'number' && <span>{ms < 1 ? '<1' : Math.round(ms)} ms</span>}
      </p>
      <div className="sql-result">
        <table>
          <thead>
            <tr>
              <th className="sql-rownum">#</th>
              {columns.map((c, i) => (
                <th key={i} className={numeric[i] ? 'text-right' : ''}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i} className={i === highlightRow ? 'sql-row-bad' : ''}>
                <td className="sql-rownum">{i + 1}</td>
                {r.map((v, j) => (
                  <td key={j} className={numeric[j] ? 'text-right tabular-nums' : ''}>
                    <Cell v={v} />
                  </td>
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
      {truncated && <p className="mt-2 text-xs text-text-secondary">Chỉ lấy tối đa 5.000 dòng đầu.</p>}
    </div>
  );
}
