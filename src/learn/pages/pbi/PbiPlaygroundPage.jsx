import { Suspense, use, useRef, useState } from 'react';
import { RotateCcw, Info, Filter, Network } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import PqEditor from '../../components/pq/PqEditor';
import ModelLab from '../../components/pbi/ModelLab';
import { loadModelBase } from '../../lib/pbi/base';
import { fullState } from '../../lib/pbi/model';
import { PLAYGROUND_HANDOFF, MODEL_HANDOFF } from '../../lib/pbi/handoff';
import { FILES } from '../../tracks/powerbi/files';
import { newSourceQuery } from '../../lib/pq/editor';
import { uniqueQueryName } from '../../lib/pq/query';
import { loadCode, saveCode } from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { PbiTabs, FilesPanel } from './shared';

function defaultQueries() {
  return newSourceQuery([], FILES, 'orders_2025_01.csv').queries;
}

// Queries handed over by a lesson's "Mở trong trình mô phỏng" button are added to the
// learner's playground (renamed if the name is taken) and opened.
function initial() {
  let queries = loadCode('playground') ?? defaultQueries();
  let active = queries[0]?.name;
  try {
    const raw = sessionStorage.getItem(PLAYGROUND_HANDOFF);
    if (raw) {
      sessionStorage.removeItem(PLAYGROUND_HANDOFF);
      const h = JSON.parse(raw);
      const rename = {};
      for (const q of h.queries) {
        const same = queries.find((x) => x.name === q.name);
        if (same && same.code === q.code) continue;
        const name = same ? uniqueQueryName(queries, q.name) : q.name;
        rename[q.name] = name;
        queries = [...queries, { name, code: q.code }];
      }
      active = rename[h.active] || h.active;
    }
  } catch {
    // ignore a broken handoff
  }
  return { queries, active };
}

// Model view playground: the full model of the DAX track plus the Staff table; a model handed
// over by a lesson replaces it (the learner's own model is kept until then).
function modelInitial(base) {
  try {
    const raw = sessionStorage.getItem(MODEL_HANDOFF);
    if (raw) {
      sessionStorage.removeItem(MODEL_HANDOFF);
      const handed = JSON.parse(raw);
      saveCode('playground-model', handed);
      return handed;
    }
  } catch {
    // ignore a broken handoff
  }
  const saved = loadCode('playground-model');
  return saved && Array.isArray(saved.rels) ? saved : fullState(base);
}

function ModelPlayground() {
  const base = use(loadModelBase());
  const [state, setState] = useState(() => modelInitial(base));
  const [key, setKey] = useState(0);
  const timer = useRef(null);
  const onChange = (s) => {
    setState(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveCode('playground-model', s), 400);
  };
  const reset = () => {
    if (!window.confirm('Đưa mô hình về bản đầy đủ ban đầu (xóa role và thay đổi của bạn)?')) return;
    setState(fullState(base));
    saveCode('playground-model', null);
    setKey((k) => k + 1);
  };
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-text-secondary max-w-3xl">
          Kéo một cột thả lên cột của bảng khác để tạo quan hệ, bấm vào cột để đặt Sort by column hoặc ẩn cột, nút ⋯ trên thẻ bảng để Mark as date table. Tạo role trong Quản lý role rồi Xem dưới quyền để thử RLS. Visual kiểm tra bên phải tính lại theo mô hình của bạn.
        </p>
        <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-10">
          <RotateCcw size={14} /> Bắt đầu lại
        </button>
      </div>
      <ModelLab key={key} base={base} state={state} onChange={onChange} height={700} />
      <aside className="rounded-2xl border border-card-border bg-card p-5 text-sm text-text-secondary space-y-2">
        <p className="flex items-center gap-2 font-semibold text-text-primary"><Info size={16} className="text-accent" /> Khác với bản thật</p>
        <p>Dữ liệu là mô hình bán hàng của khóa DAX (Sales, Product, Customer, Date, Stock, Target) cộng bảng Staff cho RLS động. Trình mô phỏng hỗ trợ quan hệ nhiều - một và một - một; quan hệ nhiều - nhiều chưa có. Bộ lọc RLS lan theo quan hệ từ phía một sang phía nhiều như mặc định của Power BI.</p>
      </aside>
    </>
  );
}

