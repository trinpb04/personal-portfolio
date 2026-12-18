import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, Send, RotateCcw, Lightbulb, Eye, CheckCircle2, XCircle, Loader2, Database, BookOpen, LayoutGrid } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import SqlEditor from '../../components/sql/SqlEditor';
import DaxOutput, { VisualSpec } from '../../components/dax/DaxResult';
import { daxRunExercise, daxExpected, daxSubmit, daxErrorText, preloadDax } from '../../lib/dax/client';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/dax/practiceStore';
import { starterFor, KIND_LABEL } from '../../tracks/dax/exercises';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { DaxTabs, ModelPanel } from './shared';

const DOCS = 'https://learn.microsoft.com/en-us/dax/';
const docUrl = (fn) => `${DOCS}${fn}-function-dax`;

function Verdict({ verdict, next }) {
  if (!verdict) return null;
  if (verdict.ok) {
    return (
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--ok)', background: 'var(--ok-bg)' }} role="status">
        <p className="font-bold flex items-center gap-2" style={{ color: 'var(--ok)' }}>
          <CheckCircle2 size={19} /> Chính xác!
        </p>
        <p className="text-sm text-text-primary mt-1">Mọi ô đều khớp với đáp án. Xem phần giải thích bên trái để so cách làm.</p>
        {verdict.nameWarning && <p className="text-sm text-text-secondary mt-1">Lưu ý: {verdict.nameWarning}</p>}
        {next && (
          <a href={href('dax', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
            Bài tiếp theo: {next.title} <ArrowRight size={15} />
          </a>
        )}
      </div>
    );
  }
  return (
    <div className="rounded-xl border p-4" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)' }} role="status">
      <p className="font-bold flex items-center gap-2" style={{ color: 'var(--bad)' }}>
        <XCircle size={19} /> Chưa đúng
      </p>
      <p className="text-sm text-text-primary mt-1">{verdict.detail}</p>
      {verdict.got && (
        <div className="mt-2 text-xs font-mono space-y-1 overflow-x-auto">
          <p><span className="text-text-secondary">Của bạn: </span><span className="text-text-primary">{JSON.stringify(verdict.got)}</span></p>
          <p><span className="text-text-secondary">Đáp án:  </span><span className="text-text-primary">{JSON.stringify(verdict.want)}</span></p>
        </div>
      )}
      <p className="text-xs text-text-secondary mt-2">Mở tab "Kết quả mong đợi" để so sánh.</p>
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
      className={`px-3 min-h-10 text-sm font-semibold border-b-2 -mb-px transition-colors ${
        active ? 'border-accent text-text-primary' : 'border-transparent text-text-secondary hover:text-text-primary'
      }`}
    >
      {children}
    </button>
  );
}

