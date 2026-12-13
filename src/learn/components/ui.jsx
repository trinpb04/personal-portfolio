import { useState } from 'react';
import { ArrowLeft, Moon, Sun, ChevronRight, GraduationCap } from 'lucide-react';
import { href } from '../lib/router';
import { STATUS_META } from '../lib/status';


export function StatusBadge({ status, small = false }) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-card-border bg-card font-semibold whitespace-nowrap ${small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
      style={{ color: meta.color }}
    >
      <span className="status-dot" style={{ background: meta.color }} />
      {meta.label}
    </span>
  );
}

export function ProgressBar({ value, className = '' }) {
  return (
    <div className={`h-2.5 rounded-full bg-[var(--surface-low)] overflow-hidden ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('light') ? 'light' : 'dark'));
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const el = document.documentElement;
    el.classList.remove('dark', 'light');
    el.classList.add(next);
    el.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next); // same key as the portfolio
    } catch {
      /* ignore */
    }
    setTheme(next);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="grid place-items-center w-10 h-10 rounded-full border border-card-border bg-card text-text-primary hover:text-accent hover:border-accent transition-colors"
      aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

// crumbs: [{ label, to }] ; the last one is the current page.
export function Header({ crumbs = [] }) {
  return (
    <header className="sticky top-0 z-30 border-b border-card-border bg-[var(--background)]/85 backdrop-blur-md">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
        <a href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-accent shrink-0 min-h-10">
          <ArrowLeft size={16} /> <span className="hidden sm:inline">Portfolio</span>
        </a>
        <span className="w-px h-6 bg-[var(--card-border)] shrink-0" />
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0 text-sm">
          <a href={href()} className="inline-flex items-center gap-1.5 font-display font-bold text-text-primary hover:text-accent shrink-0">
            <GraduationCap size={18} className="text-accent" /> Learn
          </a>
          {crumbs.map((c, i) => (
            <span key={i} className="flex items-center gap-1.5 min-w-0">
              <ChevronRight size={14} className="text-text-secondary shrink-0" />
              {c.to && i < crumbs.length - 1 ? (
                <a href={c.to} className="text-text-secondary hover:text-accent truncate">{c.label}</a>
              ) : (
                <span className="text-text-primary font-semibold truncate">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <div className="ml-auto shrink-0">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function Footer({ children }) {
  return (
    <footer className="border-t border-card-border mt-20">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 text-sm text-text-secondary leading-relaxed">
        {children}
        <p className="mt-3">© {new Date().getFullYear()} Nguyen Phuoc Bao Tri (Edward).</p>
      </div>
    </footer>
  );
}
