import { useEffect, useRef, useState } from 'react';
import { Play, Loader2 } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import SqlEditor from '../../components/sql/SqlEditor';
import DaxOutput from '../../components/dax/DaxResult';
import { daxQuery, daxErrorText, preloadDax } from '../../lib/dax/client';
import { loadCode, saveCode } from '../../lib/dax/practiceStore';
import { href } from '../../lib/router';
import { DaxTabs, ModelPanel } from './shared';

const DEFAULT = `// DAX query view: viết truy vấn bắt đầu bằng EVALUATE.
DEFINE
    MEASURE Sales[Biên LN %] = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
EVALUATE
SUMMARIZECOLUMNS (
    'Date'[Year],
    Product[Category],
    "Doanh thu", [Total Sales],
    "Biên", [Biên LN %]
)
ORDER BY 'Date'[Year], [Doanh thu] DESC
`;

const EXAMPLES = [
  { label: 'Xem bảng Sales', code: 'EVALUATE\nTOPN ( 20, Sales, Sales[OrderDate], DESC )\n' },
  { label: 'Doanh thu theo tháng', code: "EVALUATE\nSUMMARIZECOLUMNS (\n    'Date'[YearMonth],\n    \"Doanh thu\", [Total Sales],\n    \"YTD\", TOTALYTD ( [Total Sales], 'Date'[Date] )\n)\nORDER BY 'Date'[YearMonth]\n" },
  { label: 'Top khách', code: 'EVALUATE\nTOPN (\n    10,\n    ADDCOLUMNS ( VALUES ( Customer[CustomerName] ), "Chi tiêu", [Total Sales] ),\n    [Chi tiêu]\n)\nORDER BY [Chi tiêu] DESC\n' },
  { label: 'Một giá trị', code: 'EVALUATE\n{ [Total Sales] }\n' },
];

export default function DaxPlaygroundPage({ track }) {
  const [code, setCode] = useState(() => loadCode('playground') ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    preloadDax();
  }, []);

  const onCode = (v) => {
    setCode(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveCode('playground', v), 400);
  };

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setOutput({ result: await daxQuery(code) });
    } catch (e) {
      setOutput({ error: daxErrorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header crumbs={[{ label: 'DAX', to: href('dax') }, { label: 'Sân chơi' }]} />
      <DaxTabs active="playground" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-8 pb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary">Sân chơi DAX</h1>
        <p className="mt-2 text-text-secondary max-w-3xl">
          Giống DAX query view trong Power BI Desktop: chạy truy vấn EVALUATE trên mô hình của khóa, thử measure tạm bằng DEFINE MEASURE. Trình giả lập hỗ trợ khoảng 200 hàm DAX thường dùng; hàm chưa hỗ trợ sẽ báo lỗi rõ ràng.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section className="min-w-0 space-y-3" aria-label="Truy vấn">
            <SqlEditor value={code} onChange={onCode} onRun={run} minLines={12} lang="dax" label="Truy vấn DAX" />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={run}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 min-h-11 font-semibold text-[var(--background)] hover:opacity-90 disabled:opacity-60"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Chạy
              </button>
              <span className="text-xs text-text-secondary">Tab chọn gợi ý · Ctrl+Enter chạy</span>
              <span className="text-xs text-text-secondary ml-auto">Ví dụ:</span>
              {EXAMPLES.map((x) => (
                <button key={x.label} type="button" onClick={() => onCode(x.code)} className="text-xs font-semibold text-accent hover:underline min-h-9">
                  {x.label}
                </button>
              ))}
            </div>
            {output?.error && (
              <pre className="rounded-xl border p-3 text-sm whitespace-pre-wrap font-mono" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)', color: 'var(--bad)' }}>
                {output.error}
              </pre>
            )}
            {output?.result && <DaxOutput key={output.result.ms} output={output.result} />}
          </section>

          <aside className="min-w-0 space-y-2" aria-label="Mô hình">
            <h2 className="font-display font-bold text-xl text-text-primary">Mô hình: cửa hàng bán lẻ 2024 đến 2025</h2>
            <p className="text-sm text-text-secondary">Mô hình sao 6 bảng, dữ liệu giả lập. Bảng Date được đánh dấu là Date table.</p>
            <ModelPanel schema={track.schema} />
          </aside>
        </div>
      </main>
      <Footer>
        <p>DAX chạy bằng trình giả lập JavaScript tự viết, ngay trên trình duyệt của bạn. Đây không phải engine VertiPaq thật của Power BI.</p>
      </Footer>
    </>
  );
}