function TaskBox({ ex }) {
  if (ex.kind === 'measure') {
    return (
      <div className="rounded-2xl border border-card-border bg-card p-5">
        <h2 className="font-display font-bold text-lg text-text-primary flex items-center gap-2">
          <LayoutGrid size={17} className="text-accent" /> Visual dùng để chấm
        </h2>
        <p className="mt-1 mb-3 text-sm text-text-secondary">
          Measure <b className="text-text-primary">[{ex.measure}]</b> được đặt vào một ma trận như dưới đây. Mọi ô (kể cả tổng phụ và dòng Tổng) phải khớp với đáp án.
        </p>
        <VisualSpec visual={ex.visual} />
      </div>
    );
  }
  if (ex.kind === 'column') {
    return (
      <div className="rounded-2xl border border-card-border bg-card p-5 text-sm text-text-secondary">
        Viết cột tính toán <b className="font-mono text-text-primary">{ex.column.table}[{ex.column.name}]</b>. Giá trị trên <b className="text-text-primary">mọi dòng</b> của bảng {ex.column.table} được so với đáp án.
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-card-border bg-card p-5 text-sm text-text-secondary">
      Viết một truy vấn bắt đầu bằng <b className="font-mono text-text-primary">EVALUATE</b>. {ex.ordered ? 'Thứ tự dòng được chấm theo ORDER BY của đề.' : 'Thứ tự dòng không ảnh hưởng tới kết quả chấm.'} Thứ tự cột cần đúng như đề.
    </div>
  );
}

export default function DaxExercisePage({ track, slug }) {
  const exercises = track.exercises;
  const idx = exercises.findIndex((e) => e.slug === slug);
  const ex = exercises[idx];
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];

  const practice = usePractice();
  const [code, setCode] = useState(() => (ex ? loadCode(ex.slug) ?? starterFor(ex) : ''));
  const [busy, setBusy] = useState('');
  const [output, setOutput] = useState(null); // { result } | { error }
  const [verdict, setVerdict] = useState(null);
  const [expected, setExpected] = useState(null);
  const [tab, setTab] = useState('result');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const saveTimer = useRef(null);

  const [loadedFor, setLoadedFor] = useState(slug);
  if (ex && loadedFor !== slug) {
    setLoadedFor(slug);
    setCode(loadCode(ex.slug) ?? starterFor(ex));
    setOutput(null);
    setVerdict(null);
    setExpected(null);
    setTab('result');
    setHints(0);
    setShowSolution(false);
    setConfirmSolution(false);
  }

  useEffect(() => {
    preloadDax();
  }, []);

  if (!ex) {
    return (
      <>
        <Header crumbs={[{ label: 'DAX', to: href('dax') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài luyện này.</p>
          <a href={href('dax')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về danh sách bài</a>
        </main>
      </>
    );
  }

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;

  const onCode = (v) => {
    setCode(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, v), 400);
  };

  const run = async () => {
    if (busy) return;
    setBusy('run');
    setVerdict(null);
    setTab('result');
    try {
      setOutput({ result: await daxRunExercise(ex, code) });
    } catch (e) {
      setOutput({ error: daxErrorText(e) });
    } finally {
      setBusy('');
    }
  };

  const submit = async () => {
    if (busy) return;
    setBusy('submit');
    setTab('result');
    saveCode(ex.slug, code);
    try {
      const r = await daxSubmit(ex, code);
      setExpected(r.want);
      if (r.error) {
        setOutput({ error: r.error });
        setVerdict({ ok: false, detail: 'Công thức bị lỗi nên chưa chấm được. Sửa lỗi rồi nộp lại.' });
        practiceActions.attempt(ex.slug, false);
        return;
      }
      setOutput({ result: r.user });
      setVerdict(r.verdict);
      practiceActions.attempt(ex.slug, r.verdict.ok);
    } catch (e) {
      setOutput({ error: daxErrorText(e) });
    } finally {
      setBusy('');
    }
  };

  const openExpected = async () => {
    setTab('expected');
    if (!expected) {
      try {
        setExpected(await daxExpected(ex));
      } catch (e) {
        setExpected({ error: daxErrorText(e) });
      }
    }
  };

  const resetCode = () => {
    setCode(starterFor(ex));
    saveCode(ex.slug, null);
  };

  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug)).slice(0, 2);
  const focus = ex.kind === 'column' ? [ex.column.table] : [];

  return (
    <>
      <Header crumbs={[{ label: 'DAX', to: href('dax') }, { label: `${idx + 1}. ${ex.title}` }]} />
      <DaxTabs active="practice" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* ---------------- problem ---------------- */}
          <section aria-label="Đề bài" className="min-w-0 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <LevelBadge level={ex.level} />
                <span className="inline-flex items-center rounded-full border border-card-border bg-card px-2.5 py-1 text-xs font-semibold text-text-secondary">{KIND_LABEL[ex.kind]}</span>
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
              {(lessonsFor.length > 0 || ex.docs?.length > 0) && (
                <p className="mt-3 text-sm text-text-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
                  <BookOpen size={15} className="text-accent" /> Ôn:
                  {lessonsFor.map((l) => (
                    <a key={l.slug} href={href('dax', 'learn', l.slug)} className="text-accent hover:underline">{l.title}</a>
                  ))}
                  {ex.docs?.map((d) => (
                    <a key={d} href={docUrl(d)} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-text-secondary hover:text-accent underline decoration-dotted">
                      {d.toUpperCase()}
                    </a>
                  ))}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-card-border bg-card p-5">
              <div className="prose-lesson prose-compact">
                <Markdown source={ex.prompt} compact />
              </div>
            </div>

            <TaskBox ex={ex} />

            <div className="rounded-2xl border border-card-border bg-card p-5">
              <h2 className="font-display font-bold text-lg text-text-primary flex items-center gap-2">
                <Lightbulb size={17} className="text-accent" /> Gợi ý
              </h2>
              {hints > 0 && (
                <ol className="mt-3 space-y-2 list-decimal pl-5 text-text-primary">
                  {ex.hints.slice(0, hints).map((h, i) => (
                    <li key={i} className="prose-compact prose-lesson"><Markdown source={h} compact /></li>
                  ))}
                </ol>
              )}
              {hints < ex.hints.length ? (
                <button type="button" onClick={() => setHints((h) => h + 1)} className="mt-3 text-sm font-semibold text-accent hover:underline min-h-9">
                  Hiện gợi ý {hints + 1}/{ex.hints.length}
                </button>
              ) : (
                <p className="mt-3 text-xs text-text-secondary">Đã hiện hết gợi ý.</p>
              )}
            </div>

            <div className="rounded-2xl border border-card-border bg-card p-5">
              <h2 className="font-display font-bold text-lg text-text-primary flex items-center gap-2">
                <Eye size={17} className="text-accent" /> Lời giải và giải thích
              </h2>
              {showSolution ? (
                <div className="mt-3 space-y-3">
                  <CodeBlock code={ex.solution} lang="dax" title="Lời giải mẫu" />
                  <div className="prose-lesson prose-compact"><Markdown source={ex.explain} compact /></div>
                  <p className="text-xs text-text-secondary">Đây là một cách làm; cách khác cho cùng kết quả vẫn được chấm đúng.</p>
                </div>
              ) : tried || confirmSolution ? (
                <button type="button" onClick={() => setShowSolution(true)} className="mt-3 text-sm font-semibold text-accent hover:underline min-h-9">
                  Xem lời giải
                </button>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-text-secondary">Thử tự làm và nộp ít nhất một lần trước nhé, sẽ nhớ lâu hơn nhiều.</p>
                  <button type="button" onClick={() => setConfirmSolution(true)} className="mt-2 text-sm font-semibold text-text-secondary hover:text-accent hover:underline min-h-9">
                    Mình vẫn muốn xem
                  </button>
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display font-bold text-lg text-text-primary mb-2 flex items-center gap-2">
                <Database size={17} className="text-accent" /> Mô hình dữ liệu
              </h2>
              <ModelPanel schema={track.schema} focus={focus} />
            </div>

            <nav className="flex justify-between gap-3 text-sm" aria-label="Chuyển bài">
              {prev ? (
                <a href={href('dax', prev.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-10">
                  <ArrowLeft size={15} /> {prev.title}
                </a>
              ) : <span />}
              {next && (
                <a href={href('dax', next.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent text-right min-h-10">
                  {next.title} <ArrowRight size={15} />
                </a>
              )}
            </nav>
          </section>

          {/* ---------------- editor ---------------- */}
          <section aria-label="Viết công thức" className="min-w-0 space-y-3 lg:sticky lg:top-20 lg:self-start">
            <p className="text-xs text-text-secondary">
              {ex.kind === 'measure' && <>Viết theo dạng <span className="font-mono text-text-primary">Tên measure = biểu thức</span>.</>}
              {ex.kind === 'column' && <>Viết theo dạng <span className="font-mono text-text-primary">{ex.column.table}[{ex.column.name}] = biểu thức</span>.</>}
              {ex.kind === 'query' && <>Có thể dùng DEFINE MEASURE / VAR trước EVALUATE.</>} Trình giả lập DAX chạy ngay trên trình duyệt.
            </p>
            <SqlEditor value={code} onChange={onCode} onRun={run} onSubmit={submit} minLines={12} lang="dax" label="Công thức DAX" />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={run}
                disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 min-h-11 font-semibold text-text-primary hover:border-accent hover:text-accent disabled:opacity-60"
              >
                {busy === 'run' ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Chạy
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90 disabled:opacity-60"
              >
                {busy === 'submit' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Nộp bài
              </button>
              <button type="button" onClick={resetCode} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11" title="Đưa ô soạn về mẫu ban đầu">
                <RotateCcw size={14} /> Làm lại
              </button>
              <span className="text-xs text-text-secondary ml-auto hidden sm:inline">Tab chọn gợi ý · Ctrl+Enter chạy · Ctrl+Shift+Enter nộp</span>
            </div>

            <Verdict verdict={verdict} next={verdict?.ok ? next : null} />

            <div>
              <div role="tablist" className="flex gap-1 border-b border-card-border mb-3">
                <Tab active={tab === 'result'} onClick={() => setTab('result')}>Kết quả của bạn</Tab>
                <Tab active={tab === 'expected'} onClick={openExpected}>Kết quả mong đợi</Tab>
              </div>
              {tab === 'result' && (
                <div role="tabpanel">
                  {!output && <p className="text-sm text-text-secondary">Bấm "Chạy" để xem kết quả, "Nộp bài" để chấm điểm.</p>}
                  {output?.error && (
                    <pre className="rounded-xl border p-3 text-sm whitespace-pre-wrap font-mono" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)', color: 'var(--bad)' }}>
                      {output.error}
                    </pre>
                  )}
                  {output?.result && <DaxOutput key={`${output.result.ms}`} output={output.result} highlight={verdict && !verdict.ok ? verdict : null} />}
                </div>
              )}
              {tab === 'expected' && (
                <div role="tabpanel">
                  {!expected && <p className="text-sm text-text-secondary inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Đang tính kết quả mong đợi...</p>}
                  {expected?.error && <p className="text-sm" style={{ color: 'var(--bad)' }}>{expected.error}</p>}
                  {expected && !expected.error && <DaxOutput output={{ ...expected, ms: undefined }} caption="Đáp án cần ra đúng như thế này" />}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
      <Footer>
        <p>Bài luyện và mô hình do mình tự soạn. DAX chạy bằng trình giả lập JavaScript ngay trên trình duyệt của bạn; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
