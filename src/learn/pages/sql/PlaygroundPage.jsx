import { useEffect, useRef, useState } from 'react';
import { Play, Loader2 } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import SqlEditor from '../../components/sql/SqlEditor';
import ResultTable from '../../components/sql/ResultTable';
import DialectSwitch, { EngineNote } from '../../components/sql/DialectSwitch';
import { runQuery, preload, isTimeout, TIMEOUT_SECONDS } from '../../lib/sql/client';
import { useDialect, loadCode, saveCode } from '../../lib/sql/practiceStore';
import { href } from '../../lib/router';
import { TableCard, SqlTabs } from './shared';

const DEFAULT = `-- Sân chơi: chạy bất kỳ truy vấn đọc dữ liệu nào.
SELECT c.city, COUNT(*) AS orders
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
GROUP BY c.city
ORDER BY orders DESC;
`;

const EXAMPLES = [
  { label: 'Đơn mới nhất', sql: 'SELECT *\nFROM orders\nORDER BY order_date DESC\nLIMIT 20;\n' },
  { label: 'Chi tiết một đơn', sql: 'SELECT oi.*, p.product_name\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nWHERE oi.order_id = 1001;\n' },
  { label: 'Sự kiện web của một khách', sql: 'SELECT *\nFROM web_events\nWHERE customer_id = 3\nORDER BY event_time;\n' },
];

const RELATIONS = [
  'orders.customer_id → customers.customer_id',
  'orders.employee_id → employees.employee_id',
  'order_items.order_id → orders.order_id',
  'order_items.product_id → products.product_id',
  'products.category_id → categories.category_id',
  'categories.parent_id → categories.category_id',
  'payments.order_id → orders.order_id',
  'customers.referred_by → customers.customer_id',
  'employees.manager_id → employees.employee_id',
  'web_events.customer_id → customers.customer_id',
  'web_events.product_id → products.product_id',
];

export default function PlaygroundPage({ track }) {
  const [dialect, setDialect] = useDialect();
  const [code, setCode] = useState(() => loadCode('playground', 'any') ?? DEFAULT);
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    preload(dialect);
  }, [dialect]);

  const onCode = (v) => {
    setCode(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveCode('playground', 'any', v), 400);
  };

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setOutput({ result: await runQuery(dialect, code) });
    } catch (e) {
      setOutput({ error: isTimeout(e) ? `Truy vấn chạy quá ${TIMEOUT_SECONDS} giây nên đã bị dừng.` : e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header crumbs={[{ label: 'SQL', to: href('sql') }, { label: 'Sân chơi' }]} />
      <SqlTabs active="playground" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-8 pb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-text-primary">Sân chơi SQL</h1>
        <p className="mt-2 text-text-secondary max-w-3xl">
          Khám phá bộ dữ liệu trước khi làm bài. Dữ liệu ở chế độ chỉ đọc, nên các lệnh INSERT, UPDATE, DELETE sẽ báo lỗi.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section className="min-w-0 space-y-3" aria-label="Truy vấn">
            <div className="flex flex-wrap items-center gap-3">
              <DialectSwitch value={dialect} onChange={setDialect} />
              <span className="text-xs text-text-secondary"><EngineNote dialect={dialect} /></span>
            </div>
            <SqlEditor value={code} onChange={onCode} onRun={run} minLines={10} />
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
                <button key={x.label} type="button" onClick={() => onCode(x.sql)} className="text-xs font-semibold text-accent hover:underline min-h-9">
                  {x.label}
                </button>
              ))}
            </div>
            {output?.error && (
              <pre className="rounded-xl border p-3 text-sm whitespace-pre-wrap font-mono" style={{ borderColor: 'var(--bad)', background: 'var(--bad-bg)', color: 'var(--bad)' }}>
                {output.error}
              </pre>
            )}
            {output?.result && <ResultTable key={output.result.ms} result={output.result} />}
          </section>

          <aside className="min-w-0 space-y-2" aria-label="Bộ dữ liệu">
            <h2 className="font-display font-bold text-xl text-text-primary">Bộ dữ liệu: cửa hàng online năm 2025</h2>
            <p className="text-sm text-text-secondary">8 bảng, dữ liệu giả lập. Kiểu cột hiển thị theo hệ đang chọn.</p>
            {track.schema.map((t) => <TableCard key={`${t.table}-${dialect}`} table={t} dialect={dialect} />)}
            <details className="rounded-xl border border-card-border bg-card px-4 py-3">
              <summary className="cursor-pointer font-semibold text-text-primary">Quan hệ giữa các bảng</summary>
              <ul className="mt-2 space-y-1 font-mono text-xs text-text-secondary">
                {RELATIONS.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </details>
          </aside>
        </div>
      </main>
      <Footer>
        <p>SQL chạy hoàn toàn trên trình duyệt của bạn bằng WebAssembly (sql.js và PGlite).</p>
      </Footer>
    </>
  );
}
