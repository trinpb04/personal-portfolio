import { Suspense, use, useState } from 'react';
import { RotateCcw, ExternalLink } from 'lucide-react';
import ModelLab from './ModelLab';
import { ErrorBox } from '../pq/DataGrid';
import { loadModelBase } from '../../lib/pbi/base';
import { makeState } from '../../lib/pbi/model';
import { parsePbiModel, MODEL_HANDOFF } from '../../lib/pbi/handoff';
import { href } from '../../lib/router';

// ```pbimodel block of a lesson: an interactive Model view with its own state.
function Lab({ cfg }) {
  const base = use(loadModelBase());
  const [start] = useState(() => makeState(base, cfg.start));
  const [state, setState] = useState(start);
  const [key, setKey] = useState(0);
  const openPlayground = () => {
    sessionStorage.setItem(MODEL_HANDOFF, JSON.stringify(state));
    window.location.hash = href('powerbi', 'playground').replace(/^#/, '');
  };
  return (
    <div className="my-5">
      <ModelLab key={key} base={base} state={state} onChange={setState} visuals={cfg.visuals} allowRoles={cfg.roles} height={cfg.height} tables={cfg.tables} />
      <div className="flex flex-wrap gap-2 mt-2 text-sm">
        <button
          type="button"
          onClick={() => {
            setState(start);
            setKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-9 px-1"
        >
          <RotateCcw size={14} /> Về mô hình ban đầu
        </button>
        <button type="button" onClick={openPlayground} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-9 px-1">
          <ExternalLink size={14} /> Mở trong trình mô phỏng
        </button>
      </div>
    </div>
  );
}

export default function ModelRunner({ body }) {
  const [cfg] = useState(() => {
    try {
      return parsePbiModel(body);
    } catch (e) {
      return { error: e.message };
    }
  });
  if (cfg.error) return <ErrorBox text={`Khối pbimodel lỗi: ${cfg.error}`} />;
  return (
    <Suspense fallback={<p className="text-sm text-text-secondary my-5">Đang tải mô hình...</p>}>
      <Lab cfg={cfg} />
    </Suspense>
  );
}
