import { useMemo, useState } from 'react';
import { ChevronDown, Calendar, Expand } from 'lucide-react';
import { MTable, MRecord, MErrorValue, MFunction, MDate, displayValue, TYPE_LABEL } from '../../lib/pq/values';

const MAX_ROWS = 200;

export function TypeIcon({ type }) {
  const map = { text: 'ABC', number: '1.2', int64: '123', currency: '$', percentage: '%', logical: 'T/F', any: 'ABC\u200B123', table: '⊞', record: '{ }', list: '[ ]' };
  if (type === 'date') return <Calendar size={13} aria-hidden="true" />;
  const label = map[type] || 'ABC123';
  return <span className={`pq-type-text ${type === 'any' ? 'pq-type-any' : ''}`} aria-hidden="true">{label === 'ABC\u200B123' ? <>ABC<br />123</> : label}</span>;
}

function cellClass(v) {
  if (v === null || v === undefined) return 'pq-null';
  if (v instanceof MErrorValue) return 'pq-err';
  if (v instanceof MTable || v instanceof MRecord || Array.isArray(v) || v instanceof MFunction) return 'pq-link';
  if (typeof v === 'number' || v instanceof MDate) return 'pq-num';
  return '';
}

// Percentage columns show 0.1 as 10%, like the Power Query grid.
function cellText(v, type) {
  if (v === '') return '';
  if (type === 'percentage' && typeof v === 'number') return `${+(v * 100).toFixed(6)}%`;
  return displayValue(v);
}

function quality(table) {
  return table.columns.map((_, i) => {
    let err = 0;
    let empty = 0;
    for (const r of table.rows) {
      const v = r[i];
      if (v instanceof MErrorValue) err++;
      else if (v === null || v === '') empty++;
    }
    const n = table.rows.length || 1;
    return { valid: (n - err - empty) / n, err: err / n, empty: empty / n, errCount: err, emptyCount: empty };
  });
}

const pct = (x) => `${Math.round(x * 100)}%`;

