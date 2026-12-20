import { Suspense, use, useState } from 'react';
import { RotateCcw, ExternalLink } from 'lucide-react';
import ReportLab from './ReportLab';
import { ErrorBox } from '../pq/DataGrid';
import { loadModelBase } from '../../lib/pbi/base';
import { makeReport } from '../../lib/pbi/report';
import { parsePbiReport, REPORT_HANDOFF } from '../../lib/pbi/handoff';
import { href } from '../../lib/router';

// ```pbireport block of a lesson: a report page with its own state.
function Lab({ cfg }) {
  const base = use(loadModelBase());
  const [start] = useState(() => makeReport(cfg.start));
  const [report, setReport] = useState(start);
  const [key, setKey] = useState(0);
  const openPlayground = () => {
    sessionStorage.setItem(REPORT_HANDOFF, JSON.stringify(report));
    window.location.hash = href('powerbi', 'playground').replace(/^#/, '');
  };
  return (
    <div className="my-5">
      <ReportLab key={key} base={base} report={report} onChange={setReport} readOnly={cfg.readOnly} fit />
      <div className="flex flex-wrap gap-2 mt-2 text-sm">
        {!cfg.readOnly && (
          <button
            type="button"
            onClick={() => {
              setReport(start);
              setKey((k) => k + 1);
            }}
            className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-9 px-1"
          >
            <RotateCcw size={14} /> Về báo cáo ban đầu
          </button>
        )}
        <button type="button" onClick={openPlayground} className="inline-flex items-center gap-1.5 text-text-secondary hover:text-accent min-h-9 px-1">
          <ExternalLink size={14} /> Mở trong trình mô phỏng
        </button>
      </div>
    </div>
  );
}

export default function ReportRunner({ body }) {
  const [cfg] = useState(() => {
    try {
      return parsePbiReport(body);
    } catch (e) {
      return { error: e.message };
    }
  });
  if (cfg.error) return <ErrorBox text={`Khối pbireport lỗi: ${cfg.error}`} />;
  return (
    <Suspense fallback={<p className="text-sm text-text-secondary my-5">Đang tải báo cáo...</p>}>
      <Lab cfg={cfg} />
    </Suspense>
  );
}
