import { useMemo, useState } from 'react';
import { ArrowRight, BookMarked, ExternalLink, Search, FolderGit2, Plus, X, CheckCircle2, MonitorCheck } from 'lucide-react';
import { Header, Footer, ProgressBar, StatusBadge } from '../components/ui';
import EditBar from '../components/EditBar';
import { STATUS_META } from '../lib/status';
import { useTrackLog, progressOf, STATUSES } from '../lib/logStore';
import { useProgress, progressActions, statusOf, personalProgressOf, nextLessonOf } from '../lib/progressStore';
import { href } from '../lib/router';
import { formatDate, todayLocal } from '../lib/storage';

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'done', label: 'Đã học' },
  { id: 'learning', label: 'Đang học' },
  { id: 'todo', label: 'Chưa học' },
];

function StatusPicker({ value, onChange }) {
  return (
    <div className="inline-flex rounded-full border border-card-border bg-card p-0.5" role="radiogroup" aria-label="Trạng thái">
      {STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
          className={`px-2.5 min-h-8 rounded-full text-xs font-semibold transition-colors ${value === s ? 'bg-accent text-[var(--on-accent)]' : 'text-text-secondary hover:text-text-primary'}`}
        >
          {STATUS_META[s].label}
        </button>
      ))}
    </div>
  );
}

function LessonRow({ track, lesson, entry, mine, edit, store, isAdded }) {
  return (
    <li className="group relative border-b border-card-border last:border-b-0 flex flex-col sm:flex-row sm:items-start gap-2 rounded-xl hover:bg-[var(--surface-low)]/60 transition-colors px-3 sm:px-4 py-5">
      <a href={href(track.id, lesson.n)} className="flex-1 min-w-0 grid grid-cols-[48px_minmax(0,1fr)] sm:grid-cols-[64px_minmax(0,1fr)] gap-x-4 items-start">
        <span className={`font-display text-2xl sm:text-3xl font-bold leading-none pt-0.5 ${(edit ? entry.status : mine) === 'done' ? 'text-accent' : 'text-text-secondary/60'}`}>
          {String(lesson.n).padStart(2, '0')}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-[1.05rem] text-text-primary group-hover:text-accent transition-colors leading-snug">{lesson.title}</span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-sm text-text-secondary">
            <span>{formatDate(lesson.date)}</span>
            {!edit && mine === 'done' && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--ok)]"><CheckCircle2 size={14} /> Bạn đã học</span>
            )}
            {!edit && mine === 'learning' && <span className="font-semibold text-[var(--secondary)]">Bạn đang học</span>}
            {entry.doneAt && entry.status === 'done' && <span>Học xong {formatDate(entry.doneAt)}</span>}
            {isAdded && <span className="text-[var(--secondary)]">bài thêm trong bản nháp</span>}
          </span>
          {lesson.tags?.length > 0 && (
            <span className="flex flex-wrap gap-1.5 mt-2.5">
              {lesson.tags.slice(0, 4).map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-md text-[11px] font-mono border border-card-border bg-[var(--tag-bg)] text-text-secondary">
                  {t}
                </span>
              ))}
            </span>
          )}
          {entry.takeaway && (
            <span className="block mt-3 text-sm text-text-secondary border-l-2 border-accent pl-3 line-clamp-2">
              <b className="text-text-primary">Takeaway:</b> {entry.takeaway}
            </span>
          )}
        </span>
      </a>
      <div className="pl-[64px] sm:pl-0 flex items-center gap-2 shrink-0">
        {edit ? (
          <StatusPicker value={entry.status} onChange={(s) => store.update(lesson.n, { status: s })} />
        ) : (
          entry.status !== 'todo' && (
            <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
              Edward <StatusBadge status={entry.status} small />
            </span>
          )
        )}
        {edit && isAdded && (
          <button
            type="button"
            onClick={() => window.confirm(`Xóa bài ${lesson.n} khỏi bản nháp?`) && store.removeLesson(lesson.n)}
            className="grid place-items-center w-8 h-8 rounded-full text-text-secondary hover:text-[var(--bad)]"
            aria-label={`Xóa bài ${lesson.n} khỏi bản nháp`}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </li>
  );
}

