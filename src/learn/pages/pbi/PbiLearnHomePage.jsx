import { ArrowRight, CheckCircle2, Circle, CircleDot, PlayCircle, Clock3, TerminalSquare } from 'lucide-react';
import { Header, Footer, ProgressBar } from '../../components/ui';
import { useLessonProgress, lessonStatusOf, usePractice, statusOf } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { PbiTabs } from './shared';

function LessonStatusIcon({ status }) {
  if (status === 'done') return <CheckCircle2 size={18} style={{ color: 'var(--ok)' }} aria-label="Đã học" />;
  if (status === 'learning') return <CircleDot size={18} style={{ color: 'var(--secondary)' }} aria-label="Đang học" />;
  return <Circle size={18} className="text-text-secondary opacity-50" aria-label="Chưa học" />;
}

export default function PbiLearnHomePage({ track }) {
  const lessons = track.lessons; // ready ones
  const progress = useLessonProgress();
  const practice = usePractice();
  const done = lessons.filter((l) => lessonStatusOf(progress, l.slug) === 'done').length;
  const nextLesson = lessons.find((l) => lessonStatusOf(progress, l.slug) !== 'done') || lessons[0];
  const started = Object.keys(progress).length > 0;
  const numberOf = Object.fromEntries(track.allLessons.map((l, i) => [l.slug, String(i + 1).padStart(2, '0')]));

  return (
    <>
      <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: 'Kiến thức' }]} />
      <PbiTabs active="learn" />
      <main className="flex-1">
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-12 pb-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-3">
              Power BI · {track.allLessons.length} bài theo lộ trình · {lessons.length} bài đã mở · {track.exercises.length} bài luyện
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary leading-[1.05]">Power BI ngoài DAX</h1>
            <p className="mt-4 text-lg text-text-primary max-w-3xl">
              Từ tệp thô tới báo cáo được chia sẻ: lấy và làm sạch dữ liệu bằng Power Query, dựng mô hình, bảo mật, trình bày và vận hành trên Power BI Service. Phần DAX nằm ở <a className="text-accent hover:underline" href={href('dax', 'learn')}>khóa DAX</a> riêng.
            </p>
            <p className="mt-3 text-text-secondary max-w-3xl">
              Mọi thao tác làm trên trình mô phỏng chạy ngay trong trình duyệt, không cần cài gì: Power Query với ribbon, Applied Steps và code M; Model view kéo thả quan hệ, Sort by column, Mark as date table, role và View as; trang báo cáo với visual, slicer, lọc chéo, drill, định dạng có điều kiện và Analytics pane.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={href('powerbi', 'learn', nextLesson.slug)} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
                <PlayCircle size={17} /> {started ? `Học tiếp: ${nextLesson.title}` : 'Bắt đầu từ bài đầu tiên'}
              </a>
              <a href={href('powerbi', 'playground')} className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent">
                <TerminalSquare size={16} /> Mở trình mô phỏng
              </a>
              <a href={href('powerbi')} className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent">
                Vào kho bài luyện <ArrowRight size={16} />
              </a>
            </div>
          </div>

          <aside className="rounded-2xl border border-card-border bg-card p-5">
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Của bạn (máy này)</p>
            <p className="mt-2 font-display text-4xl font-bold text-text-primary">
              {done}<span className="text-text-secondary text-2xl">/{lessons.length}</span>
            </p>
            <p className="text-sm text-text-secondary">bài đã học</p>
            <ProgressBar value={Math.round((done / lessons.length) * 100)} className="mt-3" />
            <ul className="mt-4 space-y-2">
              {track.parts.map((part) => {
                const list = track.allLessons.filter((l) => l.part === part.id);
                const d = list.filter((l) => lessonStatusOf(progress, l.slug) === 'done').length;
                return (
                  <li key={part.id} className="flex items-center gap-3 text-sm">
                    <span className={`w-32 font-semibold truncate ${part.ready ? 'text-text-primary' : 'text-text-secondary'}`}>{part.label}</span>
                    {part.ready ? (
                      <>
                        <span className="flex-1 h-1.5 rounded-full bg-[var(--surface-low)] overflow-hidden">
                          <span className="block h-full rounded-full bg-accent" style={{ width: `${(d / list.length) * 100}%` }} />
                        </span>
                        <span className="tabular-nums text-text-secondary w-12 text-right">{d}/{list.length}</span>
                      </>
                    ) : (
                      <span className="flex-1 text-xs text-text-secondary text-right">sắp có</span>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-text-secondary">Đọc tới cuối bài là trang tự ghi nhận đã học. Chỉ lưu trên trình duyệt này.</p>
          </aside>
        </section>

        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-10">
          {track.parts.map((part, pi) => {
            const list = track.allLessons.filter((l) => l.part === part.id);
            const slugs = new Set(list.flatMap((l) => l.practice));
            const pool = track.exercises.filter((e) => slugs.has(e.slug));
            const solved = pool.filter((e) => statusOf(practice, e.slug) === 'solved').length;
            return (
              <section key={part.id} aria-labelledby={`part-${part.id}`}>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                  <div>
                    <p className={`text-xs font-mono font-bold uppercase tracking-widest ${part.ready ? 'text-accent' : 'text-text-secondary'}`}>
                      Phần {pi + 1}{!part.ready && ' · sắp có'}
                    </p>
                    <h2 id={`part-${part.id}`} className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{part.label}</h2>
                    <p className="text-text-secondary mt-1 max-w-3xl">{part.goal}</p>
                  </div>
                  {pool.length > 0 && (
                    <a href={href('powerbi')} className="text-sm text-text-secondary hover:text-accent">
                      Bài luyện tương ứng: đã giải {solved}/{pool.length}
                    </a>
                  )}
                </div>
                <ol className="grid gap-3 md:grid-cols-2">
                  {list.map((l) => {
                    const n = numberOf[l.slug];
                    if (!part.ready) {
                      return (
                        <li key={l.slug} className="h-full flex gap-3 rounded-2xl border border-dashed border-card-border p-4 opacity-75">
                          <span className="pt-0.5"><Clock3 size={18} className="text-text-secondary" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="font-mono text-xs text-text-secondary">{n}</span>
                              <span className="font-semibold text-text-primary">{l.title}</span>
                            </span>
                            <span className="block text-sm text-text-secondary mt-1 leading-relaxed">{l.summary}</span>
                          </span>
                        </li>
                      );
                    }
                    const st = lessonStatusOf(progress, l.slug);
                    return (
                      <li key={l.slug}>
                        <a href={href('powerbi', 'learn', l.slug)} className="h-full flex gap-3 rounded-2xl border border-card-border bg-card p-4 hover:border-accent transition-colors">
                          <span className="pt-0.5"><LessonStatusIcon status={st} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="font-mono text-xs text-text-secondary">{n}</span>
                              <span className="font-semibold text-text-primary">{l.title}</span>
                            </span>
                            <span className="block text-sm text-text-secondary mt-1 leading-relaxed">{l.summary}</span>
                            {l.practice.length > 0 && <span className="block text-xs text-text-secondary mt-2 font-mono">{l.practice.length} bài luyện liên quan</span>}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </main>
      <Footer>
        <p>Nội dung, dữ liệu và trình mô phỏng do mình tự soạn. Lộ trình tham khảo <a className="underline" href="https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300" target="_blank" rel="noopener noreferrer">đề cương PL-300</a> và tài liệu <a className="underline" href="https://learn.microsoft.com/en-us/power-query/" target="_blank" rel="noopener noreferrer">Power Query</a> của Microsoft.</p>
      </Footer>
    </>
  );
}
