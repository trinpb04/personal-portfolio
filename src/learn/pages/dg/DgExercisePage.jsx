import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Send, RotateCcw, Lightbulb, Eye, BookOpen, ListChecks } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import DiagramEditor from '../../components/diagram/DiagramEditor';
import MermaidWorkbench from '../../components/diagram/MermaidWorkbench';
import { DiagramPicture } from '../../components/diagram/DiagramFigure';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/diagram/practiceStore';
import { mermaidToDiagram } from '../../lib/diagram/mermaid';
import { gradeDiagram, describeSpec } from '../../lib/diagram/check';
import { emptyDiagram, sanitize } from '../../lib/diagram/model';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { Tab } from '../pbi/shared';
import { DgTabs, DgVerdict } from './shared';

export default function DgExercisePage({ track, slug }) {
  const idx = track.exercises.findIndex((e) => e.slug === slug);
  const ex = track.exercises[idx];
  if (!ex) {
    return (
      <>
        <Header crumbs={[{ label: 'Vẽ sơ đồ', to: href('diagram') }, { label: 'Không tìm thấy' }]} />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-text-primary text-lg">Không có bài luyện này.</p>
          <a href={href('diagram')} className="mt-4 inline-block font-semibold text-accent hover:underline">Về danh sách bài</a>
        </main>
      </>
    );
  }
  return <Exercise key={ex.slug} track={track} ex={ex} idx={idx} />;
}

const startDiagram = (ex) => (ex.starter ? mermaidToDiagram(ex.starter).diagram : emptyDiagram());
const cleanSource = (t) => t.split('\n').filter((l) => !/^\s*%%\s*@pos\b/.test(l)).join('\n').trim();

// Grade a drawing or Mermaid text against the exercise rules.
function grade(ex, work) {
  if (ex.type === 'mermaid') {
    try {
      const { diagram, graph } = mermaidToDiagram(work);
      return gradeDiagram(diagram, ex.check, { direction: graph.direction });
    } catch (err) {
      return { ok: false, message: `Code Mermaid chưa đọc được: ${err.message}`, problems: [] };
    }
  }
  return gradeDiagram(sanitize(work), ex.check);
}

function Solution({ ex }) {
  const diagram = useMemo(() => mermaidToDiagram(ex.solution).diagram, [ex]);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-card-border bg-[#fbfaf7] p-3 overflow-x-auto">
        <DiagramPicture diagram={diagram} maxHeight={380} />
      </div>
      <Markdown source={ex.explain} compact />
      <CodeBlock code={cleanSource(ex.solution)} lang="mermaid" title="Lời giải viết bằng Mermaid" />
      <p className="text-xs text-text-secondary">Đây là một cách vẽ. Tên khối khác chữ, vị trí khác hay màu khác vẫn được chấm đúng nếu đủ ý của đề.</p>
    </div>
  );
}

