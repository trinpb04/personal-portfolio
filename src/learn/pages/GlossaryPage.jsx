import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Header, Footer } from '../components/ui';
import { href } from '../lib/router';

export default function GlossaryPage({ track }) {
  const [query, setQuery] = useState('');
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...track.glossary]
      .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
      .filter((g) => !q || `${g.term} ${g.def}`.toLowerCase().includes(q));
  }, [track.glossary, query]);

  const titleOf = (n) => track.lessons.find((l) => l.n === n)?.title || '';

  return (
    <>
      <Header crumbs={[{ label: track.title, to: href(track.id) }, { label: 'Thuật ngữ' }]} />
      <main className="flex-1 max-w-[900px] w-full mx-auto px-4 sm:px-6 pt-12">
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-3">{track.title}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary">Thuật ngữ</h1>
        <p className="text-text-secondary mt-3 max-w-2xl">
          {track.glossary.length} khái niệm cốt lõi, giải thích ngắn gọn. Bấm vào số bài để đọc phần giảng giải đầy đủ.
        </p>
        <label className="relative block mt-8">
          <span className="sr-only">Tìm thuật ngữ</span>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input type="search" className="learn-input pl-10" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm thuật ngữ (vd: pool, deferrable)" />
        </label>
        <dl className="mt-6 rounded-2xl border border-card-border bg-card divide-y divide-[var(--card-border)]">
          {items.map((g) => (
            <div key={g.term} className="p-5 grid gap-1.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6">
              <dt className="font-mono font-bold text-accent break-words">{g.term}</dt>
              <dd className="text-text-primary leading-relaxed">
                {g.def}
                {g.lessons?.length > 0 && (
                  <span className="flex flex-wrap gap-1.5 mt-2">
                    {g.lessons.map((n) => (
                      <a key={n} href={href(track.id, n)} title={titleOf(n)} className="text-xs font-semibold rounded-full border border-card-border px-2.5 py-1 text-text-secondary hover:text-accent hover:border-accent">
                        Bài {n}
                      </a>
                    ))}
                  </span>
                )}
              </dd>
            </div>
          ))}
          {items.length === 0 && <p className="p-8 text-center text-text-secondary">Không có thuật ngữ nào khớp.</p>}
        </dl>
      </main>
      <Footer />
    </>
  );
}
