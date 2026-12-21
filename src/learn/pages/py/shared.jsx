import { BookOpen, Dumbbell, NotebookPen, FileText, CheckCircle2, XCircle, ArrowRight, Download, ExternalLink } from 'lucide-react';
import { href } from '../../lib/router';
import { DATA_FILES, COLAB_BASE } from '../../tracks/python/data';
import { lessonToIpynb, ipynbText } from '../../lib/py/ipynb';
import { downloadText } from '../../lib/storage';

const TABS = [
  { id: 'learn', label: 'Kiến thức', Icon: BookOpen, to: href('python', 'learn') },
  { id: 'practice', label: 'Luyện tập', Icon: Dumbbell, to: href('python') },
  { id: 'playground', label: 'Notebook', Icon: NotebookPen, to: href('python', 'playground') },
];

export function PyTabs({ active }) {
  return (
    <nav aria-label="Mục Python" className="border-b border-card-border bg-[var(--background)]">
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

// Data files available in every notebook (same names as in the working folder).
export function DataPanel() {
  return (
    <ul className="space-y-2">
      {DATA_FILES.map((f) => (
        <li key={f.name} className="rounded-xl border border-card-border bg-card px-4 py-3">
          <p className="flex items-center gap-2">
            <FileText size={15} className="text-accent shrink-0" />
            <span className="font-mono font-semibold text-sm text-text-primary">{f.name}</span>
          </p>
          <p className="text-sm text-text-secondary mt-1">{f.description}</p>
        </li>
      ))}
    </ul>
  );
}

export function Verdict({ verdict, next }) {
  if (!verdict) return null;
  const ok = verdict.ok;
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: ok ? 'var(--ok)' : 'var(--bad)', background: ok ? 'var(--ok-bg)' : 'var(--bad-bg)' }} role="status">
      <p className="font-bold flex items-center gap-2" style={{ color: ok ? 'var(--ok)' : 'var(--bad)' }}>
        {ok ? <CheckCircle2 size={19} /> : <XCircle size={19} />} {ok ? 'Chính xác!' : 'Chưa đúng'}
      </p>
      <p className="text-sm text-text-primary mt-1">{verdict.message}</p>
      {ok && next && (
        <a href={href('python', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          Bài tiếp theo: {next.title} <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}

// "Tải .ipynb" and "Mở trong Colab" for a lesson.
export function NotebookLinks({ lesson, md }) {
  const download = () => {
    const url = `${window.location.origin}${window.location.pathname}${href('python', 'learn', lesson.slug)}`;
    const nb = lessonToIpynb({ title: lesson.title, summary: lesson.summary, source: md, url });
    downloadText(`${lesson.slug}.ipynb`, ipynbText(nb), 'application/x-ipynb+json');
  };
  return (
    <>
      <button type="button" className="py-bar-btn" onClick={download} disabled={!md}>
        <Download size={14} /> Tải .ipynb
      </button>
      <a className="py-bar-btn" href={`${COLAB_BASE}${lesson.slug}.ipynb`} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={14} /> Mở trong Colab
      </a>
    </>
  );
}
