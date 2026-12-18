import { ArrowRight, CheckCircle2, Circle, CircleDot, PlayCircle } from 'lucide-react';
import { Header, Footer, ProgressBar } from '../../components/ui';
import { useLessonProgress, lessonStatusOf, usePractice, statusOf } from '../../lib/dax/practiceStore';
import { href } from '../../lib/router';
import { DaxTabs } from './shared';
import { COURSE_META } from '../sql/levels';

function LessonStatusIcon({ status }) {
  if (status === 'done') return <CheckCircle2 size={18} style={{ color: 'var(--ok)' }} aria-label="Đã học" />;
  if (status === 'learning') return <CircleDot size={18} style={{ color: 'var(--secondary)' }} aria-label="Đang học" />;
  return <Circle size={18} className="text-text-secondary opacity-50" aria-label="Chưa học" />;
}

export default function DaxLearnHomePage({ track }) {
  const lessons = track.lessons;
  const progress = useLessonProgress();
  const practice = usePractice();
  const done = lessons.filter((l) => lessonStatusOf(progress, l.slug) === 'done').length;
  const nextLesson = lessons.find((l) => lessonStatusOf(progress, l.slug) !== 'done') || lessons[0];
  const started = Object.keys(progress).length > 0;

  return (
    <>
      <Header crumbs={[{ label: 'DAX', to: href('dax') }, { label: 'Kiến thức' }]} />
      <DaxTabs active="learn" />
      <main className="flex-1">
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-12 pb-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-3">DAX · {lessons.length} bài ngắn · {track.exercises.length} bài luyện</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary leading-[1.05]">Kiến thức DAX</h1>
            <p className="mt-4 text-lg text-text-primary max-w-3xl">
              Lộ trình bám theo phần Model the data của đề PL-300 và tài liệu DAX trên Microsoft Learn. Lý thuyết được giữ ngắn: mỗi bài chỉ nêu ý chính, có ví dụ sửa và chạy được ngay, vài câu hỏi nhanh, rồi dẫn thẳng sang bài luyện chấm tự động.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={href('dax', 'learn', nextLesson.slug)} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
                <PlayCircle size={17} /> {started ? `Học tiếp: ${nextLesson.title}` : 'Bắt đầu từ bài đầu tiên'}
              </a>
              <a href={href('dax')} className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent">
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
              {track.courseLevels.map((lv) => {
                const list = lessons.filter((l) => l.level === lv.id);
                const d = list.filter((l) => lessonStatusOf(progress, l.slug) === 'done').length;
                const meta = COURSE_META[lv.id];
                return (
                  <li key={lv.id} className="flex items-center gap-3 text-sm">
                    <span className="w-24 font-semibold" style={{ color: meta.color }}>{meta.label}</span>
                    <span className="flex-1 h-1.5 rounded-full bg-[var(--surface-low)] overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${(d / list.length) * 100}%`, background: meta.color }} />
                    </span>
                    <span className="tabular-nums text-text-secondary w-12 text-right">{d}/{list.length}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-text-secondary">Đọc tới cuối bài là trang tự ghi nhận đã học. Chỉ lưu trên trình duyệt này.</p>
          </aside>
        </section>

        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 space-y-10">
          {track.courseLevels.map((lv, li) => {
            const meta = COURSE_META[lv.id];
            const list = lessons.filter((l) => l.level === lv.id);
            const pool = track.exercises.filter((e) => lv.practice.includes(e.level));
            const solved = pool.filter((e) => statusOf(practice, e.slug) === 'solved').length;
            const offset = lessons.findIndex((l) => l.level === lv.id);
            return (
              <section key={lv.id} aria-labelledby={`lv-${lv.id}`}>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                  <div>
                    <p className="text-xs font-mono font-bold uppercase tracking-widest" style={{ color: meta.color }}>Cấp {li + 1}</p>
                    <h2 id={`lv-${lv.id}`} className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{meta.label}</h2>
                    <p className="text-text-secondary mt-1 max-w-3xl">{lv.goal}</p>
                  </div>
                  <a href={href('dax')} className="text-sm text-text-secondary hover:text-accent">
                    Luyện tương ứng: <b style={{ color: meta.color }}>{meta.practice}</b> · đã giải {solved}/{pool.length}
                  </a>
                </div>
                <ol className="grid gap-3 md:grid-cols-2">
                  {list.map((l, i) => {
                    const st = lessonStatusOf(progress, l.slug);
                    return (
                      <li key={l.slug}>
                        <a
                          href={href('dax', 'learn', l.slug)}
                          className="h-full flex gap-3 rounded-2xl border border-card-border bg-card p-4 hover:border-accent transition-colors"
                        >
                          <span className="pt-0.5"><LessonStatusIcon status={st} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline gap-2">
                              <span className="font-mono text-xs text-text-secondary">{String(offset + i + 1).padStart(2, '0')}</span>
                              <span className="font-semibold text-text-primary">{l.title}</span>
                            </span>
                            <span className="block text-sm text-text-secondary mt-1 leading-relaxed">{l.summary}</span>
                            <span className="block text-xs text-text-secondary mt-2 font-mono">{l.practice.length} bài luyện liên quan</span>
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
        <p>Nội dung và mô hình do mình tự soạn. Lộ trình tham khảo <a className="underline" href="https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300" target="_blank" rel="noopener noreferrer">đề cương PL-300</a> và <a className="underline" href="https://learn.microsoft.com/en-us/dax/" target="_blank" rel="noopener noreferrer">tài liệu DAX của Microsoft</a>.</p>
      </Footer>
    </>
  );
}
