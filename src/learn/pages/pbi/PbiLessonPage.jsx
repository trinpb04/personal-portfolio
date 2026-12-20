import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Dumbbell, ListChecks, MonitorCheck, RotateCcw, ChevronDown, Cpu, Clock3 } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import { LessonContext } from '../../components/LessonContext';
import { useLessonProgress, lessonActions, lessonStatusOf, usePractice, statusOf } from '../../lib/pbi/practiceStore';
import { useQuizAnswers } from '../../lib/quizStore';
import { extractToc, extractQuizzes, readingMinutes, quizId } from '../../lib/text';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon } from '../sql/shared';
import { PbiTabs } from './shared';
import { isReady } from '../../tracks/powerbi/lessons';

function useLesson(track, slug) {
  const [state, setState] = useState({ slug: null, md: null });
  useEffect(() => {
    let alive = true;
    track.loadLesson(slug).then(
      (md) => alive && setState({ slug, md }),
      () => alive && setState({ slug, md: null }),
    );
    return () => {
      alive = false;
    };
  }, [track, slug]);
  const loading = state.slug !== slug;
  return { md: loading ? null : state.md, loading };
}

// Opening a lesson marks it "learning"; reaching the end after some visible
// reading time marks it "done" (same idea as the Airflow track).
function useAutoProgress(slug, ready, minutes) {
  const endRef = useRef(null);
  useEffect(() => {
    lessonActions.open(slug);
  }, [slug]);
  useEffect(() => {
    if (!ready) return undefined;
    const needed = Math.min(120, Math.max(30, Math.round(minutes * 60 * 0.25)));
    let seconds = 0;
    let reached = false;
    let finished = false;
    const check = () => {
      const el = endRef.current;
      if (!reached && el && el.getBoundingClientRect().top < window.innerHeight) reached = true;
      if (!finished && reached && seconds >= needed) {
        finished = true;
        lessonActions.autoComplete(slug);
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
  }, [slug, ready, minutes]);
  return endRef;
}

function LessonNav({ track, current, progress }) {
  return (
    <nav aria-label="Danh sách bài" className="text-sm">
      {track.parts.map((part) => (
        <div key={part.id} className="mb-5">
          <p className="px-3 mb-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-text-secondary">
            {part.label}{!part.ready && ' · sắp có'}
          </p>
          <ul>
            {track.allLessons
              .filter((l) => l.part === part.id)
              .map((l) => {
                if (!part.ready) {
                  return (
                    <li key={l.slug} className="flex items-start gap-2.5 px-3 py-2 leading-snug text-text-secondary opacity-60">
                      <Clock3 size={12} className="mt-1 shrink-0" /> <span className="min-w-0">{l.title}</span>
                    </li>
                  );
                }
                const st = lessonStatusOf(progress, l.slug);
                const isCur = l.slug === current;
                const color = st === 'done' ? 'var(--ok)' : st === 'learning' ? 'var(--secondary)' : 'var(--text-secondary)';
                return (
                  <li key={l.slug}>
                    <a
                      href={href('powerbi', 'learn', l.slug)}
                      aria-current={isCur ? 'page' : undefined}
                      className={`flex items-start gap-2.5 rounded-lg px-3 py-2 leading-snug transition-colors ${isCur ? 'bg-[var(--tag-bg)] text-accent font-semibold' : 'text-text-secondary hover:text-text-primary hover:bg-[var(--surface-low)]/70'}`}
                    >
                      <span className="status-dot mt-1.5 shrink-0" style={{ background: color, opacity: st === 'todo' ? 0.35 : 1 }} />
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

function QuizSummary({ slug, quizzes }) {
  const { answers, resetAll } = useQuizAnswers('powerbi', slug);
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
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <ListChecks size={16} className="text-accent" /> Câu hỏi
      </p>
      <p className="mt-2 text-sm text-text-secondary">
        Đã làm <b className="text-text-primary">{answered}/{quizzes.length}</b>, đúng <b className="text-text-primary">{correct}</b>.
      </p>
      {answered > 0 && (
        <button type="button" onClick={resetAll} className="mt-2 inline-flex items-center gap-1 text-xs text-text-secondary hover:text-accent min-h-8">
          <RotateCcw size={12} /> Làm lại
        </button>
      )}
    </div>
  );
}

function MyProgress({ slug, status }) {
  const done = status === 'done';
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <MonitorCheck size={16} className="text-accent" /> Tiến độ của bạn
      </p>
      <p className="mt-2 text-sm text-text-secondary leading-relaxed">
        {done ? 'Đã ghi nhận học xong bài này.' : 'Đọc tới cuối bài là trang tự ghi nhận đã học.'}
      </p>
      <button
        type="button"
        onClick={() => lessonActions.setDone(slug, !done)}
        className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-card-border px-3.5 min-h-9 text-xs font-semibold text-text-primary hover:border-accent hover:text-accent"
      >
        {done ? <RotateCcw size={12} /> : <CheckCircle2 size={13} />}
        {done ? 'Đánh dấu chưa học' : 'Đánh dấu đã học'}
      </button>
      <p className="mt-2 text-[11px] text-text-secondary">Chỉ lưu trên trình duyệt này.</p>
    </div>
  );
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function PbiLessonPage({ track, slug }) {
  const lessons = track.lessons;
  const idx = lessons.findIndex((l) => l.slug === slug);
  const lesson = lessons[idx] && isReady(lessons[idx]) ? lessons[idx] : null;
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const { md, loading } = useLesson(track, slug);
  const toc = useMemo(() => (md ? extractToc(md).filter((t) => t.depth === 2) : []), [md]);
  const quizzes = useMemo(() => (md ? extractQuizzes(md) : []), [md]);
  const minutes = md ? readingMinutes(md) : 0;
  const progress = useLessonProgress();
  const practice = usePractice();
  const endRef = useAutoProgress(slug, !!md, minutes || 5);

  if (!lesson) {
    return (
      <>
        <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: 'Kiến thức', to: href('powerbi', 'learn') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài học này.</p>
          <a href={href('powerbi', 'learn')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về mục lục kiến thức</a>
        </main>
      </>
    );
  }

  const part = track.parts.find((p) => p.id === lesson.part);
  const status = lessonStatusOf(progress, slug);
  const related = lesson.practice.map((s) => track.exercises.find((e) => e.slug === s)).filter(Boolean);

  return (
    <>
      <Header crumbs={[{ label: 'Power BI', to: href('powerbi', 'learn') }, { label: lesson.title }]} />
      <PbiTabs active="learn" />
      <div className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-8 grid lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_230px] gap-8 xl:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto lesson-nav-scroll pr-1 pb-8">
            <LessonNav track={track} current={slug} progress={progress} />
          </div>
        </aside>

        <main className="min-w-0 max-w-3xl">
          <details className="lg:hidden mb-6 rounded-2xl border border-card-border bg-card">
            <summary className="cursor-pointer list-none px-4 min-h-12 flex items-center justify-between font-semibold text-text-primary">
              Danh sách bài <ChevronDown size={16} />
            </summary>
            <div className="px-1 pb-3">
              <LessonNav track={track} current={slug} progress={progress} />
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-card-border bg-card px-2.5 py-1 font-semibold text-accent">
              <span className="status-dot" style={{ background: 'var(--accent)' }} /> {part.label}
            </span>
            <span className="text-text-secondary">Bài {idx + 1}/{lessons.length}</span>
            {minutes > 0 && (
              <span className="inline-flex items-center gap-1 text-text-secondary">
                <Clock size={13} /> khoảng {minutes} phút
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary leading-[1.12] mt-3">{lesson.title}</h1>
          <p className="mt-3 text-lg text-text-secondary">{lesson.summary}</p>

          <div className="mt-5 rounded-2xl border border-card-border bg-card p-4 flex items-start gap-3 text-sm text-text-secondary">
            <Cpu size={17} className="text-accent shrink-0 mt-0.5" />
            <span>
              Ô <b className="text-text-primary">Chạy thử Power Query</b> chạy code M ngay trên trình duyệt với các tệp thô của khóa; sơ đồ <b className="text-text-primary">Model view</b> cho kéo thả tạo quan hệ và thử role; <b className="text-text-primary">trang báo cáo</b> cho bấm lọc chéo, đổi visual, kéo field. Bấm <b className="text-text-primary">Mở trong trình mô phỏng</b> để làm tiếp trên màn hình lớn.
            </span>
          </div>

          <article className="mt-8">
            {loading && <p className="text-text-secondary">Đang tải bài...</p>}
            {!loading && !md && <p className="text-text-secondary">Bài này chưa có nội dung.</p>}
            {md && (
              <LessonContext.Provider value={{ trackId: 'powerbi', n: slug }}>
                <Markdown source={md} />
              </LessonContext.Provider>
            )}
          </article>

          {related.length > 0 && (
            <section className="mt-10 rounded-2xl border border-card-border bg-card p-5" aria-label="Luyện tập">
              <h2 className="font-display text-xl font-bold text-text-primary flex items-center gap-2">
                <Dumbbell size={19} className="text-accent" /> Luyện ngay với bài chấm tự động
              </h2>
              <p className="mt-1 text-sm text-text-secondary">Áp dụng đúng kiến thức vừa học. Nộp bài là biết ngay đúng sai.</p>
              <ul className="mt-4 divide-y divide-[var(--card-border)]">
                {related.map((e) => (
                  <li key={e.slug}>
                    <a href={href('powerbi', e.slug)} className="flex items-center gap-3 py-2.5 hover:text-accent">
                      <PracticeStatusIcon status={statusOf(practice, e.slug)} />
                      <span className="flex-1 min-w-0 font-semibold text-text-primary truncate">{e.title}</span>
                      <LevelBadge level={e.level} small />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div ref={endRef} aria-hidden="true" />

          <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Chuyển bài">
            {prev ? (
              <a href={href('powerbi', 'learn', prev.slug)} className="rounded-2xl border border-card-border bg-card p-4 hover:border-accent">
                <span className="text-xs text-text-secondary inline-flex items-center gap-1"><ArrowLeft size={13} /> Bài trước</span>
                <span className="block font-semibold text-text-primary mt-1">{prev.title}</span>
              </a>
            ) : <span />}
            {next ? (
              <a href={href('powerbi', 'learn', next.slug)} className="rounded-2xl border border-card-border bg-card p-4 hover:border-accent sm:text-right">
                <span className="text-xs text-text-secondary inline-flex items-center gap-1">Bài tiếp theo <ArrowRight size={13} /></span>
                <span className="block font-semibold text-text-primary mt-1">{next.title}</span>
              </a>
            ) : (
              <a href={href('powerbi')} className="rounded-2xl border border-card-border bg-card p-4 hover:border-accent sm:text-right">
                <span className="text-xs text-text-secondary inline-flex items-center gap-1">Hết khóa <ArrowRight size={13} /></span>
                <span className="block font-semibold text-text-primary mt-1">Thử sức với kho bài luyện Power BI</span>
              </a>
            )}
          </nav>

          <div className="mt-8 xl:hidden grid gap-4 sm:grid-cols-2">
            <MyProgress slug={slug} status={status} />
            <QuizSummary slug={slug} quizzes={quizzes} />
          </div>
        </main>

        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-4">
            {toc.length > 0 && (
              <nav aria-label="Mục lục bài" className="text-sm">
                <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-secondary mb-2">Trong bài này</p>
                <ul className="space-y-1">
                  {toc.map((t) => (
                    <li key={t.id}>
                      <a
                        href={`#${t.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToId(t.id);
                        }}
                        className="block text-text-secondary hover:text-accent leading-snug py-0.5"
                      >
                        {t.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <MyProgress slug={slug} status={status} />
            <QuizSummary slug={slug} quizzes={quizzes} />
          </div>
        </aside>
      </div>
      <Footer>
        <p>Nội dung và dữ liệu do mình tự soạn, tham khảo tài liệu Power BI, Power Query trên Microsoft Learn và đề cương PL-300. Ví dụ chạy bằng trình mô phỏng Power Query và DAX trên trình duyệt, không phải engine thật của Power BI.</p>
      </Footer>
    </>
  );
}
