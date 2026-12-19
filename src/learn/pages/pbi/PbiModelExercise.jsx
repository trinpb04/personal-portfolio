import { use, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Send, RotateCcw, Lightbulb, Eye, BookOpen, Table2, Play } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import ModelLab from '../../components/pbi/ModelLab';
import SqlEditor from '../../components/sql/SqlEditor';
import { DaxMatrix, DaxTable } from '../../components/dax/DaxResult';
import { ErrorBox } from '../../components/pq/DataGrid';
import { loadModelBase } from '../../lib/pbi/base';
import { makeState, buildModel, fullState, viewModel, runVisual, runCalcTable, gradeModel, gradeRls, gradeTable } from '../../lib/pbi/model';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { PbiTabs, Verdict, Tab } from './shared';

// Exercise page for the data model (kind 'model'), security ('rls') and calculated table
// ('table') exercises. The Power Query exercises use PbiExercisePage.

const CHECK_LABEL = { rels: 'các quan hệ', sortBy: 'Sort by column', hidden: 'cột ẩn', dateTable: 'bảng ngày' };

function startOf(ex, base) {
  if (ex.kind === 'table') return ex.start;
  return makeState(base, ex.kind === 'rls' ? {} : ex.start);
}
function solutionOf(ex, base) {
  if (ex.kind === 'table') return ex.solution;
  return makeState(base, ex.solution);
}
function validSaved(ex, saved) {
  if (saved === null || saved === undefined) return false;
  return ex.kind === 'table' ? typeof saved === 'string' : typeof saved === 'object' && Array.isArray(saved.rels);
}

function Expected({ ex, base, solution }) {
  const [user, setUser] = useState(ex.users?.[0]);
  const out = useMemo(() => {
    try {
      if (ex.kind === 'table') {
        const r = runCalcTable(buildModel(base, fullState(base)), solution);
        return { table: { columns: r.columns, rows: r.rows } };
      }
      const model = ex.kind === 'rls' ? viewModel(base, solution, ex.role, user) : buildModel(base, solution);
      return { visuals: (ex.visuals || []).map((v) => runVisual(model, v)) };
    } catch (e) {
      return { error: e.message };
    }
  }, [ex, base, solution, user]);
  if (out.error) return <ErrorBox text={out.error} />;
  if (out.table) return <DaxTable result={out.table} caption={`Bảng ${ex.tableName} cần ra đúng như thế này`} />;
  return (
    <div className="space-y-4">
      {ex.kind === 'rls' && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-text-secondary">
          Khi xem dưới role <b className="text-text-primary">{ex.role}</b> với tài khoản
          <select className="pq-input w-auto" value={user} onChange={(e) => setUser(e.target.value)}>
            {ex.users.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </label>
      )}
      {out.visuals.length === 0 && <p className="text-sm text-text-secondary">Bài này không có visual, chấm trực tiếp trên mô hình ({ex.check.map((c) => CHECK_LABEL[c]).join(', ')}).</p>}
      {out.visuals.map((v, i) => <DaxMatrix key={i} matrix={v.matrix} caption={v.name} graded={false} />)}
    </div>
  );
}

