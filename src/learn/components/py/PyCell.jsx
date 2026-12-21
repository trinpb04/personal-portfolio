import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Loader2, ListRestart } from 'lucide-react';
import SqlEditor from '../sql/SqlEditor';
import Outputs from './Outputs';
import { runCell, namespaceNames } from '../../lib/py/client';
import { registerCell, runUpTo, contextFor, setNames } from '../../lib/py/notebook';

// One code cell of a notebook: editor, [n] counter, Run button and outputs.
// Cells that share `ns` share variables; registered cells take part in "Run all".
export default function PyCell({
  ns,
  source,
  onCodeChange,
  onRan,
  onShiftEnter,
  register = true,
  minLines = 2,
  label = 'Code Python',
  showReset = true,
  focusRef,
  expectError = false,
}) {
  const [code, setCode] = useState(source);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const box = useRef(null);
  const latest = useRef({ code, run: null });
  const entry = useRef(null);

  const run = async () => {
    const text = latest.current.code;
    setRunning(true);
    try {
      const res = await runCell(ns, text);
      setResult(res);
      onRan?.(res);
      namespaceNames(ns).then((n) => n && setNames(ns, n));
      return expectError || !res.error;
    } catch (err) {
      const res = { count: null, outputs: [], error: { ename: 'Đã dừng', evalue: err.message, traceback: '' } };
      setResult(res);
      onRan?.(res);
      return false;
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    latest.current.code = code;
    latest.current.run = run;
  });

  useEffect(() => {
    if (!register) return undefined;
    const e = { el: () => box.current, run: () => latest.current.run() };
    entry.current = e;
    return registerCell(ns, e);
  }, [ns, register]);

  const change = (v) => {
    setCode(v);
    onCodeChange?.(v);
  };

  const lines = Math.max(minLines, code.split('\n').length);
  const nameError = result?.error?.ename === 'NameError' && register && !expectError;

  return (
    <div ref={box} className={`py-cell${running ? ' is-running' : ''}`} data-py-cell="">
      {expectError && <p className="py-cell-note">Cell này cố ý gây lỗi để xem thông báo lỗi.</p>}
      <div className="py-cell-row">
        <div className="py-cell-gutter">
          <button type="button" className="py-run" onClick={run} disabled={running} aria-label="Chạy cell (Shift+Enter)" title="Chạy cell (Shift+Enter)">
            {running ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
          </button>
          <span className="py-count" aria-label="Lần chạy">[{running ? '*' : result?.count ?? ' '}]</span>
        </div>
        <div className="py-cell-main" ref={focusRef}>
          <SqlEditor
            value={code}
            onChange={change}
            onRun={run}
            onShiftEnter={() => {
              run();
              onShiftEnter?.();
            }}
            lang="python"
            label={label}
            minLines={lines}
            context={contextFor(ns)}
          />
          {showReset && code !== source && (
            <button type="button" className="py-restore" onClick={() => change(source)}>
              <RotateCcw size={12} /> Khôi phục code gốc
            </button>
          )}
        </div>
      </div>
      <div className="py-cell-out">
        <Outputs result={result}>
          {nameError && (
            <button type="button" className="py-fix" onClick={() => entry.current && runUpTo(ns, entry.current)}>
              <ListRestart size={14} /> Chạy các cell phía trên rồi chạy lại cell này
            </button>
          )}
        </Outputs>
      </div>
    </div>
  );
}
