import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Send, RotateCcw, Lightbulb, Eye, CheckCircle2, XCircle, BookOpen, FileText, Table2 } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import PqEditor from '../../components/pq/PqEditor';
import { MiniTable, ErrorBox } from '../../components/pq/DataGrid';
import { FILES } from '../../tracks/powerbi/files';
import { startQueries, solutionQueries, filesOf } from '../../lib/pbi/exercise';
import { grade, runResult } from '../../lib/pq/grade';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { PbiTabs, FilesPanel } from './shared';

function Verdict({ verdict, next }) {
  if (!verdict) return null;
  const ok = verdict.ok;
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: ok ? 'var(--ok)' : 'var(--bad)', background: ok ? 'var(--ok-bg)' : 'var(--bad-bg)' }} role="status">
      <p className="font-bold flex items-center gap-2" style={{ color: ok ? 'var(--ok)' : 'var(--bad)' }}>
        {ok ? <CheckCircle2 size={19} /> : <XCircle size={19} />} {ok ? 'Chính xác!' : 'Chưa đúng'}
      </p>
      <p className="text-sm text-text-primary mt-1">{verdict.message}</p>
      {!ok && <p className="text-xs text-text-secondary mt-2">So với tab "Kết quả mong đợi" ở trên. Query được chấm phải tên đúng như đề.</p>}
      {ok && next && (
        <a href={href('powerbi', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          Bài tiếp theo: {next.title} <ArrowRight size={15} />
        </a>
      )}
    </div>
  );
}

