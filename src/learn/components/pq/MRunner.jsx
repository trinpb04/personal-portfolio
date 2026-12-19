import { useMemo, useState } from 'react';
import { Play, RotateCcw, ExternalLink } from 'lucide-react';
import SqlEditor from '../sql/SqlEditor';
import { MiniTable, ValueView, ErrorBox } from './DataGrid';
import { Workspace, errorText } from '../../lib/pq/query';
import { MTable } from '../../lib/pq/values';
import { FILES } from '../../tracks/powerbi/files';
import { href } from '../../lib/router';
import { parsePqRun, PLAYGROUND_HANDOFF } from '../../lib/pbi/handoff';

// Runnable Power Query example in lesson markdown (```pqrun), see lib/pbi/handoff.js.

export default function MRunner({ body }) {
  const [orig] = useState(() => parsePqRun(body));
  const [code, setCode] = useState(orig.code);
  const [ran, setRan] = useState(null); // { code, step }
  const [stepIdx, setStepIdx] = useState(-1);

  const queries = useMemo(() => [...orig.helpers, { name: orig.name, code: ran?.code ?? '' }], [orig, ran]);
  const info = useMemo(() => {
    if (!ran) return null;
    const ws = new Workspace(queries, FILES);
    return ws.steps(orig.name);
  }, [queries, ran, orig.name]);

  const run = () => {
    setRan({ code, at: Date.now() });
    setStepIdx(-1);
  };

  const steps = info?.steps || [];
  const shownIdx = stepIdx >= 0 && stepIdx < steps.length ? stepIdx : steps.length - 1;
  const shown = steps[shownIdx];
  let resultValue = null;
  let resultError = null;
  if (info?.error) resultError = info.error.message;
  else if (info && !info.parsed?.isLet) {
    const r = new Workspace(queries, FILES).result(orig.name);
    if (r.error) resultError = errorText(r.error);
    else resultValue = r.value;
  } else if (shown) {
    if (shown.error) resultError = errorText(shown.error);
    else resultValue = shown.value;
  }

  const openInEditor = () => {
    try {
      sessionStorage.setItem(PLAYGROUND_HANDOFF, JSON.stringify({ queries: [...orig.helpers, { name: orig.name, code }], active: orig.name }));
    } catch {
      // private mode: open the playground anyway
    }
    window.location.hash = href('powerbi', 'playground');
  };

  return (
    <div className="not-prose my-6 rounded-2xl border border-card-border bg-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        <span className="font-mono font-bold uppercase tracking-widest text-accent">Chạy thử Power Query</span>
        <span>Query {orig.name}</span>
        <span className="ml-auto hidden sm:inline">Sửa code M rồi bấm Chạy · Ctrl+Enter</span>
      </div>
      {orig.helpers.length > 0 && (
        <p className="text-xs text-text-secondary">Có sẵn query: {orig.helpers.map((h) => <code key={h.name} className="mx-0.5">{h.name}</code>)}</p>
      )}
      <SqlEditor value={code} onChange={setCode} onRun={run} lang="m" label="Code M của ví dụ" minLines={Math.min(10, code.split('\n').length + 1)} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={run} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-10 text-sm font-semibold text-[var(--background)] hover:opacity-90">
          <Play size={15} /> Chạy
        </button>
        <button type="button" onClick={openInEditor} className="inline-flex items-center gap-1.5 rounded-xl border border-card-border px-3 min-h-10 text-sm font-semibold text-text-primary hover:border-accent hover:text-accent">
          <ExternalLink size={14} /> Mở trong trình mô phỏng
        </button>
        {code !== orig.code && (
          <button type="button" onClick={() => setCode(orig.code)} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-10">
            <RotateCcw size={14} /> Về code gốc
          </button>
        )}
      </div>
      {info && steps.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Applied Steps">
          {steps.map((s, i) => (
            <button
              key={`${s.name}-${i}`}
              type="button"
              onClick={() => setStepIdx(i)}
              aria-pressed={i === shownIdx}
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${i === shownIdx ? 'border-accent text-accent bg-[var(--tag-bg)]' : 'border-card-border text-text-secondary hover:text-text-primary'} ${s.error ? 'text-[var(--warn)]' : ''}`}
            >
              {i + 1}. {s.name}
            </button>
          ))}
        </div>
      )}
      {resultError && <ErrorBox text={resultError} title={shown ? `Bước "${shown.name}" bị lỗi` : 'Lỗi'} />}
      {!resultError && resultValue !== null && resultValue !== undefined && (
        resultValue instanceof MTable ? (
          <MiniTable table={resultValue} max={30} caption={shown ? `Kết quả tại bước ${shown.name}` : undefined} />
        ) : (
          <ValueView value={resultValue} />
        )
      )}
    </div>
  );
}