export default function DataGrid({ table, selected, onSelect, onHeaderMenu, onFilterMenu, onTypeMenu, onRename, onExpand, onCell, onDrill, activeCell }) {
  const q = useMemo(() => quality(table), [table]);
  const [renaming, setRenaming] = useState(null);
  const rows = table.rows.slice(0, MAX_ROWS);

  const clickHeader = (e, name) => {
    if (e.ctrlKey || e.metaKey) {
      onSelect(selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name]);
    } else if (e.shiftKey && selected.length) {
      const names = table.names;
      const a = names.indexOf(selected[selected.length - 1]);
      const b = names.indexOf(name);
      const [lo, hi] = a < b ? [a, b] : [b, a];
      onSelect(names.slice(lo, hi + 1));
    } else onSelect([name]);
  };

  return (
    <div className="pq-grid-wrap">
      <table className="pq-grid">
        <thead>
          <tr>
            <th className="pq-rownum-h" aria-label="Số dòng" />
            {table.columns.map((c, i) => {
              const sel = selected.includes(c.name);
              return (
                <th
                  key={c.name + i}
                  className={`pq-th ${sel ? 'pq-th-sel' : ''}`}
                  onClick={(e) => clickHeader(e, c.name)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!sel) onSelect([c.name]);
                    onHeaderMenu(c.name, e.clientX, e.clientY, sel ? selected : [c.name]);
                  }}
                  onDoubleClick={() => setRenaming(c.name)}
                  title={`${c.name} · ${TYPE_LABEL[c.type] || c.type}`}
                >
                  <div className="pq-th-inner">
                    <button
                      type="button"
                      className="pq-type-btn"
                      aria-label={`Kiểu dữ liệu của ${c.name}: ${TYPE_LABEL[c.type] || c.type}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!sel) onSelect([c.name]);
                        onTypeMenu(c.name, e.currentTarget.getBoundingClientRect(), sel ? selected : [c.name]);
                      }}
                    >
                      <TypeIcon type={c.type} />
                    </button>
                    {renaming === c.name ? (
                      <input
                        autoFocus
                        defaultValue={c.name}
                        className="pq-rename-input"
                        onClick={(e) => e.stopPropagation()}
                        onBlur={(e) => {
                          setRenaming(null);
                          if (e.target.value.trim() && e.target.value !== c.name) onRename(c.name, e.target.value.trim());
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                          if (e.key === 'Escape') {
                            e.currentTarget.value = c.name;
                            setRenaming(null);
                          }
                        }}
                      />
                    ) : (
                      <span className="pq-th-name">{c.name}</span>
                    )}
                    {c.type === 'table' ? (
                      <button
                        type="button"
                        className="pq-th-btn"
                        aria-label={`Bung cột ${c.name}`}
                        title="Expand"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExpand(c.name);
                        }}
                      >
                        <Expand size={13} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="pq-th-btn"
                        aria-label={`Lọc và sắp xếp cột ${c.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect([c.name]);
                          onFilterMenu(c.name, e.currentTarget.getBoundingClientRect());
                        }}
                      >
                        <ChevronDown size={14} />
                      </button>
                    )}
                  </div>
                  <div
                    className="pq-quality"
                    title={`Valid ${pct(q[i].valid)} · Error ${pct(q[i].err)} (${q[i].errCount}) · Empty ${pct(q[i].empty)} (${q[i].emptyCount})`}
                  >
                    <span style={{ width: pct(q[i].valid), background: 'var(--ok)' }} />
                    <span style={{ width: pct(q[i].err), background: 'var(--bad)' }} />
                    <span style={{ width: pct(q[i].empty), background: 'var(--text-secondary)', opacity: 0.45 }} />
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              <td className="pq-rownum">{ri + 1}</td>
              {r.map((v, ci) => {
                const name = table.columns[ci].name;
                const active = activeCell && activeCell.row === ri && activeCell.col === name;
                const cls = cellClass(v);
                return (
                  <td
                    key={ci}
                    className={`pq-td ${cls} ${selected.includes(name) ? 'pq-td-sel' : ''} ${active ? 'pq-td-active' : ''}`}
                    onClick={() => onCell(ri, name, v)}
                  >
                    {cls === 'pq-link' && (v instanceof MTable || v instanceof MRecord || Array.isArray(v)) ? (
                      <button
                        type="button"
                        className="pq-link-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDrill(ri, name, v);
                        }}
                        title="Bấm để mở (drill down)"
                      >
                        {cellText(v)}
                      </button>
                    ) : (
                      cellText(v, table.columns[ci].type)
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {table.columns.length === 0 && <p className="p-4 text-sm text-text-secondary">Bảng không có cột nào.</p>}
      {table.rows.length > MAX_ROWS && <p className="px-3 py-2 text-xs text-text-secondary">Đang hiện {MAX_ROWS} dòng đầu trên tổng {table.rows.length} dòng.</p>}
    </div>
  );
}

// Small read-only grid for previews (nested tables, expected results, lesson widgets).
export function MiniTable({ table, max = 50, caption }) {
  if (!(table instanceof MTable)) return null;
  return (
    <div className="pq-mini-wrap">
      {caption && <p className="text-xs text-text-secondary mb-1.5">{caption}</p>}
      <div className="pq-grid-wrap pq-grid-mini">
        <table className="pq-grid">
          <thead>
            <tr>
              <th className="pq-rownum-h" />
              {table.columns.map((c, i) => (
                <th key={i} className="pq-th" title={TYPE_LABEL[c.type] || c.type}>
                  <div className="pq-th-inner">
                    <span className="pq-type-btn pq-type-static"><TypeIcon type={c.type} /></span>
                    <span className="pq-th-name">{c.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.slice(0, max).map((r, ri) => (
              <tr key={ri}>
                <td className="pq-rownum">{ri + 1}</td>
                {r.map((v, ci) => (
                  <td key={ci} className={`pq-td ${cellClass(v)}`}>{cellText(v, table.columns[ci].type)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-secondary mt-1">
        {table.columns.length} cột, {table.rows.length} dòng{table.rows.length > max ? ` (hiện ${max} dòng đầu)` : ''}
      </p>
    </div>
  );
}

// Any M value, shown the way the Power Query preview shows it.
export function ValueView({ value, max = 50 }) {
  if (value instanceof MTable) return <MiniTable table={value} max={max} />;
  if (value instanceof MRecord) {
    return (
      <div className="pq-grid-wrap pq-grid-mini">
        <table className="pq-grid">
          <tbody>
            {value.names.map((n, i) => (
              <tr key={n}>
                <td className="pq-td font-semibold">{n}</td>
                <td className={`pq-td ${cellClass(value.values[i])}`}>{cellText(value.values[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (Array.isArray(value)) {
    return (
      <div className="pq-grid-wrap pq-grid-mini">
        <table className="pq-grid">
          <thead>
            <tr>
              <th className="pq-rownum-h" />
              <th className="pq-th"><div className="pq-th-inner"><span className="pq-th-name">List</span></div></th>
            </tr>
          </thead>
          <tbody>
            {value.slice(0, max).map((v, i) => (
              <tr key={i}>
                <td className="pq-rownum">{i + 1}</td>
                <td className={`pq-td ${cellClass(v)}`}>{cellText(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (value instanceof MErrorValue) return <ErrorBox text={value.toString()} />;
  return <p className={`font-mono text-lg ${cellClass(value)}`}>{cellText(value)}</p>;
}

export function ErrorBox({ text, title = 'Lỗi' }) {
  return (
    <div className="pq-error" role="alert">
      <p className="font-semibold">{title}</p>
      <pre className="whitespace-pre-wrap font-mono text-xs mt-1">{text}</pre>
    </div>
  );
}