function Tab({ active, onClick, children }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 min-h-10 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
        active ? 'border-accent text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}

export default function PbiExercisePage({ track, slug }) {
  const exercises = track.exercises;
  const idx = exercises.findIndex((e) => e.slug === slug);
  const ex = exercises[idx];
  if (!ex) {
    return (
      <>
        <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài luyện này.</p>
          <a href={href('powerbi')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về danh sách bài</a>
        </main>
      </>
    );
  }
  return <Exercise key={ex.slug} track={track} ex={ex} idx={idx} />;
}

function Exercise({ track, ex, idx }) {
  const exercises = track.exercises;
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];
  const practice = usePractice();
  const start = useMemo(() => startQueries(ex, FILES), [ex]);
  const solution = useMemo(() => solutionQueries(ex, FILES), [ex]);
  const expected = useMemo(() => runResult(solution, FILES, ex.target), [solution, ex.target]);
  const [queries, setQueries] = useState(() => loadCode(ex.slug) ?? start);
  const [editorKey, setEditorKey] = useState(0);
  const [verdict, setVerdict] = useState(null);
  const [tab, setTab] = useState('expected');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const saveTimer = useRef(null);

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;
  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug));
  const files = filesOf(ex);

  const onQueries = (qs) => {
    setQueries(qs);
    setVerdict(null);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, qs), 400);
  };

  const submit = () => {
    saveCode(ex.slug, queries);
    const r = grade(queries, FILES, ex, solution);
    setVerdict(r);
    practiceActions.attempt(ex.slug, r.ok);
  };

  const reset = () => {
    if (!window.confirm('Đưa các query về trạng thái ban đầu của bài? Mọi bước bạn đã làm sẽ mất.')) return;
    setQueries(start);
    saveCode(ex.slug, null);
    setVerdict(null);
    setEditorKey((k) => k + 1);
  };

  // solution queries that the learner has to write or change
  const changed = solution.filter((q) => start.find((s) => s.name === q.name)?.code !== q.code);

  return (
    <>
      <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: `${idx + 1}. ${ex.title}` }]} />
      <PbiTabs active="practice" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start">
          <section aria-label="Đề bài" className="min-w-0 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <LevelBadge level={ex.level} />
                <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                  <PracticeStatusIcon status={status} size={15} />
                  {status === 'solved' ? 'Đã giải trên máy này' : status === 'attempted' ? `Đã thử ${practice[ex.slug].attempts} lần` : 'Chưa làm'}
                </span>
                <span className="text-xs text-text-secondary ml-auto">Bài {idx + 1}/{exercises.length}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-primary leading-tight">{ex.title}</h1>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {ex.skills.map((s) => <SkillTag key={s}>{s}</SkillTag>)}
              </div>
              {lessonsFor.length > 0 && (
                <p className="mt-3 text-sm text-text-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
                  <BookOpen size={15} className="text-accent" /> Ôn:
                  {lessonsFor.map((l) => (
                    <a key={l.slug} href={href('powerbi', 'learn', l.slug)} className="text-accent hover:underline">{l.title}</a>
                  ))}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-card-border bg-card p-5">
              <Markdown source={ex.prompt} compact />
              <p className="mt-3 text-sm text-text-secondary">
                Query được chấm: <b className="font-mono text-text-primary">{ex.target}</b>
                {ex.checkTypes ? ' · có kiểm tra kiểu dữ liệu' : ''}
                {ex.ordered ? ' · có kiểm tra thứ tự dòng' : ''}
              </p>
            </div>
          </section>

          <section aria-label="Thông tin thêm" className="min-w-0 rounded-2xl border border-card-border bg-card p-4">
            <div role="tablist" className="flex gap-1 border-b border-card-border mb-3 overflow-x-auto">
              <Tab active={tab === 'expected'} onClick={() => setTab('expected')}><Table2 size={14} /> Kết quả mong đợi</Tab>
              <Tab active={tab === 'files'} onClick={() => setTab('files')}><FileText size={14} /> Tệp dùng</Tab>
              <Tab active={tab === 'hints'} onClick={() => setTab('hints')}><Lightbulb size={14} /> Gợi ý</Tab>
              <Tab active={tab === 'solution'} onClick={() => setTab('solution')}><Eye size={14} /> Lời giải</Tab>
            </div>
            <div role="tabpanel">
              {tab === 'expected' &&
                (expected.error ? (
                  <ErrorBox text={expected.error} />
                ) : (
                  <MiniTable table={expected.table} max={60} caption={`Query ${ex.target} cần ra đúng như thế này.`} />
                ))}
              {tab === 'files' && (files.length ? <FilesPanel only={files} /> : <p className="text-sm text-text-secondary">Bài này không dùng tệp nào.</p>)}
              {tab === 'hints' && (
                <div>
                  {hints > 0 && (
                    <ol className="space-y-2 list-decimal pl-5 text-text-primary">
                      {ex.hints.slice(0, hints).map((h, i) => (
                        <li key={i}><Markdown source={h} compact /></li>
                      ))}
                    </ol>
                  )}
                  {hints < ex.hints.length ? (
                    <button type="button" onClick={() => setHints((h) => h + 1)} className="mt-2 text-sm font-semibold text-accent hover:underline min-h-9">
                      Hiện gợi ý {hints + 1}/{ex.hints.length}
                    </button>
                  ) : (
                    <p className="mt-2 text-xs text-text-secondary">Đã hiện hết gợi ý.</p>
                  )}
                </div>
              )}
              {tab === 'solution' &&
                (showSolution ? (
                  <div className="space-y-3">
                    {changed.map((q) => <CodeBlock key={q.name} code={q.code} lang="m" title={`Query ${q.name}`} />)}
                    <Markdown source={ex.explain} compact />
                    <p className="text-xs text-text-secondary">Đây là một cách làm; cách khác cho cùng bảng kết quả vẫn được chấm đúng. Tên bước không ảnh hưởng tới điểm.</p>
                  </div>
                ) : tried || confirmSolution ? (
                  <button type="button" onClick={() => setShowSolution(true)} className="text-sm font-semibold text-accent hover:underline min-h-9">Xem lời giải</button>
                ) : (
                  <div>
                    <p className="text-sm text-text-secondary">Thử tự làm và nộp ít nhất một lần trước nhé, sẽ nhớ lâu hơn nhiều.</p>
                    <button type="button" onClick={() => setConfirmSolution(true)} className="mt-2 text-sm font-semibold text-text-secondary hover:text-accent hover:underline min-h-9">
                      Mình vẫn muốn xem
                    </button>
                  </div>
                ))}
            </div>
          </section>
        </div>

        <section aria-label="Trình mô phỏng Power Query" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={submit} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
              <Send size={16} /> Nộp bài
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11">
              <RotateCcw size={14} /> Làm lại từ đầu
            </button>
            <span className="text-xs text-text-secondary ml-auto">Các bước được lưu tự động trên trình duyệt này.</span>
          </div>
          <Verdict verdict={verdict} next={verdict?.ok ? next : null} />
          <PqEditor
            key={editorKey}
            queries={queries}
            onChange={onQueries}
            files={FILES}
            sourceFiles={Object.keys(FILES)}
            protectedNames={[ex.target]}
            initialQuery={queries.some((q) => q.name === ex.target) ? ex.target : queries[0]?.name}
            height={660}
          />
        </section>

        <nav className="flex justify-between gap-3 text-sm" aria-label="Chuyển bài">
          {prev ? (
            <a href={href('powerbi', prev.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-10">
              <ArrowLeft size={15} /> {prev.title}
            </a>
          ) : <span />}
          {next && (
            <a href={href('powerbi', next.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent text-right min-h-10">
              {next.title} <ArrowRight size={15} />
            </a>
          )}
        </nav>
      </main>
      <Footer>
        <p>Bài luyện, dữ liệu và trình mô phỏng do mình tự soạn. Power Query chạy bằng trình mô phỏng JavaScript ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
