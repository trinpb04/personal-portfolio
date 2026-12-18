import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, Send, RotateCcw, Lightbulb, Eye, CheckCircle2, XCircle, Loader2, Database, BookOpen } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import SqlEditor from '../../components/sql/SqlEditor';
import ResultTable from '../../components/sql/ResultTable';
import DialectSwitch, { EngineNote } from '../../components/sql/DialectSwitch';
import { runQuery, preload, isTimeout, TIMEOUT_SECONDS } from '../../lib/sql/client';
import { grade } from '../../lib/sql/grade';
import { usePractice, practiceActions, statusOf, useDialect, loadCode, saveCode } from '../../lib/sql/practiceStore';
import { solutionFor } from '../../tracks/sql/exercises';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag, TableCard, SqlTabs } from './shared';

const expectedCache = new Map();

async function expectedFor(ex, dialect) {
  const key = `${ex.slug}:${dialect}`;
  if (!expectedCache.has(key)) {
    const p = runQuery(dialect, solutionFor(ex, dialect));
    expectedCache.set(key, p);
    p.catch(() => expectedCache.delete(key));
  }
  return expectedCache.get(key);
}

function starter(ex) {
  return `-- ${ex.title}\n-- Bảng liên quan: ${ex.tables.join(', ')}\n\nSELECT *\nFROM ${ex.tables[0]}\nLIMIT 10;\n`;
}

function errorText(err) {
  if (isTimeout(err)) return `Truy vấn chạy quá ${TIMEOUT_SECONDS} giây nên đã bị dừng. Kiểm tra JOIN thiếu điều kiện hoặc CTE đệ quy không có điểm dừng.`;
  return err.message;
}

