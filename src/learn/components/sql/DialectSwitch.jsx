import { Loader2 } from 'lucide-react';
import { DIALECTS, useEngineStatus } from '../../lib/sql/client';

function Dot({ dialect, active }) {
  const s = useEngineStatus(dialect);
  if (s.state === 'loading') return <Loader2 size={13} className="animate-spin" aria-label="Đang tải" />;
  const color = s.state === 'ready' ? 'var(--ok)' : s.state === 'error' ? 'var(--bad)' : active ? 'currentColor' : 'var(--text-secondary)';
  return <span className="status-dot" style={{ background: color, opacity: s.state === 'idle' ? 0.45 : 1 }} />;
}

export default function DialectSwitch({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Hệ quản trị CSDL" className="inline-flex rounded-xl border border-card-border bg-[var(--surface-low)] p-1">
      {DIALECTS.map((d) => {
        const active = d.id === value;
        return (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(d.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 min-h-9 text-sm font-semibold transition-colors ${
              active ? 'bg-card text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
            }`}
            title={`${d.label} chạy ngay trong trình duyệt (tải ${d.size} lần đầu)`}
          >
            <Dot dialect={d.id} active={active} />
            {d.label}
          </button>
        );
      })}
    </div>
  );
}

export function EngineNote({ dialect }) {
  const s = useEngineStatus(dialect);
  const d = DIALECTS.find((x) => x.id === dialect);
  if (s.state === 'loading') return <span>Đang tải {d.label} ({d.size}, chỉ lần đầu)...</span>;
  if (s.state === 'ready') return <span>{d.label} {s.version} · chạy trên trình duyệt của bạn</span>;
  if (s.state === 'error') return <span style={{ color: 'var(--bad)' }}>Không tải được {d.label}: {s.error}</span>;
  return <span>{d.label} chạy ngay trên trình duyệt, không cần server</span>;
}
