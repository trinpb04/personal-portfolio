import { useEffect, useRef, useState } from 'react';
import { Plus, Type, Download, FolderOpen, Upload, Trash2, ArrowUp, ArrowDown, Pencil, Check, FileText, Eraser } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import Markdown from '../../components/Markdown';
import PyCell from '../../components/py/PyCell';
import KernelBar from '../../components/py/KernelBar';
import { bootKernel, writeFile, listFiles, useKernel } from '../../lib/py/client';
import { cellsToIpynb, ipynbToCells, ipynbText } from '../../lib/py/ipynb';
import { readJSON, writeJSON, downloadText } from '../../lib/storage';
import { PyTabs, DataPanel } from './shared';

const NS = 'playground';
const KEY = 'learn:py:notebook';

const STARTER = [
  { type: 'markdown', source: '## Notebook của mình\nNotebook trống để thử code. Các tệp dữ liệu của khóa đã có sẵn trong thư mục làm việc, xem danh sách ở cột bên phải.' },
  { type: 'code', source: 'import pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\n\nsales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])\nsales.head()' },
  { type: 'code', source: 'sales.groupby("Channel")["SalesAmount"].sum().sort_values().plot(kind="barh", title="Doanh thu theo kênh")\nplt.show()' },
  { type: 'code', source: '' },
];

let nextId = 1;
const withIds = (list) => list.map((c) => ({ ...c, id: `c${nextId++}` }));

function MarkdownCell({ source, onChange, editing, setEditing }) {
  if (editing) {
    return (
      <div className="py-md-edit">
        <textarea
          className="learn-input font-mono text-sm"
          value={source}
          rows={Math.max(3, source.split('\n').length)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              setEditing(false);
            }
          }}
          aria-label="Nội dung Markdown"
          autoFocus
        />
        <p className="text-xs text-text-secondary mt-1">Markdown: # tiêu đề, **đậm**, `code`, - danh sách. Shift+Enter để xem.</p>
      </div>
    );
  }
  return (
    <div className="py-md-view" onDoubleClick={() => setEditing(true)}>
      {source.trim() ? <Markdown source={source} compact /> : <p className="text-sm text-text-secondary">Ô chữ trống: bấm bút chì để viết.</p>}
    </div>
  );
}

