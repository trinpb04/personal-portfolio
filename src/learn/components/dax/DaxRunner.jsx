import { useState } from 'react';
import { Play, Loader2, RotateCcw } from 'lucide-react';
import SqlEditor from '../sql/SqlEditor';
import DaxOutput, { VisualSpec } from './DaxResult';
import { daxQuery, daxMeasure, daxErrorText, parseDaxRun } from '../../lib/dax/client';

// Runnable example block in lesson markdown (```daxrun), see lib/dax/client.js parseDaxRun.

export default function DaxRunner({ body }) {
  const [orig] = useState(() => parseDaxRun(body));
  const [code, setCode] = useState(orig.code);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);
  const isMeasure = orig.kind === 'measure';

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setOutput({ result: isMeasure ? await daxMeasure(code, orig.visual) : await daxQuery(code) });
    } catch (e) {
      setOutput({ error: daxErrorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="not-prose my-6 rounded-2xl border border-card-border bg-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        <span className="font-mono font-bold uppercase tracking-widest text-accent">Chạy thử DAX</span>
        <span>{isMeasure ? 'Measure trong một ma trận' : 'Truy vấn DAX'}</span>
        <span className="ml-auto hidden sm:inline">Sửa thoải mái rồi bấm Chạy · Ctrl+Enter</span>
      </div>
      {isMeasure && (
        <div className="rounded-xl border border-card-border bg-[var(--surface-low)] px-3 py-2">
          <VisualSpec visual={orig.visual} />
        </div>
      )}
      <SqlEditor value={code} onChange={setCode} onRun={run} lang="dax" label="Ví dụ DAX" minLines={Math.min(8, code.split('\n').length + 1)} />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-10 text-sm font-semibold text-[var(--background)] hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} Chạy
        </button>
        {code !== orig.code && (
          <button type="button" onClick={() => setCode(orig.code)} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-10">
            <RotateCcw size={14} /> Về công thức gốc
          </button>
        )}
      </div>
      {output?.error && (
        <pre className="rounded-xl border p-3 text-sm whitespace-pre-wrap font-mono" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)', color: 'var(--bad)' }}>
          {output.error}
        </pre>
      )}
      {output?.result && <DaxOutput key={output.result.ms} output={output.result} />}
    </div>
  );
}
