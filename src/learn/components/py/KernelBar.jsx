import { useEffect, useState } from 'react';
import { PlayCircle, RotateCcw, Square, Loader2 } from 'lucide-react';
import { useKernel, bootKernel, resetNamespace, interruptKernel } from '../../lib/py/client';
import { runAll, cellCount } from '../../lib/py/notebook';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Lazily loaded cells register a moment after the page renders: wait until their number settles.
async function cellsSettled(ns) {
  let last = -1;
  for (let i = 0; i < 40; i++) {
    const n = cellCount(ns);
    if (n > 0 && n === last) return;
    last = n;
    await wait(150);
  }
}

export function KernelStatus() {
  const k = useKernel();
  let dot = 'var(--text-secondary)';
  let text = 'Python chưa chạy';
  if (k.status === 'loading') {
    dot = 'var(--secondary)';
    text = k.text || 'Đang khởi động Python...';
  } else if (k.status === 'busy') {
    dot = 'var(--secondary)';
    text = k.text || 'Đang chạy...';
  } else if (k.status === 'ready') {
    dot = 'var(--ok)';
    text = 'Python sẵn sàng';
  } else if (k.status === 'error') {
    dot = 'var(--bad)';
    text = k.error;
  }
  return (
    <span className="py-status" role="status">
      {k.status === 'loading' || k.status === 'busy' ? <Loader2 size={13} className="animate-spin" style={{ color: dot }} /> : <span className="status-dot" style={{ background: dot }} />}
      <span>{text}</span>
    </span>
  );
}

// Toolbar of a notebook: status, Run all, Restart, Stop. With autoRun the cells run once on open.
export default function KernelBar({ ns, autoRun = false, children }) {
  const k = useKernel();
  const [runningAll, setRunningAll] = useState(false);

  const runEverything = async (fresh) => {
    setRunningAll(true);
    try {
      await bootKernel();
      if (fresh) await resetNamespace(ns);
      await cellsSettled(ns);
      await runAll(ns);
    } catch {
      /* the status line shows the error */
    } finally {
      setRunningAll(false);
    }
  };

  useEffect(() => {
    if (!autoRun) return undefined;
    let alive = true;
    (async () => {
      await wait(0);
      if (alive) runEverything(true);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ns, autoRun]);

  const busy = k.status === 'busy' || k.status === 'loading';
  return (
    <div className="py-kernel-bar">
      <KernelStatus />
      <span className="flex-1" />
      <button type="button" className="py-bar-btn" onClick={() => runEverything(false)} disabled={runningAll}>
        <PlayCircle size={14} /> Chạy tất cả
      </button>
      <button type="button" className="py-bar-btn" onClick={() => runEverything(true)} disabled={runningAll} title="Xóa mọi biến của notebook rồi chạy lại từ đầu">
        <RotateCcw size={14} /> Chạy lại từ đầu
      </button>
      <button type="button" className="py-bar-btn" onClick={interruptKernel} disabled={!busy} title="Dừng cell đang chạy (mọi biến sẽ mất)">
        <Square size={13} /> Dừng
      </button>
      {children}
    </div>
  );
}
