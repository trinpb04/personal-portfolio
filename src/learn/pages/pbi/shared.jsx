import { BookOpen, Dumbbell, TerminalSquare, FileSpreadsheet, FileText, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { href } from '../../lib/router';
import { FILES } from '../../tracks/powerbi/files';

const TABS = [
  { id: 'learn', label: 'Kiến thức', Icon: BookOpen, to: href('powerbi', 'learn') },
  { id: 'practice', label: 'Luyện tập', Icon: Dumbbell, to: href('powerbi') },
  { id: 'playground', label: 'Trình mô phỏng', Icon: TerminalSquare, to: href('powerbi', 'playground') },
];

export function PbiTabs({ active }) {
  return (
    <nav aria-label="Mục Power BI" className="border-b border-card-border bg-[var(--background)]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
        {TABS.map(({ id, label, Icon, to }) => (
          <a
            key={id}
            href={to}
            aria-current={active === id ? 'page' : undefined}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 min-h-12 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap transition-colors ${
              active === id ? 'border-accent text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            <Icon size={16} className={active === id ? 'text-accent' : ''} /> {label}
          </a>
        ))}
      </div>
    </nav>
  );
}

// The raw files of the course with their description.
export function FilesPanel({ only }) {
  const names = Object.keys(FILES).filter((n) => !only || only.includes(n));
  return (
    <ul className="space-y-2">
      {names.map((n) => {
        const f = FILES[n];
        const Icon = f.kind === 'xlsx' ? FileSpreadsheet : FileText;
        return (
          <li key={n} className="rounded-xl border border-card-border bg-card px-4 py-3">
            <p className="flex items-center gap-2">
              <Icon size={15} className="text-accent shrink-0" />
              <span className="font-mono font-semibold text-sm text-text-primary">{n}</span>
              {f.kind === 'xlsx' && <span className="text-xs text-text-secondary">sheet: {f.sheets.map((s) => s.name).join(', ')}</span>}
            </p>
            <p className="text-sm text-text-secondary mt-1">{f.description}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function Verdict({ verdict, next, note }) {
  if (!verdict) return null;
  const ok = verdict.ok;
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: ok ? 'var(--ok)' : 'var(--bad)', background: ok ? 'var(--ok-bg)' : 'var(--bad-bg)' }} role="status">
      <p className="font-bold flex items-center gap-2" style={{ color: ok ? 'var(--ok)' : 'var(--bad)' }}>
        {ok ? <CheckCircle2 size={19} /> : <XCircle size={19} />} {ok ? 'Chính xác!' : 'Chưa đúng'}
      </p>
      <p className="text-sm text-text-primary mt-1">{verdict.message}</p>
      {!ok && note && <p className="text-xs text-text-secondary mt-2">{note}</p>}
      {ok && next && (
        <a href={href('powerbi', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          Bài tiếp theo: {next.title} <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}

export function Tab({ active, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 min-h-10 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
        active ? 'border-accent text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}