function Exercise({ track, ex, idx }) {
  const exercises = track.exercises;
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];
  const practice = usePractice();
  const isMermaid = ex.type === 'mermaid';
  const [version, setVersion] = useState(0);
  const [initial, setInitial] = useState(() => {
    const saved = loadCode(ex.slug);
    if (isMermaid) return typeof saved === 'string' ? saved : ex.starter;
    return saved && typeof saved === 'object' ? sanitize(saved) : startDiagram(ex);
  });
  const [code, setCode] = useState(isMermaid ? initial : '');
  const work = useRef(initial);
  const saveTimer = useRef(null);
  const [verdict, setVerdict] = useState(null);
  const [tab, setTab] = useState('rules');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);

  const status = statusOf(practice, ex.slug);
  const tried = (practice[ex.slug]?.attempts || 0) > 0;
  const lessonsFor = (track.lessons || []).filter((l) => l.practice.includes(ex.slug));
  const rules = describeSpec(ex.check, ex.type);

  const remember = (v) => {
    work.current = v;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCode(ex.slug, v), 400);
  };
  const onDiagram = (d) => {
    if (d === work.current) return;
    remember(d);
    setVerdict(null);
  };
  const onCode = (v) => {
    setCode(v);
    remember(v);
    setVerdict(null);
  };

  const submit = () => {
    saveCode(ex.slug, work.current);
    const r = grade(ex, work.current);
    setVerdict(r);
    practiceActions.attempt(ex.slug, r.ok);
  };

  const reset = () => {
    if (!window.confirm('Đưa bài về như ban đầu? Phần bạn đã vẽ sẽ mất.')) return;
    const start = isMermaid ? ex.starter : startDiagram(ex);
    saveCode(ex.slug, null);
    work.current = start;
    setInitial(start);
    if (isMermaid) setCode(start);
    setVersion((v) => v + 1);
    setVerdict(null);
  };

  return (
    <>
      <Header crumbs={[{ label: 'Vẽ sơ đồ', to: href('diagram') }, { label: `${idx + 1}. ${ex.title}` }]} />
      <DgTabs active="practice" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-5">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] items-start">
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
                    <a key={l.slug} href={href('diagram', 'learn', l.slug)} className="text-accent hover:underline">{l.title}</a>
                  ))}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-card-border bg-card p-5">
              <Markdown source={ex.prompt} compact />
              <p className="mt-3 text-sm text-text-secondary">{isMermaid ? 'Viết code Mermaid ở ô bên dưới; hình bên phải vẽ lại khi bạn gõ.' : 'Vẽ trên bảng vẽ bên dưới. Phần đã vẽ được lưu tự động trên trình duyệt này.'}</p>
            </div>
          </section>

          <section aria-label="Thông tin thêm" className="min-w-0 rounded-2xl border border-card-border bg-card p-4">
            <div role="tablist" className="flex gap-1 border-b border-card-border mb-3 overflow-x-auto">
              <Tab active={tab === 'rules'} onClick={() => setTab('rules')}><ListChecks size={14} /> Cách chấm</Tab>
              <Tab active={tab === 'hints'} onClick={() => setTab('hints')}><Lightbulb size={14} /> Gợi ý</Tab>
              <Tab active={tab === 'solution'} onClick={() => setTab('solution')}><Eye size={14} /> Lời giải</Tab>
            </div>
            <div role="tabpanel">
              {tab === 'rules' && (
                <ul className="space-y-1.5 text-sm text-text-primary list-disc pl-5">
                  {rules.map((r) => <li key={r}>{r}</li>)}
                </ul>
              )}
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
                  <Solution ex={ex} />
                ) : tried || confirmSolution ? (
                  <button type="button" onClick={() => setShowSolution(true)} className="text-sm font-semibold text-accent hover:underline min-h-9">Xem lời giải</button>
                ) : (
                  <div>
                    <p className="text-sm text-text-secondary">Thử tự vẽ và nộp ít nhất một lần trước nhé, sẽ nhớ lâu hơn nhiều.</p>
                    <button type="button" onClick={() => setConfirmSolution(true)} className="mt-2 text-sm font-semibold text-text-secondary hover:text-accent hover:underline min-h-9">
                      Mình vẫn muốn xem
                    </button>
                  </div>
                ))}
            </div>
          </section>
        </div>

        <section aria-label={isMermaid ? 'Code Mermaid của bạn' : 'Bảng vẽ của bài'} className="space-y-3">
          {isMermaid ? (
            <MermaidWorkbench key={version} value={code} onChange={onCode} minLines={12} name={ex.title} label="Code Mermaid của bạn" />
          ) : (
            <DiagramEditor key={version} initial={initial} onChange={onDiagram} height={620} name={ex.slug} />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={submit} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
              <Send size={16} /> Nộp bài
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11">
              <RotateCcw size={14} /> Làm lại từ đầu
            </button>
          </div>
          <DgVerdict verdict={verdict} next={verdict?.ok ? next : null} />
        </section>

        <nav className="flex justify-between gap-3 text-sm" aria-label="Chuyển bài">
          {prev ? (
            <a href={href('diagram', prev.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-10">
              <ArrowLeft size={15} /> {prev.title}
            </a>
          ) : <span />}
          {next && (
            <a href={href('diagram', next.slug)} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent text-right min-h-10">
              {next.title} <ArrowRight size={15} />
            </a>
          )}
        </nav>
      </main>
      <Footer>
        <p>Bài luyện do mình tự soạn. Bảng vẽ và bộ chấm chạy trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
