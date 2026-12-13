import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock, ExternalLink, FileCode2, HelpCircle, ListChecks, MessageSquareQuote, RotateCcw, Target, ChevronDown, MonitorCheck } from 'lucide-react';
import { Header, Footer, StatusBadge, ProgressBar } from '../components/ui';
import EditBar from '../components/EditBar';
import { STATUS_META } from '../lib/status';
import Markdown from '../components/Markdown';
import { LessonContext } from '../components/LessonContext';
import { useTrackLog, STATUSES } from '../lib/logStore';
import { useQuizAnswers } from '../lib/quizStore';
import { useProgress, progressActions, statusOf } from '../lib/progressStore';
import { href } from '../lib/router';
import { formatDate } from '../lib/storage';
import { extractToc, extractQuizzes, readingMinutes, quizId } from '../lib/text';

function useLessonContent(track, n) {
  const [state, setState] = useState({ key: null, md: null, error: false });
  const key = `${track.id}/${n}`;
  useEffect(() => {
    let alive = true;
    track
      .loadContent(n)
      .then((md) => alive && setState({ key, md, error: false }))
      .catch(() => alive && setState({ key, md: null, error: true }));
    return () => {
      alive = false;
    };
  }, [track, n, key]);
  const loading = state.key !== key;
  return { md: loading ? null : state.md, loading, error: !loading && state.error };
}

// Records this reader's progress automatically (browser only):
// opening the lesson marks it "learning"; reaching the end marker after enough
// visible reading time marks it "done".
function useAutoProgress(trackId, n, ready, minutes) {
  const endRef = useRef(null);
  useEffect(() => {
    progressActions.open(trackId, n);
  }, [trackId, n]);

  useEffect(() => {
    if (!ready) return undefined;
    const needed = Math.min(120, Math.max(30, Math.round((minutes || 2) * 60 * 0.25)));
    let seconds = 0;
    let reachedEnd = false;
    let finished = false;
    // "Reached the end" = the end marker is in view or already scrolled past
    // (a jump with End/scrollbar skips over it, so visibility alone is not enough).
    const updateReached = () => {
      const el = endRef.current;
      if (!reachedEnd && el && el.getBoundingClientRect().top < window.innerHeight) reachedEnd = true;
    };
    const check = () => {
      updateReached();
      if (!finished && reachedEnd && seconds >= needed) {
        finished = true;
        progressActions.autoComplete(trackId, n);
      }
    };
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') seconds += 5;
      check();
    }, 5000);
    window.addEventListener('scroll', check, { passive: true });
    return () => {
      clearInterval(timer);
      window.removeEventListener('scroll', check);
    };
  }, [trackId, n, ready, minutes]);

  return endRef;
}