function Verdict({ verdict, next }) {
  if (!verdict) return null;
  if (verdict.ok) {
    return (
      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--ok)', background: 'var(--ok-bg)' }} role="status">
        <p className="font-bold flex items-center gap-2" style={{ color: 'var(--ok)' }}>
          <CheckCircle2 size={19} /> Chính xác!
        </p>
        <p className="text-sm text-text-primary mt-1">Kết quả của bạn khớp với đáp án. Xem phần giải thích bên trái để so cách làm.</p>
        {verdict.nameWarning && <p className="text-sm text-text-secondary mt-1">Lưu ý: {verdict.nameWarning}</p>}
        {next && (
          <a href={href('sql', next.slug)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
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

export default function ExercisePage({ track, slug }) {
  const exercises = track.exercises;
  const idx = exercises.findIndex((e) => e.slug === slug);
  const ex = exercises[idx];
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];

  const practice = usePractice();
  const [dialect, setDialect] = useDialect();
  const [code, setCode] = useState(() => (ex ? loadCode(ex.slug, dialect) ?? starter(ex) : ''));
  const [busy, setBusy] = useState('');
  const [output, setOutput] = useState(null); // { result } | { error }
  const [verdict, setVerdict] = useState(null);
  const [expected, setExpected] = useState(null);
  const [tab, setTab] = useState('result');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const saveTimer = useRef(null);

  // Reset local state when moving to another exercise.
  const [loadedFor, setLoadedFor] = useState(slug);
  if (ex && loadedFor !== slug) {
    setLoadedFor(slug);
    setCode(loadCode(ex.slug, dialect) ?? starter(ex));
    setOutput(null);
    setVerdict(null);
    setExpected(null);
    setTab('result');
    setHints(0);
    setShowSolution(false);
    setConfirmSolution(false);
  }

  useEffect(() => {
    preload(dialect);
  }, [dialect]);

  if (!ex) {
    return (
      <>
        <Header crumbs={[{ label: 'SQL', to: href('sql') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài luyện này.</p>
          <a href={href('sql')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về danh sách bài</a>
        </main>
      </>
    );
  }

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;

  const onCode = (v) => {
    setCode(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, dialect, v), 400);
  };

  const changeDialect = (d) => {
    if (d === dialect) return;
    saveCode(ex.slug, dialect, code);
    const draft = loadCode(ex.slug, d);
    if (draft !== null) setCode(draft);
    setDialect(d);
    setOutput(null);
    setVerdict(null);
    setExpected(null);
  };

  const run = async () => {
    if (busy) return;
    setBusy('run');
    setVerdict(null);
    setTab('result');
    try {
      setOutput({ result: await runQuery(dialect, code) });
    } catch (e) {
      setOutput({ error: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const submit = async () => {
    if (busy) return;
    setBusy('submit');
    setTab('result');
    saveCode(ex.slug, dialect, code);
    try {
      let mine;
      try {
        mine = await runQuery(dialect, code);
      } catch (e) {
        setOutput({ error: errorText(e) });
        setVerdict({ ok: false, detail: 'Truy vấn bị lỗi nên chưa chấm được. Sửa lỗi rồi nộp lại.' });
        practiceActions.attempt(ex.slug, dialect, false);
        return;
      }
      const want = await expectedFor(ex, dialect);
      setExpected(want);
      setOutput({ result: mine });
      const g = grade(mine, want, { ordered: ex.ordered });
      setVerdict(g);
      practiceActions.attempt(ex.slug, dialect, g.ok);
    } catch (e) {
      setOutput({ error: errorText(e) });
    } finally {
      setBusy('');
    }
  };

  const openExpected = async () => {
    setTab('expected');
    if (!expected) {
      try {
        setExpected(await expectedFor(ex, dialect));
      } catch (e) {
        setExpected({ error: e.message });
      }
    }
  };

  const resetCode = () => {
    setCode(starter(ex));
    saveCode(ex.slug, dialect, null);
  };

  const tables = ex.tables.map((t) => track.schema.find((s) => s.table === t)).filter(Boolean);
  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug)).slice(0, 2);

  return (
    <>
      <Header crumbs={[{ label: 'SQL', to: href('sql') }, { label: `${idx + 1}. ${ex.title}` }]} />
      <SqlTabs active="practice" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* ---------------- problem ---------------- */}
          <section aria-label="Đề bài" className="min-w-0 space-y-5">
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
                  <BookOpen size={15} className="text-accent" /> Ôn kiến thức:
                  {lessonsFor.map((l, i) => (
                    <a key={l.slug} href={href('sql', 'learn', l.slug)} className="text-accent hover:underline">
                      {l.title}{i < lessonsFor.length - 1 ? ',' : ''}
                    </a>
                  ))}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-card-border bg-card p-5">
              <div className="prose-lesson prose-compact">
                <Markdown source={ex.prompt} compact />
              </div>
              <p className="mt-4 text-xs text-text-secondary">
                {ex.ordered ? 'Thứ tự dòng được chấm theo ORDER BY của đề.' : 'Thứ tự dòng không ảnh hưởng tới kết quả chấm.'} Tên cột nên đặt đúng như đề.
              </p>
            </div>

            <div>
              <h2 className="font-display font-bold text-lg text-text-primary mb-2 flex items-center gap-2">
                <Database size={17} className="text-accent" /> Bảng dùng trong bài
              </h2>
              <div className="space-y-2">
                {tables.map((t, i) => <TableCard key={`${t.table}-${dialect}`} table={t} dialect={dialect} defaultOpen={i === 0} />)}
              </div>
              <a href={href('sql', 'playground')} className="mt-2 inline-block text-sm text-accent hover:underline">Xem toàn bộ 8 bảng trong Sân chơi SQL</a>
            </div>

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
                  <CodeBlock code={solutionFor(ex, dialect)} lang="sql" title={`Lời giải mẫu (${dialect === 'postgres' ? 'PostgreSQL' : 'SQLite'})`} />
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

            <nav className="flex justify-between gap-3 text-sm" aria-label="Chuyển bài">
              {prev ? (
                <a href={href('sql', prev.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-10">
                  <ArrowLeft size={15} /> {prev.title}
                </a>
              ) : <span />}
              {next && (
                <a href={href('sql', next.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent text-right min-h-10">
                  {next.title} <ArrowRight size={15} />
                </a>
              )}
            </nav>
          </section>

          {/* ---------------- editor ---------------- */}
          <section aria-label="Viết truy vấn" className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <DialectSwitch value={dialect} onChange={changeDialect} />
              <span className="text-xs text-text-secondary"><EngineNote dialect={dialect} /></span>
            </div>
            <SqlEditor value={code} onChange={onCode} onRun={run} onSubmit={submit} minLines={12} />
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
                  {output?.result && <ResultTable key={`${output.result.ms}`} result={output.result} highlightRow={verdict && !verdict.ok && verdict.row !== undefined ? verdict.row : -1} />}
                </div>
              )}
              {tab === 'expected' && (
                <div role="tabpanel">
                  {!expected && <p className="text-sm text-text-secondary inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Đang tính kết quả mong đợi...</p>}
                  {expected?.error && <p className="text-sm" style={{ color: 'var(--bad)' }}>{expected.error}</p>}
                  {expected?.columns && <ResultTable result={{ ...expected, ms: undefined }} caption="Đáp án cần ra đúng bảng này" />}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
      <Footer>
        <p>Bài luyện và bộ dữ liệu do mình tự soạn để luyện tập. SQL chạy hoàn toàn trên trình duyệt của bạn; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
