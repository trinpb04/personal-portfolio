import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Send, RotateCcw, Lightbulb, Eye, BookOpen, FileText, Table2, Loader2, Database } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import PyCell from '../../components/py/PyCell';
import Outputs from '../../components/py/Outputs';
import { KernelStatus } from '../../components/py/KernelBar';
import { useKernel, bootKernel, runCell, resetNamespace, checkExercise } from '../../lib/py/client';
import { registerCell } from '../../lib/py/notebook';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/py/practiceStore';
import { DATA_FILES } from '../../tracks/python/data';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { Tab } from '../pbi/shared';
import { PyTabs, Verdict } from './shared';

export default function PyExercisePage({ track, slug }) {
  const exercises = track.exercises;
  const idx = exercises.findIndex((e) => e.slug === slug);
  const ex = exercises[idx];
  if (!ex) {
    return (
      <>
        <Header crumbs={[{ label: 'Python', to: href('python') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài luyện này.</p>
          <a href={href('python')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về danh sách bài</a>
        </main>
      </>
    );
  }
  return <Exercise key={ex.slug} track={track} ex={ex} idx={idx} />;
}

// What the grader compares: the variables in check.vars (default result) and the probe calls.
function expectedCode(ex) {
  const vars = ex.check?.vars ?? ['result'];
  const probes = ex.check?.probe ? [].concat(ex.check.probe) : [];
  const lines = vars.map((v) => `display(${v})`);
  if (probes.length) lines.push(`for _p in ${JSON.stringify(probes)}:\n    print(_p, " = ", repr(eval(_p)))`);
  return lines.join('\n');
}

function filesUsed(ex) {
  const text = `${ex.setup}\n${ex.solution}\n${ex.starter}`;
  return DATA_FILES.filter((f) => text.includes(`"${f.name}"`) || text.includes(`'${f.name}'`));
}

// Runs setup + solution once in its own notebook and shows the values the grader expects.
function Expected({ ex }) {
  const k = useKernel();
  const [res, setRes] = useState(null);
  const generation = k.generation;
  useEffect(() => {
    let alive = true;
    const ns = `expect:${ex.slug}`;
    (async () => {
      try {
        await bootKernel();
        await resetNamespace(ns);
        for (const part of [ex.setup, ex.solution]) {
          if (!part?.trim()) continue;
          const r = await runCell(ns, part);
          if (r.error) {
            if (alive) setRes(r);
            return;
          }
        }
        const r = await runCell(ns, expectedCode(ex));
        if (alive) setRes(r);
      } catch (err) {
        if (alive) setRes({ outputs: [], error: { ename: 'Lỗi', evalue: err.message, traceback: '' } });
      }
    })();
    return () => {
      alive = false;
    };
  }, [ex, generation]);
  if (!res) {
    return (
      <p className="text-sm text-text-secondary inline-flex items-center gap-2">
        <Loader2 size={14} className="animate-spin" /> Đang chạy lời giải mẫu...
      </p>
    );
  }
  const what = ex.check?.vars?.length === 0 ? 'Các lần gọi thử hàm của bạn' : `Biến ${(ex.check?.vars ?? ['result']).join(', ')}`;
  return (
    <div>
      <p className="text-sm text-text-secondary mb-2">{what} cần ra đúng như thế này{ex.check?.row_order ? ', đúng cả thứ tự' : ''}.</p>
      <div className="py-cell-out">
        <Outputs result={res} />
      </div>
    </div>
  );
}

function Exercise({ track, ex, idx }) {
  const exercises = track.exercises;
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];
  const practice = usePractice();
  const ns = `ex:${ex.slug}`;
  const [startCode, setStartCode] = useState(() => loadCode(ex.slug) ?? ex.starter);
  const [cellKey, setCellKey] = useState(0);
  const [verdict, setVerdict] = useState(null);
  const [checking, setChecking] = useState(false);
  const [setupState, setSetupState] = useState(ex.setup ? 'idle' : 'none');
  const [tab, setTab] = useState('expected');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const saveTimer = useRef(null);
  const setupBox = useRef(null);
  const codeRef = useRef(startCode);

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;
  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug));
  const files = filesUsed(ex);

  // The given data runs as the first cell of the learner's notebook (so "run the cells above" works).
  const runSetup = async () => {
    if (!ex.setup) return true;
    setSetupState('running');
    try {
      await bootKernel();
      const r = await runCell(ns, ex.setup);
      setSetupState(r.error ? 'error' : 'done');
      return !r.error;
    } catch {
      setSetupState('error');
      return false;
    }
  };
  const runSetupRef = useRef(runSetup);
  useEffect(() => {
    runSetupRef.current = runSetup;
  });

  useEffect(() => {
    const off = registerCell(ns, { el: () => setupBox.current, run: () => runSetupRef.current() });
    let alive = true;
    (async () => {
      try {
        await bootKernel();
        await resetNamespace(ns);
        if (alive) await runSetupRef.current();
      } catch {
        /* status line shows it */
      }
    })();
    return () => {
      alive = false;
      off();
    };
  }, [ns]);

  const onCode = (v) => {
    codeRef.current = v;
    setVerdict(null);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, v), 400);
  };

  const submit = async () => {
    const text = codeRef.current;
    saveCode(ex.slug, text);
    setChecking(true);
    try {
      await bootKernel();
      const r = await checkExercise(`check:${ex.slug}`, ex, text);
      setVerdict(r);
      practiceActions.attempt(ex.slug, r.ok);
    } catch (err) {
      setVerdict({ ok: false, message: `Không chấm được: ${err.message}` });
    } finally {
      setChecking(false);
    }
  };

  const reset = () => {
    if (!window.confirm('Đưa code về như ban đầu của bài? Code bạn đã viết sẽ mất.')) return;
    setStartCode(ex.starter);
    codeRef.current = ex.starter;
    saveCode(ex.slug, null);
    setVerdict(null);
    setCellKey((n) => n + 1);
  };

  return (
    <>
      <Header crumbs={[{ label: 'Python', to: href('python') }, { label: `${idx + 1}. ${ex.title}` }]} />
      <PyTabs active="practice" />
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
                    <a key={l.slug} href={href('python', 'learn', l.slug)} className="text-accent hover:underline">{l.title}</a>
                  ))}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-card-border bg-card p-5">
              <Markdown source={ex.prompt} compact />
              <p className="mt-3 text-sm text-text-secondary">
                {ex.check?.vars?.length === 0 ? 'Được chấm: các lần gọi thử hàm' : <>Được chấm: biến <b className="font-mono text-text-primary">{(ex.check?.vars ?? ['result']).join(', ')}</b></>}
                {ex.check?.row_order ? ' · có kiểm tra thứ tự' : ''}
                {ex.check?.column_order ? ' · có kiểm tra thứ tự cột' : ''}
                {ex.check?.check_dtype ? ' · có kiểm tra kiểu dữ liệu' : ''}
              </p>
            </div>
          </section>

          <section aria-label="Thông tin thêm" className="min-w-0 rounded-2xl border border-card-border bg-card p-4">
            <div role="tablist" className="flex gap-1 border-b border-card-border mb-3 overflow-x-auto">
              <Tab active={tab === 'expected'} onClick={() => setTab('expected')}><Table2 size={14} /> Kết quả mong đợi</Tab>
              <Tab active={tab === 'files'} onClick={() => setTab('files')}><FileText size={14} /> Dữ liệu</Tab>
              <Tab active={tab === 'hints'} onClick={() => setTab('hints')}><Lightbulb size={14} /> Gợi ý</Tab>
              <Tab active={tab === 'solution'} onClick={() => setTab('solution')}><Eye size={14} /> Lời giải</Tab>
            </div>
            <div role="tabpanel">
              {tab === 'expected' && <Expected ex={ex} />}
              {tab === 'files' &&
                (files.length ? (
                  <ul className="space-y-2">
                    {files.map((f) => (
                      <li key={f.name} className="rounded-xl border border-card-border px-4 py-3">
                        <p className="font-mono font-semibold text-sm text-text-primary">{f.name}</p>
                        <p className="text-sm text-text-secondary mt-1">{f.description}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-text-secondary">Bài này không đọc tệp nào: dữ liệu nằm sẵn trong các biến ở phần Dữ liệu có sẵn.</p>
                ))}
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
                    <CodeBlock code={ex.solution} lang="python" title="Lời giải mẫu" />
                    <Markdown source={ex.explain} compact />
                    <p className="text-xs text-text-secondary">Đây là một cách làm; cách khác cho cùng giá trị vẫn được chấm đúng.</p>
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

        <section aria-label="Notebook của bài" className="space-y-3">
          <div className="py-kernel-bar">
            <KernelStatus />
            <span className="flex-1" />
            <span className="text-xs text-text-secondary hidden sm:inline">Code được lưu tự động trên trình duyệt này.</span>
          </div>
          {ex.setup && (
            <div ref={setupBox} className="py-setup">
              <p className="py-setup-title">
                <Database size={14} /> Dữ liệu có sẵn
                <span className="py-setup-state">
                  {setupState === 'running' ? 'đang chạy...' : setupState === 'done' ? 'đã chạy' : setupState === 'error' ? 'chạy lỗi' : ''}
                </span>
                <button type="button" className="py-bar-btn ml-auto" onClick={runSetup} disabled={setupState === 'running'}>
                  <RotateCcw size={13} /> Chạy lại
                </button>
              </p>
              <CodeBlock code={ex.setup} lang="python" />
            </div>
          )}
          <PyCell key={cellKey} ns={ns} source={startCode} onCodeChange={onCode} minLines={6} label="Code của bạn" showReset={false} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={submit} disabled={checking} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90 disabled:opacity-60">
              {checking ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Nộp bài
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11">
              <RotateCcw size={14} /> Làm lại từ đầu
            </button>
          </div>
          <Verdict verdict={verdict} next={verdict?.ok ? next : null} />
        </section>

        <nav className="flex justify-between gap-3 text-sm" aria-label="Chuyển bài">
          {prev ? (
            <a href={href('python', prev.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-10">
              <ArrowLeft size={15} /> {prev.title}
            </a>
          ) : <span />}
          {next && (
            <a href={href('python', next.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent text-right min-h-10">
              {next.title} <ArrowRight size={15} />
            </a>
          )}
        </nav>
      </main>
      <Footer>
        <p>Bài luyện và dữ liệu do mình tự soạn. Code chạy bằng Pyodide ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
