import { useState } from 'react';
import { BookOpen, Dumbbell, TerminalSquare, Table2, Sigma, Link2, Loader2, Play } from 'lucide-react';
import { href } from '../../lib/router';
import { daxQuery, daxErrorText } from '../../lib/dax/client';
import { DaxTable } from '../../components/dax/DaxResult';

const TABS = [
  { id: 'learn', label: 'Kiến thức', Icon: BookOpen, to: href('dax', 'learn') },
  { id: 'practice', label: 'Luyện tập', Icon: Dumbbell, to: href('dax') },
  { id: 'playground', label: 'Sân chơi', Icon: TerminalSquare, to: href('dax', 'playground') },
];

export function DaxTabs({ active }) {
  return (
    <nav aria-label="Mục DAX" className="border-b border-card-border bg-[var(--background)]">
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

const TYPE_LABEL = { int: 'số nguyên', decimal: 'số thực', text: 'chữ', date: 'ngày', bool: 'TRUE/FALSE' };
const quoteTable = (n) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) && n.toLowerCase() !== 'date' ? n : `'${n}'`);

export function TableCard({ table, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPreview = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await daxQuery(`EVALUATE TOPN ( 5, ${quoteTable(table.name)} )`);
      setPreview({ ...r.results[0], ms: r.ms });
    } catch (e) {
      setError(daxErrorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-xl border border-card-border bg-card">
      <summary className="cursor-pointer select-none list-none px-4 py-3 flex items-center gap-2.5">
        <Table2 size={16} className="text-accent shrink-0" />
        <span className="font-mono font-bold text-text-primary">{table.name}</span>
        <span className="text-xs text-text-secondary">{table.rows.toLocaleString('vi-VN')} dòng</span>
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
                  <td className="py-1.5 pr-3 font-mono text-xs text-accent whitespace-nowrap pt-2">{TYPE_LABEL[c.type] || c.type}</td>
                  <td className="py-1.5 text-text-secondary">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3">
          {!preview && (
            <button type="button" onClick={loadPreview} disabled={loading} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline disabled:opacity-60 min-h-9">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} Xem 5 dòng đầu
            </button>
          )}
          {error && <p className="text-sm" style={{ color: 'var(--bad)' }}>{error}</p>}
          {preview && <DaxTable result={preview} />}
        </div>
      </div>
    </details>
  );
}

export function Relationships({ schema }) {
  return (
    <details className="rounded-xl border border-card-border bg-card px-4 py-3">
      <summary className="cursor-pointer font-semibold text-text-primary inline-flex items-center gap-2">
        <Link2 size={16} className="text-accent" /> Quan hệ (nhiều → một)
      </summary>
      <ul className="mt-2 space-y-1 font-mono text-xs text-text-secondary">
        {schema.relationships.map((r) => (
          <li key={`${r.from}-${r.to}`}>
            {r.from} → {r.to}
            {r.active === false && <span className="ml-2 text-[var(--warn)]">(đang tắt, dùng USERELATIONSHIP)</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-text-secondary">Mọi quan hệ lọc một chiều, từ bảng phía một sang bảng phía nhiều. Bảng Target không có quan hệ với Product.</p>
    </details>
  );
}

export function BaseMeasures({ schema }) {
  return (
    <details className="rounded-xl border border-card-border bg-card px-4 py-3" open>
      <summary className="cursor-pointer font-semibold text-text-primary inline-flex items-center gap-2">
        <Sigma size={16} className="text-accent" /> Measure có sẵn
      </summary>
      <ul className="mt-2 space-y-1.5 text-xs">
        {schema.measures.map((m) => (
          <li key={m.name}>
            <span className="font-mono font-semibold text-text-primary">[{m.name}]</span>
            <span className="font-mono text-text-secondary"> = {m.expression}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ModelPanel({ schema, focus = [] }) {
  return (
    <div className="space-y-2">
      <BaseMeasures schema={schema} />
      {schema.tables.map((t) => <TableCard key={t.name} table={t} defaultOpen={focus.includes(t.name)} />)}
      <Relationships schema={schema} />
    </div>
  );
}

