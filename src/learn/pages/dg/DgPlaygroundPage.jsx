import { useRef, useState } from 'react';
import { Plus, Pencil, Trash2, LayoutTemplate, PencilRuler, FileCode2 } from 'lucide-react';
import { Header, Footer } from '../../components/ui';
import DiagramEditor from '../../components/diagram/DiagramEditor';
import MermaidWorkbench from '../../components/diagram/MermaidWorkbench';
import { loadBoards, saveBoards, currentBoard, setCurrentBoard, newBoardId } from '../../lib/diagram/boards';
import { emptyDiagram } from '../../lib/diagram/model';
import { mermaidToDiagram } from '../../lib/diagram/mermaid';
import { readJSON, writeJSON } from '../../lib/storage';
import { TEMPLATES } from '../../tracks/diagram/templates';
import { DgTabs } from './shared';

const MERMAID_KEY = 'learn:dg:mermaid';
const MERMAID_START = `flowchart LR
    src[sales.csv]:::file --> clean[Làm sạch bằng Python]:::notebook
    clean --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Báo cáo Power BI]:::report`;

export default function DgPlaygroundPage() {
  const [boards, setBoards] = useState(loadBoards);
  const [current, setCurrent] = useState(() => {
    const id = currentBoard();
    const list = loadBoards();
    return list.some((b) => b.id === id) ? id : list[0].id;
  });
  const [version, setVersion] = useState(0);
  const [mode, setMode] = useState('draw');
  const [code, setCode] = useState(() => readJSON(MERMAID_KEY, null) ?? MERMAID_START);
  const timer = useRef(null);
  const board = boards.find((b) => b.id === current) || boards[0];

  const persist = (list) => {
    setBoards(list);
    saveBoards(list);
  };
  const open = (id) => {
    setCurrent(id);
    setCurrentBoard(id);
    setVersion((v) => v + 1);
  };
  const onChange = (diagram) => {
    clearTimeout(timer.current);
    const id = board.id;
    timer.current = setTimeout(() => {
      const list = loadBoards().map((b) => (b.id === id ? { ...b, diagram, updatedAt: new Date().toISOString() } : b));
      saveBoards(list);
      setBoards(list);
    }, 300);
  };
  const add = (name, diagram) => {
    const list = loadBoards();
    const id = newBoardId(list);
    persist([...list, { id, name, diagram, updatedAt: new Date().toISOString() }]);
    open(id);
    setMode('draw');
  };
  const rename = () => {
    const name = window.prompt('Tên bảng vẽ:', board.name);
    if (!name?.trim()) return;
    persist(loadBoards().map((b) => (b.id === board.id ? { ...b, name: name.trim() } : b)));
  };
  const remove = () => {
    if (!window.confirm(`Xóa bảng "${board.name}"? Không hoàn tác được (xuất ra tệp trước nếu cần).`)) return;
    const rest = loadBoards().filter((b) => b.id !== board.id);
    const list = rest.length ? rest : [{ id: 'b1', name: 'Bảng vẽ 1', diagram: emptyDiagram(), updatedAt: new Date().toISOString() }];
    persist(list);
    open(list[0].id);
  };
  const onCode = (v) => {
    setCode(v);
    writeJSON(MERMAID_KEY, v);
  };

  return (
    <>
      <Header crumbs={[{ label: 'Vẽ sơ đồ', to: '#/diagram' }, { label: 'Bảng vẽ' }]} />
      <DgTabs active="playground" />
      <main className="flex-1 max-w-[1700px] w-full mx-auto px-3 sm:px-5 pt-4 pb-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="dg-seg" role="tablist" aria-label="Cách vẽ">
            <button type="button" role="tab" aria-selected={mode === 'draw'} className={mode === 'draw' ? 'is-on' : ''} onClick={() => setMode('draw')}>
              <PencilRuler size={14} className="inline mr-1" /> Kéo thả
            </button>
            <button type="button" role="tab" aria-selected={mode === 'mermaid'} className={mode === 'mermaid' ? 'is-on' : ''} onClick={() => setMode('mermaid')}>
              <FileCode2 size={14} className="inline mr-1" /> Viết Mermaid
            </button>
          </div>
          {mode === 'draw' && (
            <>
              <label className="sr-only" htmlFor="dg-board">Bảng vẽ đang mở</label>
              <select id="dg-board" className="learn-input dg-input w-auto max-w-64" value={board.id} onChange={(e) => open(e.target.value)}>
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <button type="button" className="dg-btn" onClick={() => add(`Bảng vẽ ${boards.length + 1}`, emptyDiagram())}><Plus size={14} /> Bảng mới</button>
              <button type="button" className="dg-btn" onClick={rename}><Pencil size={14} /> Đổi tên</button>
              <button type="button" className="dg-btn" onClick={remove}><Trash2 size={14} /> Xóa</button>
              <span className="flex-1" />
              <label className="inline-flex items-center gap-2 text-sm text-text-secondary">
                <LayoutTemplate size={15} /> Mẫu:
                <select
                  className="learn-input dg-input w-auto"
                  value=""
                  onChange={(e) => {
                    const t = TEMPLATES.find((x) => x.id === e.target.value);
                    if (t) add(t.name, mermaidToDiagram(t.source).diagram);
                  }}
                >
                  <option value="">Mở bản sao của mẫu...</option>
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>

        {mode === 'draw' ? (
          <DiagramEditor key={`${board.id}-${version}`} initial={board.diagram} onChange={onChange} height={720} wheelPan name={board.name} />
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-text-secondary">Viết flowchart hoặc erDiagram; hình vẽ lại khi bạn gõ. Bấm Mở trong bảng vẽ để chuyển thành một bảng kéo thả. Code được lưu trên trình duyệt này.</p>
            <MermaidWorkbench value={code} onChange={onCode} onReset={code !== MERMAID_START ? () => onCode(MERMAID_START) : null} minLines={16} name="Từ Mermaid" />
          </div>
        )}
      </main>
      <Footer>
        <p>Bảng vẽ chạy hoàn toàn trên trình duyệt; các bảng chỉ lưu trên máy này. Muốn giữ lâu dài hay chia sẻ thì Xuất ra tệp draw.io, PNG hoặc code Mermaid.</p>
      </Footer>
    </>
  );
}
