import { useState } from 'react';
import DiagramFigure from './DiagramFigure';
import MermaidWorkbench from './MermaidWorkbench';
import { mermaidToDiagram } from '../../lib/diagram/mermaid';

// Lesson widgets (see components/Markdown.jsx):
//   ```diagram caption="..."   a figure written in Mermaid (with :::kind and %% @pos), read-only
//   ```mermaid                 editable Mermaid with a live drawing

const shownSource = (text) =>
  text
    .split('\n')
    .filter((l) => !/^\s*%%\s*@pos\b/.test(l))
    .join('\n')
    .trim();

function Figure({ body, meta }) {
  const caption = meta.match(/caption="([^"]*)"/)?.[1] || '';
  let diagram = null;
  let error = null;
  try {
    diagram = mermaidToDiagram(body).diagram;
  } catch (err) {
    error = err.message;
  }
  if (error) return <p className="dg-mermaid-error rounded-xl my-5">Sơ đồ trong bài bị lỗi: {error}</p>;
  return <DiagramFigure diagram={diagram} source={shownSource(body)} caption={caption} name={caption || 'Sơ đồ trong bài'} />;
}

function Live({ body }) {
  const [code, setCode] = useState(body);
  return <MermaidWorkbench value={code} onChange={setCode} onReset={code !== body ? () => setCode(body) : null} minLines={Math.min(14, Math.max(6, body.split('\n').length))} />;
}

export default function DiagramRunner({ lang, body, meta = '' }) {
  return lang === 'mermaid' ? <Live body={body} /> : <Figure body={body} meta={meta} />;
}
