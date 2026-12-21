import { ArrowRight, BookOpen, Code2, ListChecks, NotebookPen, Clock } from 'lucide-react';
import { Header, Footer, ProgressBar } from '../components/ui';
import { TRACKS } from '../tracks';
import { useTrackLog, progressOf } from '../lib/logStore';
import { useProgress, personalProgressOf } from '../lib/progressStore';
import { href } from '../lib/router';
import { formatDate } from '../lib/storage';
import * as sqlStore from '../lib/sql/practiceStore';
import * as daxStore from '../lib/dax/practiceStore';
import * as pbiStore from '../lib/pbi/practiceStore';
import * as pyStore from '../lib/py/practiceStore';
import * as dgStore from '../lib/diagram/practiceStore';

// Each practice track keeps its own progress store (same API).
const STORES = { sql: sqlStore, dax: daxStore, powerbi: pbiStore, python: pyStore, diagram: dgStore };

function ActiveTrackCard({ track }) {
  const { entries, lessons, updatedAt } = useTrackLog(track);
  const p = progressOf(lessons, entries);
  const mp = personalProgressOf(lessons, useProgress(track.id));
  return (
    <a href={href(track.id)} className="bento-card group flex flex-col gap-5 no-underline">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-2">Đang học</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{track.title}</h2>
          <p className="text-text-secondary mt-1">{track.seriesTitle}</p>
        </div>
        <span className="font-display text-4xl font-bold text-accent leading-none">{p.pct}%</span>
      </div>
      <p className="text-text-secondary leading-relaxed">{track.description}</p>
      <div>
        <ProgressBar value={p.pct} />
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm text-text-secondary">
          <span><b className="text-text-primary">{p.done}</b> đã học</span>
          <span><b className="text-text-primary">{p.learning}</b> đang học</span>
          <span><b className="text-text-primary">{p.total}</b> bài</span>
          {updatedAt && <span>Cập nhật {formatDate(updatedAt)}</span>}
        </div>
        {mp.done + mp.learning > 0 && (
          <p className="mt-2 text-sm text-text-secondary">
            Trên máy này bạn đã học <b className="text-text-primary">{mp.done}/{mp.total}</b> bài{mp.learning > 0 && <>, {mp.learning} bài đang học</>}.
          </p>
        )}
      </div>
      <span className="inline-flex items-center gap-2 font-semibold text-accent mt-auto">
        Vào học <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
      </span>
    </a>
  );
}

function PracticeTrackCard({ track }) {
  const store = STORES[track.id];
  const solved = store.solvedCount(store.usePractice(), track.exercises);
  const lessonProgress = store.useLessonProgress();
  const lessons = track.lessons || [];
  const learned = lessons.filter((l) => store.lessonStatusOf(lessonProgress, l.slug) === 'done').length;
  const total = track.exercises.length;
  const pct = Math.round((solved / total) * 100);
  return (
    <div className="bento-card flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-2">Kiến thức + luyện tập</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{track.title}</h2>
          <p className="text-text-secondary mt-1">{track.seriesTitle}</p>
        </div>
        <span className="text-right leading-none">
          <span className="block font-display text-4xl font-bold text-accent">{total}</span>
          <span className="text-xs text-text-secondary">bài luyện</span>
        </span>
      </div>
      <p className="text-text-secondary leading-relaxed">{track.description}</p>
      <div>
        <ProgressBar value={pct} />
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm text-text-secondary">
          <span><b className="text-text-primary">{learned}/{lessons.length}</b> bài lý thuyết đã học</span>
          <span><b className="text-text-primary">{solved}/{total}</b> bài luyện đã giải</span>
          {track.engineNote && <span>{track.engineNote}</span>}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-auto">
        <a href={href(track.id, 'learn')} className="group inline-flex items-center gap-2 font-semibold text-accent">
          Học kiến thức <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
        </a>
        <a href={href(track.id)} className="group inline-flex items-center gap-2 font-semibold text-text-primary hover:text-accent">
          Vào luyện tập <ArrowRight size={17} className="group-hover:translate-x-1 transition-transform" />
        </a>
      </div>
    </div>
  );
}

function SoonTrackCard({ track }) {
  return (
    <div className="bento-card flex flex-col gap-4 opacity-90">
      <div>
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-[var(--secondary)] mb-2 inline-flex items-center gap-1.5">
          <Clock size={13} /> Sắp có
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-primary">{track.title}</h2>
        <p className="text-text-secondary mt-1">{track.seriesTitle}</p>
      </div>
      <p className="text-text-secondary leading-relaxed">{track.description}</p>
    </div>
  );
}

const STEPS = [
  { Icon: BookOpen, title: 'Đọc bài', text: 'Mỗi bài giảng giải khái niệm từ gốc, có ví dụ chạy được (Airflow 3, hoặc SQL chạy ngay trên trang). Đọc tới cuối bài là trang tự ghi nhận đã học trên máy bạn.' },
  { Icon: ListChecks, title: 'Làm quiz', text: 'Câu hỏi trắc nghiệm có giải thích, chấm ngay trên trang, lưu trên máy bạn.' },
  { Icon: Code2, title: 'Làm bài tập', text: 'Bài tập thực hành có lời giải mẫu. Track SQL chấm tự động ngay trên trình duyệt.' },
  { Icon: NotebookPen, title: 'Ghi takeaway', text: 'Sau mỗi bài mình ghi lại điều rút ra và gắn link code thật.' },
];

export default function Hub() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-14 pb-10">
          <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-4">Edward Nguyen · Learning Log</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary max-w-4xl leading-[1.05]">
            Học có hệ thống, ghi lại bằng lời của mình.
          </h1>
          <p className="mt-5 text-lg text-text-primary max-w-3xl">
            Structured study notes from my data engineering journey: full lessons, runnable code, quizzes, exercises, and my own takeaways.
          </p>
          <p className="mt-3 text-text-secondary max-w-3xl leading-relaxed">
            Đây là nơi mình tự học và lưu lại tiến độ. Ai cũng có thể đọc bài, làm quiz và bài tập; tiến độ quiz của bạn chỉ lưu trên trình duyệt của bạn.
          </p>
        </section>

        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 grid gap-6 md:grid-cols-2" aria-label="Các track">
          {TRACKS.map((t) =>
            t.status !== 'active' ? <SoonTrackCard key={t.id} track={t} /> : t.kind === 'practice' ? <PracticeTrackCard key={t.id} track={t} /> : <ActiveTrackCard key={t.id} track={t} />,
          )}
        </section>

        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-16">
          <h2 className="font-display text-2xl font-bold text-text-primary mb-6">Cách học trên trang này</h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title} className="rounded-2xl border border-card-border bg-card p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--tag-bg)] text-accent">
                    <Icon size={19} />
                  </span>
                  <span className="font-mono text-sm text-text-secondary">0{i + 1}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-text-primary">{title}</h3>
                <p className="text-sm text-text-secondary mt-1 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer>
        <p>Nội dung bài học được viết lại để tự học, đi theo các series cộng đồng và tài liệu chính thức; nguồn gốc ghi rõ trong từng track và từng bài.</p>
      </Footer>
    </>
  );
}