function FilesBox({ refreshKey }) {
  const k = useKernel();
  const [files, setFiles] = useState(null);
  const up = k.status === 'ready' || k.status === 'busy';
  useEffect(() => {
    if (!up) return undefined;
    let alive = true;
    listFiles()
      .then((list) => alive && setFiles(list))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [up, k.generation, refreshKey]);
  if (!files) return null;
  return (
    <div className="rounded-2xl border border-card-border bg-card p-4">
      <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary mb-2">Thư mục làm việc</p>
      <ul className="space-y-1 text-sm font-mono text-text-primary max-h-64 overflow-auto">
        {files.map((f) => (
          <li key={f.path} className="flex justify-between gap-3">
            <span className="truncate">{f.path}</span>
            <span className="text-text-secondary shrink-0">{f.size >= 1024 ? `${Math.round(f.size / 1024)} KB` : `${f.size} B`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PyPlaygroundPage() {
  const [cells, setCells] = useState(() => withIds(readJSON(KEY, null) || STARTER));
  const [editing, setEditing] = useState(() => new Set());
  const [message, setMessage] = useState('');
  const [filesKey, setFilesKey] = useState(0);
  const [version, setVersion] = useState(0); // bump to remount cells after opening a notebook
  const openInput = useRef(null);
  const uploadInput = useRef(null);

  useEffect(() => {
    bootKernel().catch(() => {});
  }, []);

  // Small enough to write on every change, so nothing is lost on a quick reload.
  useEffect(() => {
    writeJSON(KEY, cells.map(({ type, source }) => ({ type, source })));
  }, [cells]);

  const update = (id, source) => setCells((cs) => cs.map((c) => (c.id === id ? { ...c, source } : c)));
  const insertAfter = (id, type) =>
    setCells((cs) => {
      const [cell] = withIds([{ type, source: '' }]);
      const i = id ? cs.findIndex((c) => c.id === id) : cs.length - 1;
      if (type === 'markdown') setEditing((e) => new Set(e).add(cell.id));
      return [...cs.slice(0, i + 1), cell, ...cs.slice(i + 1)];
    });
  const move = (id, d) =>
    setCells((cs) => {
      const i = cs.findIndex((c) => c.id === id);
      const j = i + d;
      if (j < 0 || j >= cs.length) return cs;
      const copy = [...cs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  const remove = (id) => setCells((cs) => (cs.length > 1 ? cs.filter((c) => c.id !== id) : cs));
  const setEdit = (id, on) =>
    setEditing((e) => {
      const n = new Set(e);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });

  // Shift+Enter in the last code cell adds a new one, like Jupyter.
  const afterRun = (id) => {
    if (cells[cells.length - 1]?.id === id) insertAfter(id, 'code');
  };

  const download = () => {
    const list = cells.map(({ type, source }) => ({ type, source }));
    downloadText('notebook.ipynb', ipynbText(cellsToIpynb(list)), 'application/x-ipynb+json');
  };

  const open = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const list = ipynbToCells(await file.text());
      if (!list.length) throw new Error('Notebook không có cell nào.');
      setCells(withIds(list));
      setEditing(new Set());
      setVersion((v) => v + 1);
      setMessage(`Đã mở ${file.name}: ${list.length} cell. Bấm Chạy tất cả để chạy.`);
    } catch (err) {
      setMessage(`Không mở được ${file.name}: ${err.message}`);
    }
  };

  const upload = async (e) => {
    const list = [...(e.target.files || [])];
    e.target.value = '';
    if (!list.length) return;
    try {
      await bootKernel();
      for (const f of list) await writeFile(f.name, await f.arrayBuffer());
      setFilesKey((n) => n + 1);
      setMessage(`Đã tải lên ${list.map((f) => f.name).join(', ')}. Đọc bằng pd.read_csv("${list[0].name}").`);
    } catch (err) {
      setMessage(`Không tải lên được: ${err.message}`);
    }
  };

  const clear = () => {
    if (!window.confirm('Xóa notebook này và bắt đầu lại từ notebook mẫu? Code hiện tại sẽ mất (hãy Tải .ipynb trước nếu cần).')) return;
    setCells(withIds(STARTER));
    setEditing(new Set());
    setVersion((v) => v + 1);
    setMessage('');
  };

  return (
    <>
      <Header crumbs={[{ label: 'Python', to: '#/python' }, { label: 'Notebook' }]} />
      <PyTabs active="playground" />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 pt-6 pb-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
        <section aria-label="Notebook" className="min-w-0 space-y-3">
          <KernelBar ns={NS}>
            <button type="button" className="py-bar-btn" onClick={download}><Download size={14} /> Tải .ipynb</button>
            <button type="button" className="py-bar-btn" onClick={() => openInput.current?.click()}><FolderOpen size={14} /> Mở .ipynb</button>
            <button type="button" className="py-bar-btn" onClick={() => uploadInput.current?.click()}><Upload size={14} /> Tải tệp lên</button>
            <button type="button" className="py-bar-btn" onClick={clear} title="Bắt đầu lại từ notebook mẫu"><Eraser size={14} /> Làm mới</button>
            <input ref={openInput} type="file" accept=".ipynb,application/json" className="hidden" onChange={open} />
            <input ref={uploadInput} type="file" accept=".csv,.txt,.json,.tsv,.xlsx" multiple className="hidden" onChange={upload} />
          </KernelBar>
          {message && <p className="text-sm text-text-secondary" role="status">{message}</p>}

          {cells.map((c, i) => (
            <div key={`${version}-${c.id}`} className="py-nb-cell">
              <div className="py-nb-tools">
                <span className="py-nb-kind">{c.type === 'markdown' ? <><FileText size={12} /> Chữ</> : 'Code'}</span>
                {c.type === 'markdown' && (
                  <button type="button" onClick={() => setEdit(c.id, !editing.has(c.id))} aria-label={editing.has(c.id) ? 'Xem' : 'Sửa'} title={editing.has(c.id) ? 'Xem' : 'Sửa'}>
                    {editing.has(c.id) ? <Check size={14} /> : <Pencil size={14} />}
                  </button>
                )}
                <button type="button" onClick={() => move(c.id, -1)} disabled={i === 0} aria-label="Lên trên" title="Lên trên"><ArrowUp size={14} /></button>
                <button type="button" onClick={() => move(c.id, 1)} disabled={i === cells.length - 1} aria-label="Xuống dưới" title="Xuống dưới"><ArrowDown size={14} /></button>
                <button type="button" onClick={() => remove(c.id)} disabled={cells.length === 1} aria-label="Xóa cell" title="Xóa cell"><Trash2 size={14} /></button>
              </div>
              {c.type === 'markdown' ? (
                <MarkdownCell source={c.source} onChange={(v) => update(c.id, v)} editing={editing.has(c.id)} setEditing={(on) => setEdit(c.id, on)} />
              ) : (
                <PyCell ns={NS} source={c.source} onCodeChange={(v) => update(c.id, v)} onShiftEnter={() => afterRun(c.id)} showReset={false} label={`Cell ${i + 1}`} />
              )}
              <div className="py-nb-add">
                <button type="button" onClick={() => insertAfter(c.id, 'code')}><Plus size={13} /> Code</button>
                <button type="button" onClick={() => insertAfter(c.id, 'markdown')}><Type size={13} /> Chữ</button>
              </div>
            </div>
          ))}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-4">
          <div className="rounded-2xl border border-card-border bg-card p-4 text-sm text-text-secondary space-y-2">
            <p className="text-text-primary font-semibold">Mẹo</p>
            <p><b className="text-text-primary">Shift+Enter</b> chạy cell; ở cell cuối sẽ thêm cell mới. <b className="text-text-primary">Ctrl+Space</b> mở gợi ý code.</p>
            <p>Notebook tự lưu trên trình duyệt này. Biến chỉ sống trong phiên: tải lại trang thì bấm Chạy tất cả.</p>
            <p>Thư viện có sẵn: pandas, numpy, matplotlib, scipy, statsmodels; seaborn tự cài ở lần import đầu. Thư viện khác (thuần Python): chạy <code>import micropip; await micropip.install("tên")</code>.</p>
          </div>
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary mb-2">Dữ liệu của khóa</p>
            <DataPanel />
          </div>
          <FilesBox refreshKey={filesKey} />
        </aside>
      </main>
      <Footer>
        <p>Python chạy bằng Pyodide ngay trên trình duyệt; tệp tải lên chỉ nằm trong bộ nhớ của tab này, không gửi đi đâu.</p>
      </Footer>
    </>
  );
}