function useActiveHeading(ids) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!ids.length) return undefined;
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const obs = new IntersectionObserver(
      (items) => {
        const visible = items.filter((i) => i.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -70% 0px' },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function LessonList({ track, lessons, statusFor, current }) {
  return (
    <nav aria-label="Danh sách bài" className="text-sm">
      {track.sections.map((s) => (
        <div key={s.id} className="mb-5">
          <p className="px-3 mb-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-text-secondary">{s.title}</p>
          <ul>
            {lessons
              .filter((l) => l.section === s.id)
              .map((l) => {
                const st = statusFor(l.n);
                const isCur = l.n === current;
                return (
                  <li key={l.n}>
                    <a
                      href={href(track.id, l.n)}
                      aria-current={isCur ? 'page' : undefined}
                      className={`flex items-start gap-2.5 rounded-lg px-3 py-2 leading-snug transition-colors ${isCur ? 'bg-[var(--tag-bg)] text-accent font-semibold' : 'text-text-secondary hover:text-text-primary hover:bg-[var(--surface-low)]/70'}`}
                    >
                      <span className="status-dot mt-1.5 shrink-0" style={{ background: STATUS_META[st].color, opacity: st === 'todo' ? 0.35 : 1 }} />
                      <span className="font-mono text-xs mt-0.5 shrink-0 w-5">{String(l.n).padStart(2, '0')}</span>
                      <span className="min-w-0">{l.title}</span>
                    </a>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function QuizSummary({ trackId, n, quizzes }) {
  const { answers, resetAll } = useQuizAnswers(trackId, n);
  if (!quizzes.length) return null;
  let answered = 0;
  let correct = 0;
  for (const q of quizzes) {
    const a = answers[quizId(q.q)];
    if (a !== undefined) {
      answered += 1;
      if (a === q.answer) correct += 1;
    }
  }
  const pct = Math.round((answered * 100) / quizzes.length);
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <ListChecks size={16} className="text-accent" /> Quiz của bạn
      </p>
      <p className="mt-2 text-sm text-text-secondary">
        Đã làm <b className="text-text-primary">{answered}/{quizzes.length}</b> câu, đúng <b className="text-text-primary">{correct}</b>.
      </p>
      <ProgressBar value={pct} className="mt-2 h-1.5" />
      {answered > 0 && (
        <button type="button" onClick={resetAll} className="mt-3 inline-flex items-center gap-1 text-xs text-text-secondary hover:text-accent min-h-8">
          <RotateCcw size={12} /> Làm lại toàn bộ quiz
        </button>
      )}
    </div>
  );
}

function MyProgress({ trackId, n, status, info }) {
  const done = status === 'done';
  let note = 'Đọc tới cuối bài là trang tự ghi nhận đã học.';
  if (done) {
    note = 'Đã ghi nhận học xong' + (info?.doneAt ? ' ngày ' + formatDate(info.doneAt) : '') + (info?.auto ? ' (tự động khi đọc hết bài).' : '.');
  } else if (info?.locked) {
    note = 'Bạn đã đánh dấu chưa học; trang sẽ không tự ghi nhận bài này nữa cho tới khi bạn đánh dấu lại.';
  }
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <MonitorCheck size={16} className="text-accent" /> Tiến độ của bạn
      </p>
      <div className="mt-2">
        <StatusBadge status={status} small />
      </div>
      <p className="mt-2 text-sm text-text-secondary leading-relaxed">{note}</p>
      <button
        type="button"
        onClick={() => (done ? progressActions.markNotDone(trackId, n) : progressActions.markDone(trackId, n))}
        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-card-border px-3.5 min-h-9 text-xs font-semibold text-text-primary hover:border-accent hover:text-accent"
      >
        {done ? <RotateCcw size={12} /> : <CheckCircle2 size={13} />}
        {done ? 'Đánh dấu chưa học' : 'Đánh dấu đã học'}
      </button>
      <p className="mt-2 text-[11px] text-text-secondary">Chỉ lưu trên trình duyệt này.</p>
    </div>
  );
}

function OwnerLog({ entry, edit, store, n, project }) {
  if (edit) {
    return (
      <section className="rounded-2xl border border-dashed border-[var(--secondary)] bg-card p-5 sm:p-6" aria-label="Sửa nhật ký">
        <h2 className="font-display text-xl font-bold text-text-primary flex items-center gap-2 mb-4">
          <MessageSquareQuote size={19} className="text-accent" /> Nhật ký của mình (đang sửa)
        </h2>
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Trạng thái">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={entry.status === s}
                onClick={() => store.update(n, { status: s })}
                className={`rounded-full px-4 min-h-10 text-sm font-semibold border transition-colors ${entry.status === s ? 'bg-accent text-[var(--on-accent)] border-accent' : 'border-card-border text-text-secondary hover:text-text-primary'}`}
              >
                {STATUS_META[s].label}
              </button>
            ))}
            {entry.status === 'done' && (
              <label className="flex items-center gap-2 text-sm text-text-secondary ml-1">
                Ngày xong
                <input type="date" className="learn-input !w-auto !min-h-10 !py-1" value={entry.doneAt} onChange={(e) => store.update(n, { doneAt: e.target.value })} />
              </label>
            )}
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-text-primary">Takeaway (công khai, hỗ trợ markdown)</span>
            <textarea className="learn-input min-h-40" value={entry.takeaway} onChange={(e) => store.update(n, { takeaway: e.target.value })} placeholder="Điều mình rút ra từ bài này, viết bằng lời của mình. Áp dụng vào dự án thế nào?" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-text-primary">Link code của mình</span>
            <input className="learn-input" type="url" value={entry.codeUrl} onChange={(e) => store.update(n, { codeUrl: e.target.value })} placeholder={project ? `${project.url}/blob/main/dags/...` : 'https://github.com/...'} />
          </label>
        </div>
      </section>
    );
  }
  if (!entry.takeaway && !entry.codeUrl) return null;
  return (
    <section className="rounded-2xl border border-card-border bg-card p-5 sm:p-6" aria-label="Takeaway">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="font-display text-xl font-bold text-text-primary flex items-center gap-2">
          <MessageSquareQuote size={19} className="text-accent" /> Takeaway của Edward
        </h2>
        {entry.doneAt && entry.status === 'done' && <span className="text-sm text-text-secondary">Học xong {formatDate(entry.doneAt)}</span>}
      </div>
      {entry.takeaway && <Markdown source={entry.takeaway} compact />}
      {entry.codeUrl && (
        <a href={entry.codeUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent text-[var(--on-accent)] font-semibold px-4 min-h-11 hover:bg-[var(--accent-hover)]">
          <FileCode2 size={16} /> Code của tôi <ExternalLink size={14} />
        </a>
      )}
    </section>
  );
}

export default function LessonPage({ track, n, edit }) {
  const { lessons, store } = useTrackLog(track);
  const idx = lessons.findIndex((l) => l.n === n);
  const lesson = lessons[idx];
  const { md, loading } = useLessonContent(track, n);
  const toc = useMemo(() => (md ? extractToc(md) : []), [md]);
  const quizzes = useMemo(() => (md ? extractQuizzes(md) : []), [md]);
  const minutes = md ? readingMinutes(md) : null;
  const h2ids = useMemo(() => toc.filter((t) => t.depth === 2).map((t) => t.id), [toc]);
  const active = useActiveHeading(h2ids);
  const progress = useProgress(track.id);
  const endRef = useAutoProgress(track.id, n, !loading && Boolean(lesson), minutes);

  if (!lesson) {
    return (
      <>
        <Header crumbs={[{ label: track.title, to: href(track.id) }, { label: `Bài ${n}` }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-3xl font-bold text-text-primary">Không tìm thấy Bài {n}</h1>
          <a href={href(track.id)} className="inline-flex mt-6 text-accent underline">Về danh sách bài</a>
        </main>
      </>
    );
  }

  const entry = store.entry(n);
  const myStatus = statusOf(progress, n);
  const statusFor = (x) => (edit ? store.entry(x).status : statusOf(progress, x));
  const section = track.sections.find((s) => s.id === lesson.section);
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];

  return (
    <LessonContext.Provider value={{ trackId: track.id, n }}>
      <Header crumbs={[{ label: track.title, to: href(track.id) }, { label: `Bài ${n}` }]} />
      {edit && <EditBar track={track} />}
      <div className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 grid lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_230px] gap-8 xl:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto lesson-nav-scroll pr-1 pb-8">
            <LessonList track={track} lessons={lessons} statusFor={statusFor} current={n} />
          </div>
        </aside>

        <main className="min-w-0 pt-8 pb-10">
          <details className="lg:hidden mb-6 rounded-2xl border border-card-border bg-card">
            <summary className="list-none cursor-pointer px-4 min-h-12 flex items-center justify-between font-semibold text-text-primary">
              <span className="flex items-center gap-2"><BookOpen size={16} className="text-accent" /> Danh sách bài</span>
              <ChevronDown size={16} />
            </summary>
            <div className="px-1 pb-2 max-h-[60vh] overflow-y-auto">
              <LessonList track={track} lessons={lessons} statusFor={statusFor} current={n} />
            </div>
          </details>

          <article className="max-w-[46rem]">
            <header>
              <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent">
                Bài {String(n).padStart(2, '0')} · {section?.title}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-text-primary leading-[1.12] mt-3">{lesson.title}</h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-sm text-text-secondary">
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} /> Bài gốc {formatDate(lesson.date)}</span>
                {minutes && <span className="inline-flex items-center gap-1.5"><Clock size={15} /> ~{minutes} phút</span>}
                {quizzes.length > 0 && <span className="inline-flex items-center gap-1.5"><ListChecks size={15} /> {quizzes.length} câu quiz</span>}
                <span className="inline-flex items-center gap-2">Bạn: <StatusBadge status={myStatus} small /></span>
                {entry.status !== 'todo' && <span className="inline-flex items-center gap-2">Edward: <StatusBadge status={entry.status} small /></span>}
              </div>
              {lesson.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {lesson.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-md text-xs font-mono border border-card-border bg-[var(--tag-bg)] text-text-secondary">{t}</span>
                  ))}
                </div>
              )}
            </header>

            {lesson.keyPoints?.length > 0 && (
              <section className="mt-8 rounded-2xl border border-card-border bg-card p-5 sm:p-6" aria-label="Mục tiêu bài học">
                <h2 className="font-display text-lg font-bold text-text-primary flex items-center gap-2 mb-3">
                  <Target size={18} className="text-accent" /> Sau bài này bạn nắm được
                </h2>
                <ul className="grid gap-2.5">
                  {lesson.keyPoints.map((k, i) => (
                    <li key={i} className="flex gap-2.5 text-[0.97rem] leading-relaxed text-text-primary">
                      <CheckCircle2 size={17} className="text-accent shrink-0 mt-1" />
                      <span>{k}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="mt-10">
              {loading && (
                <div className="grid gap-3" aria-busy="true" aria-label="Đang tải bài">
                  {[90, 100, 75, 95, 60].map((w, i) => (
                    <div key={i} className="h-4 rounded bg-[var(--surface-low)] animate-pulse" style={{ width: `${w}%` }} />
                  ))}
                </div>
              )}
              {!loading && md && <Markdown source={md} />}
              {!loading && !md && (
                <div className="rounded-2xl border border-dashed border-card-border p-6 text-text-secondary">
                  Bài này chưa có phần giảng giải chi tiết. Đọc bài gốc bên dưới và dùng các ý chính ở trên để ôn tập.
                </div>
              )}
            </div>

            {lesson.selfCheck && (
              <section className="mt-12 rounded-2xl bg-[var(--surface-low)]/70 border border-card-border p-5 sm:p-6" aria-label="Tự kiểm tra">
                <h2 className="font-display text-lg font-bold text-text-primary flex items-center gap-2 mb-2">
                  <HelpCircle size={18} className="text-accent" /> Câu hỏi tự kiểm tra
                </h2>
                <p className="text-text-primary leading-relaxed">{lesson.selfCheck}</p>
                <p className="text-sm text-text-secondary mt-2">Tự trả lời bằng lời của bạn (nói ra hoặc viết ra) trước khi đọc lại bài. Trả lời được mà không nhìn là đã hiểu.</p>
              </section>
            )}

            <div ref={endRef} aria-hidden="true" className="h-px" />

            <div className="mt-8 xl:hidden grid gap-4 sm:grid-cols-2">
              <MyProgress trackId={track.id} n={n} status={myStatus} info={progress.lessons[n]} />
              <QuizSummary trackId={track.id} n={n} quizzes={quizzes} />
            </div>

            <div className="mt-8">
              <OwnerLog entry={entry} edit={edit} store={store} n={n} project={track.project} />
            </div>

            <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Nguồn">
              {lesson.url && (
                <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-card-border bg-card p-5 hover:border-accent transition-colors group">
                  <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Bài gốc</p>
                  <p className="font-semibold text-text-primary mt-2 group-hover:text-accent flex items-center gap-1.5">
                    {track.source.author} · {track.source.community} <ExternalLink size={14} />
                  </p>
                  <p className="text-sm text-text-secondary mt-1">Bài viết đầy đủ và code minh họa của tác giả.</p>
                </a>
              )}
              {lesson.docs?.length > 0 && (
                <div className="rounded-2xl border border-card-border bg-card p-5">
                  <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Tài liệu chính thức</p>
                  <ul className="mt-2 grid gap-1.5">
                    {lesson.docs.map((d) => (
                      <li key={d.url}>
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1.5">
                          {d.label} <ExternalLink size={12} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <nav className="mt-10 grid gap-4 sm:grid-cols-2" aria-label="Bài trước và bài sau">
              {prev ? (
                <a href={href(track.id, prev.n)} className="rounded-2xl border border-card-border bg-card p-5 hover:border-accent transition-colors">
                  <span className="text-sm text-text-secondary inline-flex items-center gap-1.5"><ArrowLeft size={14} /> Bài {prev.n}</span>
                  <span className="block font-semibold text-text-primary mt-1 leading-snug">{prev.title}</span>
                </a>
              ) : <span />}
              {next && (
                <a href={href(track.id, next.n)} className="rounded-2xl border border-card-border bg-card p-5 hover:border-accent transition-colors text-right">
                  <span className="text-sm text-text-secondary inline-flex items-center gap-1.5">Bài {next.n} <ArrowRight size={14} /></span>
                  <span className="block font-semibold text-text-primary mt-1 leading-snug">{next.title}</span>
                </a>
              )}
            </nav>
          </article>
        </main>

        <aside className="hidden xl:block">
          <div className="sticky top-24 pt-8 grid gap-6">
            {toc.length > 0 && (
              <nav aria-label="Trên trang này">
                <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-secondary mb-2">Trên trang này</p>
                <ul className="border-l border-card-border">
                  {toc.filter((t) => t.depth === 2).map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => scrollToId(t.id)}
                        className={`block w-full text-left text-sm leading-snug py-1.5 pl-3 -ml-px border-l-2 transition-colors ${active === t.id ? 'border-accent text-accent font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'}`}
                      >
                        {t.text}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <MyProgress trackId={track.id} n={n} status={myStatus} info={progress.lessons[n]} />
            <QuizSummary trackId={track.id} n={n} quizzes={quizzes} />
          </div>
        </aside>
      </div>
      <Footer>
        <p>
          Phần giảng giải, ví dụ, quiz và bài tập được viết lại để tự học, đối chiếu với tài liệu Airflow chính thức. Nội dung đầy đủ và code minh họa thuộc bài gốc của anh {track.source.author} trên {track.source.community}.
        </p>
      </Footer>
    </LessonContext.Provider>
  );
}