function SolutionView({ ex, solution }) {
  if (ex.kind === 'table') return <CodeBlock code={solution} lang="dax" title={`Bảng ${ex.tableName}`} />;
  if (ex.kind === 'rls') {
    const role = solution.roles.find((r) => r.name === ex.role);
    return (
      <div className="space-y-2">
        <p className="text-sm text-text-primary">Role <b>{role.name}</b>:</p>
        {Object.entries(role.filters).map(([t, e]) => <CodeBlock key={t} code={e} lang="dax" title={`Bộ lọc trên bảng ${t}`} />)}
      </div>
    );
  }
  return (
    <div className="space-y-2 text-sm text-text-primary">
      {ex.check.includes('rels') && (
        <div>
          <p className="font-semibold mb-1">Quan hệ trong mô hình đúng:</p>
          <ul className="space-y-0.5 font-mono text-[12.5px]">
            {solution.rels.map((r) => (
              <li key={`${r.from}${r.to}`}>
                {r.from} → {r.to}
                <span className="font-sans text-text-secondary"> · {r.active ? 'active' : 'inactive'} · {r.cross === 'both' ? 'Both' : 'Single'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {ex.check.includes('sortBy') && (
        <p>Sort by column: {Object.entries(solution.sortBy).map(([k, v]) => `${k} theo ${v}`).join('; ')}.</p>
      )}
      {ex.check.includes('hidden') && <p>Cột ẩn: <span className="font-mono text-[12.5px]">{solution.hidden.join(', ')}</span>.</p>}
      {ex.check.includes('dateTable') && <p>Bảng ngày: {solution.dateTable}.</p>}
    </div>
  );
}

export default function PbiModelExercise({ track, ex, idx }) {
  const base = use(loadModelBase());
  const exercises = track.exercises;
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];
  const practice = usePractice();
  const start = useMemo(() => startOf(ex, base), [ex, base]);
  const solution = useMemo(() => solutionOf(ex, base), [ex, base]);
  const [work, setWork] = useState(() => {
    const saved = loadCode(ex.slug);
    return validSaved(ex, saved) ? saved : start;
  });
  const [labKey, setLabKey] = useState(0);
  const [verdict, setVerdict] = useState(null);
  const [tab, setTab] = useState('expected');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [tableOut, setTableOut] = useState(null);
  const saveTimer = useRef(null);

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;
  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug));

  const onWork = (w) => {
    setWork(w);
    setVerdict(null);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, w), 400);
  };

  const runTable = () => {
    try {
      const r = runCalcTable(buildModel(base, fullState(base)), work);
      setTableOut({ table: r });
      return r;
    } catch (e) {
      setTableOut({ error: e.message });
      return null;
    }
  };

  const submit = () => {
    saveCode(ex.slug, work);
    let r;
    if (ex.kind === 'model') r = gradeModel(base, work, solution, ex.check);
    else if (ex.kind === 'rls') r = gradeRls(base, work, solution, ex.role, ex.users);
    else {
      const got = runTable();
      if (!got) r = { ok: false, message: 'Biểu thức đang lỗi, xem thông báo bên dưới.' };
      else if (got.name !== ex.tableName) r = { ok: false, message: `Bảng cần tên "${ex.tableName}", đang là "${got.name}".` };
      else r = gradeTable(got, runCalcTable(buildModel(base, fullState(base)), solution), { ordered: ex.ordered });
    }
    setVerdict(r);
    practiceActions.attempt(ex.slug, r.ok);
  };

  const reset = () => {
    if (!window.confirm('Đưa bài về trạng thái ban đầu? Mọi thay đổi của bạn sẽ mất.')) return;
    setWork(start);
    saveCode(ex.slug, null);
    setVerdict(null);
    setTableOut(null);
    setLabKey((k) => k + 1);
  };

  const graded = ex.kind === 'model' ? `Chấm: ${ex.check.map((c) => CHECK_LABEL[c]).join(', ')}` : ex.kind === 'rls' ? `Chấm: role "${ex.role}" với ${ex.users.length} tài khoản` : `Chấm: bảng ${ex.tableName}`;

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
              <p className="mt-3 text-sm text-text-secondary">{graded}</p>
            </div>
          </section>

          <section aria-label="Thông tin thêm" className="min-w-0 rounded-2xl border border-card-border bg-card p-4">
            <div role="tablist" className="flex gap-1 border-b border-card-border mb-3 overflow-x-auto">
              <Tab active={tab === 'expected'} onClick={() => setTab('expected')}><Table2 size={14} /> Kết quả mong đợi</Tab>
              <Tab active={tab === 'hints'} onClick={() => setTab('hints')}><Lightbulb size={14} /> Gợi ý</Tab>
              <Tab active={tab === 'solution'} onClick={() => setTab('solution')}><Eye size={14} /> Lời giải</Tab>
            </div>
            <div role="tabpanel" className="max-h-[420px] overflow-y-auto">
              {tab === 'expected' && <Expected ex={ex} base={base} solution={solution} />}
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
                    <SolutionView ex={ex} solution={solution} />
                    <Markdown source={ex.explain} compact />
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

        <section aria-label={ex.kind === 'table' ? 'Bảng tính toán' : 'Model view'} className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={submit} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
              <Send size={16} /> Nộp bài
            </button>
            {ex.kind === 'table' && (
              <button type="button" onClick={runTable} className="inline-flex items-center gap-1.5 rounded-xl border border-card-border px-4 min-h-11 text-sm font-semibold text-text-primary hover:border-accent hover:text-accent">
                <Play size={15} /> Chạy thử
              </button>
            )}
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11">
              <RotateCcw size={14} /> Làm lại từ đầu
            </button>
            <span className="text-xs text-text-secondary ml-auto">Bài làm được lưu tự động trên trình duyệt này.</span>
          </div>
          <Verdict verdict={verdict} next={verdict?.ok ? next : null} note={ex.kind === 'rls' ? 'Dùng "Xem dưới quyền" để so với tab "Kết quả mong đợi".' : 'Visual kiểm tra bên phải sơ đồ giúp so với tab "Kết quả mong đợi".'} />
          {ex.kind === 'table' ? (
            <div className="grid gap-4 lg:grid-cols-2 items-start">
              <div className="rounded-2xl border border-card-border bg-card p-4">
                <p className="text-sm font-semibold text-text-primary mb-2">Modeling &gt; New table</p>
                <SqlEditor key={labKey} value={work} onChange={onWork} onRun={runTable} onSubmit={submit} minLines={10} label="Công thức bảng tính toán" lang="dax" />
                <p className="text-xs text-text-secondary mt-2">Ctrl+Enter để chạy thử. Bảng tính trên dữ liệu của khóa DAX (Sales, Product, Customer, Date...).</p>
              </div>
              <div className="rounded-2xl border border-card-border bg-card p-4 min-w-0">
                {!tableOut && <p className="text-sm text-text-secondary">Bấm "Chạy thử" để xem bảng.</p>}
                {tableOut?.error && <ErrorBox text={tableOut.error} />}
                {tableOut?.table && <DaxTable result={tableOut.table} caption={`Bảng ${tableOut.table.name}`} />}
              </div>
            </div>
          ) : (
            <ModelLab key={labKey} base={base} state={work} onChange={onWork} visuals={ex.visuals || []} allowRoles={ex.kind === 'rls'} height={660} />
          )}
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
        <p>Mô hình dùng dữ liệu của khóa DAX và chạy bằng trình mô phỏng DAX ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
