import { useState } from 'react';
import { CheckCircle2, CircleDot, Circle, Table2, Play, Loader2 } from 'lucide-react';
import ResultTable from '../../components/sql/ResultTable';
import { runQuery } from '../../lib/sql/client';
import { LEVEL_META } from './levels';


export function LevelBadge({ level, small = false }) {
  const m = LEVEL_META[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-card-border bg-card font-semibold whitespace-nowrap ${small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
      style={{ color: m.color }}
    >
      <span className="status-dot" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function PracticeStatusIcon({ status, size = 18 }) {
  if (status === 'solved') return <CheckCircle2 size={size} style={{ color: 'var(--ok)' }} aria-label="Đã giải" />;
  if (status === 'attempted') return <CircleDot size={size} style={{ color: 'var(--warn)' }} aria-label="Đã thử, chưa đúng" />;
  return <Circle size={size} className="text-text-secondary opacity-50" aria-label="Chưa làm" />;
}

export function SkillTag({ children, active = false, onClick }) {
  const cls = `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-mono border transition-colors ${
    active ? 'border-accent bg-[var(--tag-bg)] text-accent' : 'border-card-border text-text-secondary'
  }`;
  if (!onClick) return <span className={cls}>{children}</span>;
  return (
    <button type="button" onClick={onClick} className={`${cls} hover:border-accent hover:text-accent min-h-7`} aria-pressed={active}>
      {children}
    </button>
  );
}

// Column reference for one table, with an on-demand "first rows" preview.
export function TableCard({ table, dialect, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPreview = async () => {
    setLoading(true);
    setError('');
    try {
      setPreview(await runQuery(dialect, `SELECT * FROM ${table.table} LIMIT 5;`));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-xl border border-card-border bg-card">
      <summary className="cursor-pointer select-none list-none px-4 py-3 flex items-center gap-2.5">
        <Table2 size={16} className="text-accent shrink-0" />
        <span className="font-mono font-bold text-text-primary">{table.table}</span>
        <span className="text-xs text-text-secondary">{table.rows} dòng</span>
        <span className="ml-auto text-xs text-text-secondary">{open ? 'Thu gọn' : 'Xem cột'}</span>
      </summary>
      <div className="px-4 pb-4">
        <p className="text-sm text-text-secondary mb-3">{table.description}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {table.columns.map((c) => (
                <tr key={c.name} className="border-t border-card-border align-top">
                  <td className="py-1.5 pr-3 font-mono font-semibold text-text-primary whitespace-nowrap">{c.name}</td>
                  <td className="py-1.5 pr-3 font-mono text-xs text-accent whitespace-nowrap pt-2">{c[dialect]}</td>
                  <td className="py-1.5 text-text-secondary">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3">
          {!preview && (
            <button
              type="button"
              onClick={loadPreview}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline disabled:opacity-60 min-h-9"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} Xem 5 dòng đầu
            </button>
          )}
          {error && <p className="text-sm" style={{ color: 'var(--bad)' }}>{error}</p>}
          {preview && <ResultTable result={preview} />}
        </div>
      </div>
    </details>
  );
}
