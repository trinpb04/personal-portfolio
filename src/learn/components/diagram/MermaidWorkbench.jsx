import { useEffect, useState } from 'react';
import { PencilRuler, ExternalLink, RotateCcw } from 'lucide-react';
import SqlEditor from '../sql/SqlEditor';
import { DiagramPicture } from './DiagramFigure';
import { KINDS } from '../../lib/diagram/model';
import { mermaidToDiagram, mermaidLiveUrl } from '../../lib/diagram/mermaid';
import { openInPlayground } from '../../lib/diagram/boards';

// Mermaid code on the left, the drawing on the right, redrawn a moment after each edit.
// The last good drawing stays while the code has an error, and the error names the line.

const CONTEXT = { kinds: Object.entries(KINDS).map(([id, k]) => [id, k.label]) };

function render(text) {
  try {
    return { diagram: mermaidToDiagram(text).diagram, error: null };
  } catch (err) {
    return { diagram: null, error: err.message };
  }
}

export default function MermaidWorkbench({ value, onChange, onReset, minLines = 8, name = 'Sơ đồ Mermaid', label = 'Code Mermaid' }) {
  const [view, setView] = useState(() => render(value));
  useEffect(() => {
    const t = setTimeout(() => {
      const r = render(value);
      setView((prev) => (r.error ? { diagram: prev.diagram, error: r.error } : r));
    }, 250);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className="dg-figure not-prose">
      <div className="dg-mermaid">
        <div className="dg-mermaid-code">
          <SqlEditor value={value} onChange={onChange} lang="mermaid" minLines={minLines} label={label} context={CONTEXT} />
        </div>
        <div className="dg-figure-canvas p-3 grid place-items-center min-h-48">
          {view.diagram ? <DiagramPicture diagram={view.diagram} maxHeight={460} /> : <p className="text-sm text-[#5b6470]">Chưa vẽ được: sửa lỗi bên dưới.</p>}
        </div>
      </div>
      {view.error && (
        <p className="dg-mermaid-error" role="status">
          {view.error}
        </p>
      )}
      <div className="dg-figure-bar">
        <span className="dg-figure-caption">Sửa code là hình vẽ lại. Gõ ::: sau một khối để chọn loại hình.</span>
        {onReset && (
          <button type="button" className="dg-btn" onClick={onReset}>
            <RotateCcw size={14} /> Như ban đầu
          </button>
        )}
        <button type="button" className="dg-btn" disabled={!view.diagram || !!view.error} onClick={() => openInPlayground(name, view.diagram)}>
          <PencilRuler size={14} /> Mở trong bảng vẽ
        </button>
        <a className="dg-btn" href={mermaidLiveUrl(value)} target="_blank" rel="noopener noreferrer" title="Mermaid gốc vẽ hơi khác một chút, và có thêm các loại sơ đồ khác">
          <ExternalLink size={14} /> mermaid.live
        </a>
      </div>
    </div>
  );
}
