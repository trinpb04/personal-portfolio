import { use, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Send, RotateCcw, Lightbulb, Eye, BookOpen, ChartColumn } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import CodeBlock from '../../components/CodeBlock';
import ReportLab from '../../components/pbi/ReportLab';
import { loadModelBase } from '../../lib/pbi/base';
import { makeReport, validReport, gradeReport, itemLabel, VISUALS, THEMES, ANALYTICS, CF_MODES } from '../../lib/pbi/report';
import { usePractice, practiceActions, statusOf, loadCode, saveCode } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { LevelBadge, PracticeStatusIcon, SkillTag } from '../sql/shared';
import { PbiTabs, Verdict, Tab } from './shared';

// Exercise page for report exercises (kind 'report'): build visuals in the report builder,
// graded by the data each visual shows plus the formatting the exercise asks for.

function SolutionView({ solution }) {
  const wells = (v) =>
    VISUALS[v.type].wells
      .filter((w) => (v.fields[w.id] || []).length)
      .map((w) => `${w.label}: ${v.fields[w.id].map(itemLabel).join(', ')}`)
      .join(' · ');
  return (
    <div className="space-y-3 text-sm text-text-primary">
      {solution.theme !== 'default' && <p>Theme: <b>{THEMES[solution.theme].label}</b>.</p>}
      {solution.bins.map((b) => (
        <p key={b.name}>Nhóm bin <b>{b.name}</b> trên {b.ref}, kích thước {b.size.toLocaleString('vi-VN')}.</p>
      ))}
      {solution.measures.map((m) => <CodeBlock key={m.name} code={`${m.name} =\n${m.expr}`} lang="dax" title={`Measure ${m.name}`} />)}
      <ul className="space-y-2">
        {solution.visuals.map((v) => (
          <li key={v.id} className="rounded-xl border border-card-border p-3">
            <p className="font-semibold">{VISUALS[v.type].label}{v.title ? `: ${v.title}` : ''}</p>
            <p className="text-text-secondary text-[13px] mt-0.5">{wells(v)}</p>
            {v.selection?.length > 0 && <p className="text-[13px]">Đang chọn: {v.selection.join(', ')}</p>}
            {v.sort && <p className="text-[13px]">Sắp xếp: {v.sort.by === 'axis' ? 'theo trục' : 'theo giá trị'}, {v.sort.desc ? 'giảm dần' : 'tăng dần'}.</p>}
            {v.topN && <p className="text-[13px]">Bộ lọc: {v.topN.bottom ? 'Bottom' : 'Top'} {v.topN.n}.</p>}
            {(v.analytics || []).length > 0 && <p className="text-[13px]">Analytics: {v.analytics.map((l) => `${ANALYTICS[l.type].label}${l.value !== undefined ? ` (${l.value})` : ''}`).join(', ')}.</p>}
            {(v.cf || []).length > 0 && <p className="text-[13px]">Định dạng có điều kiện: {v.cf.map((c) => `${CF_MODES[c.mode]}${c.op ? ` ${c.op} ${c.value.toLocaleString('vi-VN')}` : ''}`).join(', ')}.</p>}
            {v.altText && <p className="text-[13px]">Alt text: {v.altText}</p>}
            {v.labels && <p className="text-[13px]">Data labels: bật.</p>}
          </li>
        ))}
      </ul>
      {Object.entries(solution.interactions || {}).map(([src, m]) =>
        Object.entries(m).map(([tgt, mode]) => {
          const a = solution.visuals.find((v) => v.id === src);
          const b = solution.visuals.find((v) => v.id === tgt);
          return (
            <p key={src + tgt}>
              Edit interactions: {VISUALS[a.type].label} → {VISUALS[b.type].label}: <b>{mode === 'none' ? 'None' : 'Filter'}</b>.
            </p>
          );
        }),
      )}
    </div>
  );
}

export default function PbiReportExercise({ track, ex, idx }) {
  const base = use(loadModelBase());
  const exercises = track.exercises;
  const prev = exercises[idx - 1];
  const next = exercises[idx + 1];
  const practice = usePractice();
  const start = useMemo(() => makeReport(ex.start), [ex]);
  const solution = useMemo(() => makeReport(ex.solution), [ex]);
  const [work, setWork] = useState(() => {
    const saved = loadCode(ex.slug);
    return validReport(saved) ? saved : start;
  });
  const [labKey, setLabKey] = useState(0);
  const [verdict, setVerdict] = useState(null);
  const [tab, setTab] = useState('expected');
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmSolution, setConfirmSolution] = useState(false);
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

  const submit = () => {
    saveCode(ex.slug, work);
    let r;
    try {
      r = gradeReport(base, work, solution, ex.expect);
    } catch (e) {
      r = { ok: false, message: e.message };
    }
    setVerdict(r);
    practiceActions.attempt(ex.slug, r.ok);
  };

  const reset = () => {
    if (!window.confirm('Đưa bài về trạng thái ban đầu? Mọi thay đổi của bạn sẽ mất.')) return;
    setWork(start);
    saveCode(ex.slug, null);
    setVerdict(null);
    setLabKey((k) => k + 1);
  };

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
              <p className="mt-3 text-sm text-text-secondary">Chấm: số liệu của từng visual (so với lời giải) và các định dạng đề yêu cầu. Visual của bạn không cần đặt cùng chỗ hay cùng kích thước.</p>
            </div>
          </section>

          <section aria-label="Thông tin thêm" className="min-w-0 rounded-2xl border border-card-border bg-card p-4">
            <div role="tablist" className="flex gap-1 border-b border-card-border mb-3 overflow-x-auto">
              <Tab active={tab === 'expected'} onClick={() => setTab('expected')}><ChartColumn size={14} /> Kết quả mong đợi</Tab>
              <Tab active={tab === 'hints'} onClick={() => setTab('hints')}><Lightbulb size={14} /> Gợi ý</Tab>
              <Tab active={tab === 'solution'} onClick={() => setTab('solution')}><Eye size={14} /> Lời giải</Tab>
            </div>
            <div role="tabpanel">
              {tab === 'expected' && <ReportLab base={base} report={solution} onChange={() => {}} readOnly fit />}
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
                  <div className="space-y-3 max-h-[480px] overflow-y-auto">
                    <SolutionView solution={solution} />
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

        <section aria-label="Báo cáo" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={submit} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90">
              <Send size={16} /> Nộp bài
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-11">
              <RotateCcw size={14} /> Làm lại từ đầu
            </button>
            <span className="text-xs text-text-secondary ml-auto">Bài làm được lưu tự động trên trình duyệt này.</span>
          </div>
          <Verdict verdict={verdict} next={verdict?.ok ? next : null} note='So với tab "Kết quả mong đợi": rê chuột lên các điểm để xem số liệu.' />
          <ReportLab key={labKey} base={base} report={work} onChange={onWork} />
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
        <p>Báo cáo chạy trên mô hình của khóa DAX bằng trình mô phỏng DAX ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>
      </Footer>
    </>
  );
}
