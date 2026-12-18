import { useMemo, useRef } from 'react';
import { highlight } from '../../lib/highlight';

// Lightweight code editor (SQL by default, DAX with lang="dax"): a transparent textarea over a highlighted <pre>.
// Keys: Tab = 2 spaces (Esc then Tab leaves the editor), Ctrl/Cmd+Enter = run,
// Ctrl/Cmd+Shift+Enter = submit.

const LINE = 1.6; // rem, must match .sql-editor line-height
const PAD = 14; // px, vertical padding

export default function SqlEditor({ value, onChange, onRun, onSubmit, minLines = 10, label = 'Truy vấn SQL', lang = 'sql' }) {
  const ta = useRef(null);
  const pre = useRef(null);
  const escaped = useRef(false);
  const html = useMemo(() => highlight(value + '\n', lang), [value, lang]);
  const lines = Math.max(minLines, value.split('\n').length + 1);

  const sync = () => {
    if (pre.current && ta.current) {
      pre.current.scrollTop = ta.current.scrollTop;
      pre.current.scrollLeft = ta.current.scrollLeft;
    }
  };

  const insert = (text, start, end) => {
    const el = ta.current;
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + text.length;
    });
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) onSubmit?.();
      else onRun?.();
      return;
    }
    if (e.key === 'Escape') {
      escaped.current = true;
      return;
    }
    if (e.key === 'Tab' && !escaped.current && !e.shiftKey) {
      e.preventDefault();
      const { selectionStart, selectionEnd } = e.currentTarget;
      insert('  ', selectionStart, selectionEnd);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      // keep the indentation of the current line
      const { selectionStart, selectionEnd } = e.currentTarget;
      const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
      const indent = value.slice(lineStart, selectionStart).match(/^\s*/)[0];
      if (indent) {
        e.preventDefault();
        insert('\n' + indent, selectionStart, selectionEnd);
      }
    }
    escaped.current = false;
  };

  return (
    <div className="sql-editor code-block" style={{ height: `calc(${lines * LINE}rem + ${PAD * 2}px)` }}>
      <pre ref={pre} aria-hidden="true">
        <code className={`hljs language-${lang}`} dangerouslySetInnerHTML={{ __html: html || '' }} />
      </pre>
      <textarea
        ref={ta}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onScroll={sync}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        wrap="off"
        aria-label={label}
      />
    </div>
  );
}