function AddLessonForm({ track, lessons, store }) {
  const nextN = Math.max(0, ...lessons.map((l) => l.n)) + 1;
  const [form, setForm] = useState({ n: nextN, section: track.sections[track.sections.length - 1]?.id || '', title: '', date: todayLocal(), url: '', tags: '', keyPoints: '', selfCheck: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const n = Number(form.n);
    if (lessons.some((l) => l.n === n)) {
      setMsg(`Bài ${n} đã có.`);
      return;
    }
    store.addLesson({
      n,
      section: form.section,
      title: form.title.trim(),
      date: form.date,
      url: form.url.trim(),
      tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
      keyPoints: form.keyPoints.split('\n').map((s) => s.trim()).filter(Boolean),
      selfCheck: form.selfCheck.trim(),
      docs: [],
    });
    setMsg(`Đã thêm bài ${n} vào bản nháp. Nhớ tải lessons.json.`);
    setForm((f) => ({ ...f, n: n + 1, title: '', url: '', tags: '', keyPoints: '', selfCheck: '' }));
  };

  return (
    <section className="max-w-[1100px] mx-auto px-4 sm:px-6 mt-14">
      <div className="rounded-2xl border border-dashed border-[var(--secondary)] p-5 sm:p-6 bg-card">
        <h2 className="font-display text-xl font-bold text-text-primary flex items-center gap-2"><Plus size={19} /> Thêm bài mới</h2>
        <p className="text-sm text-text-secondary mt-1 mb-4">Khi series ra bài mới: thêm vào đây, tải lessons.json, rồi (nếu muốn) viết nội dung vào <code className="font-mono">content/{String(form.n).padStart(2, '0')}.md</code>.</p>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[100px_1fr_180px]">
          <input className="learn-input" type="number" min="1" value={form.n} onChange={set('n')} aria-label="Số bài" required />
          <input className="learn-input" value={form.title} onChange={set('title')} placeholder="Tên bài" aria-label="Tên bài" required />
          <select className="learn-input" value={form.section} onChange={set('section')} aria-label="Phần">
            {track.sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <input className="learn-input" type="date" value={form.date} onChange={set('date')} aria-label="Ngày đăng" required />
          <input className="learn-input sm:col-span-2" type="url" value={form.url} onChange={set('url')} placeholder="Link bài gốc" aria-label="Link bài gốc" />
          <input className="learn-input sm:col-span-3" value={form.tags} onChange={set('tags')} placeholder="Tag, cách nhau bằng dấu phẩy" aria-label="Tag" />
          <textarea className="learn-input sm:col-span-3 min-h-24" value={form.keyPoints} onChange={set('keyPoints')} placeholder="Ý chính, mỗi dòng một ý" aria-label="Ý chính" />
          <input className="learn-input sm:col-span-3" value={form.selfCheck} onChange={set('selfCheck')} placeholder="Câu tự kiểm tra" aria-label="Câu tự kiểm tra" />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
            <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-accent text-[var(--on-accent)] font-semibold px-5 min-h-11">Thêm vào bản nháp</button>
            <span className="text-sm text-text-secondary" aria-live="polite">{msg}</span>
          </div>
        </form>
      </div>
    </section>
  );
}

export default function TrackPage({ track, edit }) {
  const { entries, lessons, addedLessons, updatedAt, store } = useTrackLog(track);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const p = progressOf(lessons, entries);
  const addedSet = new Set(addedLessons.map((l) => l.n));
  const entryOf = (n) => store.entry(n);

  const progress = useProgress(track.id);
  const mp = personalProgressOf(lessons, progress);
  const next = nextLessonOf(lessons, progress) || lessons[0];
  const started = mp.done + mp.learning > 0;
  // Filters follow your own progress; in edit mode they follow the public log being edited.
  const filterStatus = (n) => (edit ? (entries[n]?.status || 'todo') : statusOf(progress, n));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((l) => {
      const e = entries[l.n] || { status: 'todo' };
      if (filter !== 'all' && filterStatus(l.n) !== filter) return false;
      if (!q) return true;
      const hay = [l.title, ...(l.tags || []), ...(l.keyPoints || []), e.takeaway || ''].join(' ').toLowerCase();
      return hay.includes(q);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons, entries, filter, query, progress, edit]);

  return (
    <>
      <Header crumbs={[{ label: track.title, to: href(track.id) }]} />
      {edit && <EditBar track={track} />}
      <main className="flex-1">
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-12 pb-10 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-start">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-4">{track.version}</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary leading-[1.05]">{track.seriesTitle}</h1>
            <p className="mt-5 text-lg text-text-primary max-w-2xl">{track.taglineEn}</p>
            <p className="mt-3 text-text-secondary max-w-2xl leading-relaxed">{track.description}</p>
            <div className="flex flex-wrap gap-3 mt-7">
              <a href={href(track.id, next.n)} className="inline-flex items-center gap-2 rounded-full bg-accent text-[var(--on-accent)] font-semibold px-5 min-h-12 hover:bg-[var(--accent-hover)] transition-colors">
                {started ? `Tiếp tục: Bài ${next.n}` : 'Bắt đầu từ Bài 1'} <ArrowRight size={17} />
              </a>
              <a href={href(track.id, 'glossary')} className="inline-flex items-center gap-2 rounded-full border border-card-border bg-card text-text-primary font-semibold px-5 min-h-12 hover:border-accent transition-colors">
                <BookMarked size={17} /> Thuật ngữ
              </a>
              {track.project && (
                <a href={track.project.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-card-border bg-card text-text-primary font-semibold px-5 min-h-12 hover:border-accent transition-colors">
                  <FolderGit2 size={17} /> Dự án áp dụng
                </a>
              )}
            </div>
          </div>

          <aside className="bento-card" aria-label="Tiến độ">
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Tiến độ của Edward</p>
            <div className="flex items-end justify-between gap-4 mt-3">
              <span className="font-display text-7xl font-bold text-accent leading-none">{p.pct}%</span>
              <span className="text-right text-sm text-text-secondary pb-1">
                <b className="block text-2xl font-display text-text-primary">{p.done}/{p.total}</b>bài đã học
              </span>
            </div>
            <ProgressBar value={p.pct} className="mt-5" />
            <div className="grid grid-cols-2 gap-3 mt-6">
              {track.sections.map((s) => {
                const group = lessons.filter((l) => l.section === s.id);
                const sp = progressOf(group, entries);
                return (
                  <div key={s.id} className="rounded-xl bg-[var(--surface-low)]/70 p-3">
                    <p className="text-sm font-semibold text-text-primary">{s.title}</p>
                    <p className="font-display text-xl font-bold text-text-primary mt-0.5">{sp.done}/{sp.total}</p>
                    <ProgressBar value={sp.pct} className="mt-2 h-1.5" />
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-text-secondary mt-5">
              {p.learning > 0 && <>{p.learning} bài đang học · </>}
              {updatedAt ? <>Cập nhật lần cuối {formatDate(updatedAt)}</> : 'Chưa cập nhật'}
            </p>

            <div className="mt-6 pt-5 border-t border-card-border">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">
                  <MonitorCheck size={14} /> Của bạn (máy này)
                </p>
                <span className="text-sm text-text-secondary"><b className="text-text-primary font-display text-lg">{mp.done}/{mp.total}</b> bài</span>
              </div>
              <ProgressBar value={mp.pct} className="mt-3 h-1.5" />
              <p className="text-xs text-text-secondary mt-3 leading-relaxed">
                {started
                  ? <>{mp.learning > 0 && <>{mp.learning} bài đang học · </>}Tự ghi nhận khi bạn mở bài và đọc tới cuối.</>
                  : 'Chưa có gì. Mở một bài và đọc tới cuối, trang sẽ tự ghi nhận trên trình duyệt này.'}
              </p>
              {started && (
                <button
                  type="button"
                  onClick={() => window.confirm('Xóa toàn bộ tiến độ học trên trình duyệt này?') && progressActions.reset(track.id)}
                  className="mt-2 text-xs text-text-secondary hover:text-[var(--bad)] min-h-8"
                >
                  Xóa tiến độ trên máy này
                </button>
              )}
            </div>
          </aside>
        </section>

        <div className="sticky top-16 z-10 border-y border-card-border bg-[var(--background)]/90 backdrop-blur-md">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-2">
            <label className="relative flex-[1_1_240px]">
              <span className="sr-only">Tìm bài</span>
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên bài hoặc khái niệm (vd: XCom, backfill)" className="learn-input pl-10" />
            </label>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`filter-pill ${filter === f.id ? 'filter-pill-active' : ''}`}>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
          {track.sections.map((s) => {
            const group = visible.filter((l) => l.section === s.id);
            if (!group.length) return null;
            return (
              <section key={s.id} className="mt-10" aria-labelledby={`sec-${s.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2 px-1">
                  <h2 id={`sec-${s.id}`} className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{s.title}</h2>
                  <span className="text-sm text-text-secondary">{s.subtitle}</span>
                </div>
                <ul className="rounded-2xl border border-card-border bg-card">
                  {group.map((l) => (
                    <LessonRow key={l.n} track={track} lesson={l} entry={entryOf(l.n)} mine={statusOf(progress, l.n)} edit={edit} store={store} isAdded={addedSet.has(l.n)} />
                  ))}
                </ul>
              </section>
            );
          })}
          {visible.length === 0 && <p className="py-16 text-center text-text-secondary">Không có bài nào khớp bộ lọc.</p>}
        </div>

        {edit && <AddLessonForm track={track} lessons={lessons} store={store} />}
      </main>
      <Footer>
        <p>
          Lộ trình đi theo series "{track.seriesTitle}" của anh {track.source.author} trên{' '}
          <a href={track.source.groupUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2 inline-flex items-center gap-1">
            {track.source.community} <ExternalLink size={12} />
          </a>
          . Phần giảng giải, ví dụ, quiz và bài tập được viết lại để tự học và đối chiếu với tài liệu Airflow chính thức; bài gốc của tác giả (kèm code minh họa) được dẫn link trong từng bài.
        </p>
      </Footer>
    </>
  );
}
