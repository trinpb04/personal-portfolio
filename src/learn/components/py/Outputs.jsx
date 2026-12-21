import { AlertTriangle, Lightbulb } from 'lucide-react';
import { errorHint } from '../../lib/py/notebook';

// pandas' HTML carries a <style scoped> block that browsers apply page-wide: drop it, learn.css styles .dataframe
const cleanHtml = (html) => html.replace(/<style[\s\S]*?<\/style>/gi, '');

export function ErrorOutput({ error, children }) {
  const hint = errorHint(error);
  return (
    <div className="py-error" role="alert">
      <p className="py-error-title">
        <AlertTriangle size={15} /> {error.ename}
        {error.line ? <span className="py-error-line">dòng {error.line}</span> : null}
      </p>
      {error.traceback ? <pre>{error.traceback}</pre> : <p className="py-error-msg">{error.evalue}</p>}
      {hint && (
        <p className="py-error-hint">
          <Lightbulb size={14} /> {hint}
        </p>
      )}
      {children}
    </div>
  );
}

export default function Outputs({ result, children }) {
  if (!result) return null;
  const { outputs = [], error } = result;
  if (!outputs.length && !error) return null;
  return (
    <div className="py-out">
      {outputs.map((o, i) => {
        if (o.type === 'stream') return <pre key={i} className={o.name === 'stderr' ? 'py-stream py-stderr' : 'py-stream'}>{o.text}</pre>;
        if (o.type === 'html') return <div key={i} className="py-html" dangerouslySetInnerHTML={{ __html: cleanHtml(o.html) }} />;
        if (o.type === 'image') return <img key={i} className="py-img" src={`data:image/png;base64,${o.png}`} alt="Biểu đồ do cell vẽ" />;
        return <pre key={i} className="py-text">{o.text}</pre>;
      })}
      {error && <ErrorOutput error={error}>{children}</ErrorOutput>}
    </div>
  );
}
