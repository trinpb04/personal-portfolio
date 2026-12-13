import { useState } from 'react';
import { Play, Loader2, RotateCcw } from 'lucide-react';
import SqlEditor from './SqlEditor';
import ResultTable from './ResultTable';
import { runQuery, isTimeout, TIMEOUT_SECONDS, DIALECTS } from '../../lib/sql/client';
import { useDialect } from '../../lib/sql/practiceStore';
import { parseSqlRun } from '../../lib/sql/sqlrun';

// Runnable example block in lesson markdown (```sqlrun), see lib/sql/sqlrun.js.

export default function SqlRunner({ body }) {
  const [dialect] = useDialect();
  const [orig] = useState(() => parseSqlRun(body));
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);

  const code = edits[dialect] ?? orig[dialect];
  const changed = edits[dialect] !== undefined && edits[dialect] !== orig[dialect];
  const label = DIALECTS.find((d) => d.id === dialect)?.label;

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setOutput({ result: await runQuery(dialect, code), dialect });
    } catch (e) {
      setOutput({ error: isTimeout(e) ? `Truy vấn chạy quá ${TIMEOUT_SECONDS} giây nên đã bị dừng.` : e.message, dialect });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="not-prose my-6 rounded-2xl border border-card-border bg-card p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
        <span className="font-mono font-bold uppercase tracking-widest text-accent">Chạy thử</span>
        <span>
          {label}
          {orig.split ? ' (câu lệnh riêng cho hệ này)' : ''}
        </span>
        <span className="ml-auto hidden sm:inline">Sửa thoải mái rồi bấm Chạy · Ctrl+Enter</span>
      </div>
      <SqlEditor value={code} onChange={(v) => setEdits((e) => ({ ...e, [dialect]: v }))} onRun={run} minLines={Math.min(8, code.split('\n').length + 1)} label="Ví dụ SQL" />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-10 text-sm font-semibold text-[var(--background)] hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} Chạy
        </button>
        {changed && (
          <button
            type="button"
            onClick={() => setEdits((e) => ({ ...e, [dialect]: undefined }))}
            className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-10"
          >
            <RotateCcw size={14} /> Về câu gốc
          </button>
        )}
      </div>
      {output?.error && (
        <pre className="rounded-xl border p-3 text-sm whitespace-pre-wrap font-mono" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)', color: 'var(--bad)' }}>
          {output.error}
        </pre>
      )}
      {output?.result && <ResultTable key={output.result.ms} result={output.result} />}
    </div>
  );
}
