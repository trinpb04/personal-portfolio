import { useState } from 'react';
import { PencilRuler, Code2 } from 'lucide-react';
import { DiagramContent } from './Canvas';
import CodeBlock from '../CodeBlock';
import { bounds, FONT } from '../../lib/diagram/model';
import { openInPlayground } from '../../lib/diagram/boards';

// Read-only picture of a diagram (lessons, solutions). Scales down to the column width, never up.
export function DiagramPicture({ diagram, maxHeight = 520 }) {
  const shown = new Set(diagram.layers.filter((l) => l.visible).map((l) => l.id));
  const nodes = diagram.nodes.filter((n) => shown.has(n.layer));
  const b = nodes.length ? bounds(nodes) : { x: 0, y: 0, w: 200, h: 80 };
  const pad = 20;
  const w = b.w + pad * 2;
  const h = b.h + pad * 2;
  const scale = Math.min(1, maxHeight / h);
  // shrinks to the column, but not below 80% so the text stays readable; wider figures scroll sideways
  return (
    <svg
      viewBox={`${b.x - pad} ${b.y - pad} ${w} ${h}`}
      width={w * scale}
      style={{ maxWidth: '100%', minWidth: Math.min(w * scale, w * 0.8), height: 'auto' }}
      fontFamily={FONT}
      role="img"
      aria-label={`Sơ đồ gồm ${nodes.map((n) => n.label.split('\n')[0]).filter(Boolean).join(', ')}`}
    >
      <DiagramContent diagram={diagram} />
    </svg>
  );
}

// Lesson figure: the picture, plus "open in the editor" and the Mermaid source it was written in.
export default function DiagramFigure({ diagram, source, caption, name = 'Sơ đồ trong bài' }) {
  const [code, setCode] = useState(false);
  return (
    <figure className="dg-figure not-prose">
      <div className="dg-figure-canvas p-3">
        <DiagramPicture diagram={diagram} />
      </div>
      <div className="dg-figure-bar">
        {caption ? <figcaption className="dg-figure-caption">{caption}</figcaption> : <span className="mr-auto" />}
        {source && (
          <button type="button" className="dg-btn" onClick={() => setCode((v) => !v)} aria-expanded={code}>
            <Code2 size={14} /> {code ? 'Ẩn code' : 'Code Mermaid'}
          </button>
        )}
        <button type="button" className="dg-btn" onClick={() => openInPlayground(name, diagram)} title="Mở bản sao trong trang Bảng vẽ để sửa thử">
          <PencilRuler size={14} /> Mở trong bảng vẽ
        </button>
      </div>
      {code && (
        <div className="border-t border-card-border">
          <CodeBlock code={source} lang="mermaid" />
        </div>
      )}
    </figure>
  );
}