export default function PbiPlaygroundPage() {
  const [init] = useState(initial);
  const [queries, setQueries] = useState(init.queries);
  const [key, setKey] = useState(0);
  const [mode, setMode] = useState(() => (sessionStorage.getItem(MODEL_HANDOFF) ? 'model' : 'pq'));
  // both modes stay mounted once opened, so switching never loses unsaved edits
  const [modelOpened, setModelOpened] = useState(mode === 'model');
  const timer = useRef(null);

  const onChange = (qs) => {
    setQueries(qs);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveCode('playground', qs), 400);
  };

  const reset = () => {
    if (!window.confirm('Xóa mọi query trong trình mô phỏng và bắt đầu lại?')) return;
    const qs = defaultQueries();
    setQueries(qs);
    saveCode('playground', null);
    setKey((k) => k + 1);
  };

  return (
    <>
      <Header crumbs={[{ label: 'Power BI', to: href('powerbi') }, { label: 'Trình mô phỏng' }]} />
      <PbiTabs active="playground" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-5">
        <h1 className="font-display text-3xl font-bold text-text-primary">Trình mô phỏng Power BI</h1>
        <div role="tablist" aria-label="Chế độ" className="inline-flex rounded-xl border border-card-border bg-card p-1 gap-1">
          {[
            ['pq', 'Power Query', Filter],
            ['model', 'Mô hình & RLS', Network],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
                if (id === 'model') setModelOpened(true);
              }}
              className={`inline-flex items-center gap-2 px-4 min-h-10 rounded-lg text-sm font-semibold ${mode === id ? 'bg-accent text-[var(--background)]' : 'text-text-secondary hover:text-text-primary'}`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
        {modelOpened && (
          <div hidden={mode !== 'model'} className="space-y-5">
            <Suspense fallback={<p className="text-text-secondary">Đang tải mô hình...</p>}>
              <ModelPlayground />
            </Suspense>
          </div>
        )}
        <div hidden={mode !== 'pq'} className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-text-secondary max-w-3xl">
              Làm thử mọi thao tác với các tệp của khóa. Bấm tiêu đề cột để chọn (Ctrl để chọn nhiều), chuột phải để xem thao tác, bấm một bước trong Applied Steps để xem dữ liệu tại bước đó.
            </p>
          </div>
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-accent px-2 min-h-10">
            <RotateCcw size={14} /> Bắt đầu lại
          </button>
        </div>
        <PqEditor key={key} queries={queries} onChange={onChange} files={FILES} sourceFiles={Object.keys(FILES)} initialQuery={init.active} height={700} />
        <section aria-labelledby="pq-files" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <h2 id="pq-files" className="font-display text-xl font-bold text-text-primary mb-3">Các tệp có sẵn</h2>
            <FilesPanel />
          </div>
          <aside className="rounded-2xl border border-card-border bg-card p-5 text-sm text-text-secondary space-y-2 self-start">
            <p className="flex items-center gap-2 font-semibold text-text-primary"><Info size={16} className="text-accent" /> Khác với bản thật</p>
            <p>Đây là trình mô phỏng tự viết: hỗ trợ các thao tác và hàm M thường dùng, chưa có nguồn database, Folder, Web, chưa có query folding.</p>
            <p>Kiểu ngày giờ được rút gọn thành Date. Lưới hiện tối đa 200 dòng đầu, nhưng mọi bước vẫn chạy trên toàn bộ dữ liệu.</p>
            <p>Các query được lưu trên trình duyệt này. Ví dụ trong bài học mở bằng nút "Mở trong trình mô phỏng" sẽ được thêm vào đây.</p>
          </aside>
        </section>
        </div>
      </main>
      <Footer>
        <p>Trình mô phỏng và dữ liệu do mình tự soạn để học, không phải Power Query thật của Microsoft.</p>
      </Footer>
    </>
  );
}
