import { BookOpen, Dumbbell, PencilRuler, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { href } from '../../lib/router';

const TABS = [
  { id: 'learn', label: 'Kiến thức', Icon: BookOpen, to: href('diagram', 'learn') },
  { id: 'practice', label: 'Luyện tập', Icon: Dumbbell, to: href('diagram') },
  { id: 'playground', label: 'Bảng vẽ', Icon: PencilRuler, to: href('diagram', 'playground') },
];

export function DgTabs({ active }) {
  return (
    <nav aria-label="Mục Vẽ sơ đồ" className="border-b border-card-border bg-[var(--background)]">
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

export function DgVerdict({ verdict, next }) {
  if (!verdict) return null;
  const ok = verdict.ok;
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: ok ? 'var(--ok)' : 'var(--bad)', background: ok ? 'var(--ok-bg)' : 'var(--bad-bg)' }} role="status">
      <p className="font-bold flex items-center gap-2" style={{ color: ok ? 'var(--ok)' : 'var(--bad)' }}>
        {ok ? <CheckCircle2 size={19} /> : <XCircle size={19} />} {ok ? 'Chính xác!' : 'Chưa đúng'}
      </p>
      <p className="text-sm text-text-primary mt-1">{verdict.message}</p>
      {verdict.problems?.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-text-primary list-disc pl-5">
          {verdict.problems.slice(0, 8).map((p) => (
            <li key={p}>{p}</li>
          ))}
          {verdict.problems.length > 8 && <li>... và {verdict.problems.length - 8} điểm nữa.</li>}
        </ul>
      )}
      {ok && next && (
        <a href={href('diagram', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          Bài tiếp theo: {next.title} <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}
