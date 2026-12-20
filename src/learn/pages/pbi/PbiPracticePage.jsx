import { useMemo, useState } from 'react';
import { Search, Shuffle, TerminalSquare, RotateCcw, Cpu, BookOpen, ShieldAlert, FileSpreadsheet } from 'lucide-react';
import { Header, Footer, ProgressBar } from '../../components/ui';
import { usePractice, practiceActions, statusOf, solvedCount } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { LEVELS } from '../../tracks/powerbi/exercises';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { LEVEL_META } from '../sql/levels';
import { PbiTabs } from './shared';

const STATUS_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'todo', label: 'Chưa làm' },
  { id: 'attempted', label: 'Đã thử' },
  { id: 'solved', label: 'Đã giải' },
];

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 min-h-9 text-sm font-semibold transition-colors ${
        active ? 'border-accent bg-[var(--tag-bg)] text-accent' : 'border-card-border text-text-secondary hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}

export default function PbiPracticePage({ track }) {
  const exercises = track.exercises;
  const practice = usePractice();
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [status, setStatus] = useState('all');
  const [skill, setSkill] = useState(null);
  const [allSkills, setAllSkills] = useState(false);

  const skills = useMemo(() => {
    const count = {};
    for (const e of exercises) for (const s of e.skills) count[s] = (count[s] || 0) + 1;
    return Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [exercises]);

  const numbered = useMemo(() => exercises.map((e, i) => ({ ...e, n: i + 1 })), [exercises]);
  const q = query.trim().toLowerCase();
  const visible = numbered.filter(
    (e) =>
      (level === 'all' || e.level === level) &&
      (status === 'all' || statusOf(practice, e.slug) === status) &&
      (!skill || e.skills.includes(skill)) &&
      (!q || e.title.toLowerCase().includes(q) || e.skills.some((s) => s.toLowerCase().includes(q))),
  );

  const solved = solvedCount(practice, exercises);
  const pct = Math.round((solved / exercises.length) * 100);

  const randomUnsolved = () => {
    const pool = visible.filter((e) => statusOf(practice, e.slug) !== 'solved');
    const list = pool.length ? pool : visible.length ? visible : numbered;
    const pick = list[Math.floor(Math.random() * list.length)];
    window.location.hash = href('powerbi', pick.slug);
  };

  const reset = () => {
    if (window.confirm('Xóa toàn bộ tiến độ luyện Power BI trên trình duyệt này?')) practiceActions.reset();
  };

  return (
    <>
      <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: 'Luyện tập' }]} />
      <PbiTabs active="practice" />
      <main className="flex-1">
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-12 pb-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-accent mb-3">Power Query · mô hình · RLS · báo cáo · {exercises.length} bài chấm tự động</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-text-primary leading-[1.05]">Luyện tập Power BI</h1>
            <p className="mt-4 text-lg text-text-primary max-w-3xl">
              Làm sạch các tệp thô của một cửa hàng bán lẻ bằng trình mô phỏng Power Query, dựng mô hình trong Model view (quan hệ, bảng Date, row-level security) và làm báo cáo trên trang báo cáo mini: chọn visual, định dạng, tương tác, thống kê. Bấm Nộp bài là chấm ngay, bám theo đề cương PL-300.
            </p>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2 text-sm text-text-secondary max-w-3xl">
              <li className="flex gap-2"><Cpu size={16} className="text-accent shrink-0 mt-0.5" /> Thao tác bằng ribbon, Applied Steps và thanh công thức như Power BI Desktop, mọi bước sinh ra code M thật.</li>
              <li className="flex gap-2"><FileSpreadsheet size={16} className="text-accent shrink-0 mt-0.5" /> 8 tệp CSV và Excel cố ý bẩn: ngày kiểu Việt Nam, dòng trùng, chữ gõ tay, báo cáo có dòng tổng.</li>
              <li className="flex gap-2 sm:col-span-2"><ShieldAlert size={16} className="text-accent shrink-0 mt-0.5" /> Chạy bằng trình mô phỏng M tự viết bằng JavaScript, hỗ trợ các hàm Table, Text, List, Date thường dùng. Không phải engine thật, nên vài trường hợp hiếm có thể khác.</li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={randomUnsolved} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
                <Shuffle size={16} /> Bài ngẫu nhiên chưa giải
              </button>
              <a href={href('powerbi', 'learn')} className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent">
                <BookOpen size={16} /> Học kiến thức trước
              </a>
              <a href={href('powerbi', 'playground')} className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent">
                <TerminalSquare size={16} /> Trình mô phỏng
              </a>
            </div>
          </div>

          <aside className="rounded-2xl border border-card-border bg-card p-5">
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Của bạn (máy này)</p>
            <p className="mt-2 font-display text-4xl font-bold text-text-primary">
              {solved}<span className="text-text-secondary text-2xl">/{exercises.length}</span>
            </p>
            <ProgressBar value={pct} className="mt-3" />
            <ul className="mt-4 space-y-2">
              {LEVELS.map((l) => {
                const all = exercises.filter((e) => e.level === l.id);
                const done = all.filter((e) => statusOf(practice, e.slug) === 'solved').length;
                return (
                  <li key={l.id} className="flex items-center gap-3 text-sm">
                    <span className="w-24 font-semibold" style={{ color: LEVEL_META[l.id].color }}>{l.label}</span>
                    <span className="flex-1 h-1.5 rounded-full bg-[var(--surface-low)] overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${(done / all.length) * 100}%`, background: LEVEL_META[l.id].color }} />
                    </span>
                    <span className="tabular-nums text-text-secondary w-12 text-right">{done}/{all.length}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-text-secondary">Chỉ lưu trên trình duyệt này.</p>
            {Object.keys(practice).length > 0 && (
              <button type="button" onClick={reset} className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-accent min-h-8">
                <RotateCcw size={12} /> Xóa tiến độ
              </button>
            )}
          </aside>
        </section>

        <section className="max-w-[1400px] mx-auto px-4 sm:px-6" aria-label="Danh sách bài">
          <div className="space-y-3 mb-5">
            <div className="relative max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên bài hoặc thao tác (Unpivot, Merge...)"
                className="learn-input pl-9"
                aria-label="Tìm bài"
              />
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Độ khó">
              <Chip active={level === 'all'} onClick={() => setLevel('all')}>Mọi độ khó <span className="opacity-70">{exercises.length}</span></Chip>
              {LEVELS.map((l) => (
                <Chip key={l.id} active={level === l.id} onClick={() => setLevel(l.id)}>
                  <span className="status-dot" style={{ background: LEVEL_META[l.id].color }} /> {l.label}{' '}
                  <span className="opacity-70">{exercises.filter((e) => e.level === l.id).length}</span>
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-2" aria-label="Trạng thái">
              {STATUS_FILTERS.map((s) => (
                <Chip key={s.id} active={status === s.id} onClick={() => setStatus(s.id)}>{s.label}</Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 items-center" aria-label="Kỹ năng">
              <span className="text-xs text-text-secondary mr-1">Kỹ năng:</span>
              {(allSkills ? skills : skills.slice(0, 12)).map(([s, c]) => (
                <SkillTag key={s} active={skill === s} onClick={() => setSkill(skill === s ? null : s)}>
                  {s} <span className="opacity-60 ml-1">{c}</span>
                </SkillTag>
              ))}
              {skills.length > 12 && (
                <button type="button" onClick={() => setAllSkills((v) => !v)} className="text-xs font-semibold text-accent hover:underline min-h-7 px-1">
                  {allSkills ? 'Thu gọn' : `Xem thêm ${skills.length - 12}`}
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-text-secondary mb-2">{visible.length} bài</p>
          <ol className="rounded-2xl border border-card-border bg-card divide-y divide-[var(--card-border)] overflow-hidden">
            {visible.map((e) => {
              const st = statusOf(practice, e.slug);
              return (
                <li key={e.slug}>
                  <a href={href('powerbi', e.slug)} className="flex items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-[var(--surface-low)] transition-colors">
                    <PracticeStatusIcon status={st} />
                    <span className="font-mono text-xs text-text-secondary w-6 text-right shrink-0">{e.n}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-text-primary truncate">{e.title}</span>
                      <span className="flex flex-wrap gap-x-2 text-xs text-text-secondary font-mono mt-0.5">
                        {e.skills.slice(0, 3).map((s) => <span key={s}>{s}</span>)}
                      </span>
                    </span>
                                        <LevelBadge level={e.level} small />
                  </a>
                </li>
              );
            })}
            {visible.length === 0 && <li className="px-4 py-8 text-center text-text-secondary">Không có bài nào khớp bộ lọc.</li>}
          </ol>
        </section>
      </main>
      <Footer>
        <p>Bài luyện, dữ liệu và trình mô phỏng do mình tự soạn. Chủ đề bám theo tài liệu Power BI, Power Query trên Microsoft Learn và đề cương PL-300.</p>
      </Footer>
    </>
  );
}
