import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { highlight } from '../../lib/highlight';
import { complete } from '../../lib/completion';

// Lightweight code editor (SQL by default, DAX with lang="dax"): a transparent textarea over a
// highlighted <pre>, with line numbers, indent guides and autocomplete.
// Keys:
//   typing a name shows suggestions; Tab (or click) picks one, Up/Down move, Esc closes, Ctrl+Space opens
//   Tab / Shift+Tab indent or outdent by 4 spaces (also on a multi-line selection)
//   Enter keeps the indentation, and opens a block between ( and )
//   Ctrl/Cmd+Enter = run, Ctrl/Cmd+Shift+Enter = submit, Esc then Tab leaves the editor

const LINE = 1.6; // rem, must match .sql-editor line-height
const PAD = 14; // px, vertical padding
const UNIT = 4; // spaces per indent level
// input types that never open the suggestion list
const NO_TRIGGER = new Set(['insertLineBreak', 'insertParagraph', 'insertFromPaste', 'insertFromDrop']);
const KIND = {
  fn: { tag: 'ƒ', label: 'Hàm' },
  table: { tag: 'T', label: 'Bảng' },
  col: { tag: 'C', label: 'Cột' },
  measure: { tag: 'M', label: 'Measure' },
  var: { tag: 'V', label: 'Biến' },
  kw: { tag: 'K', label: 'Từ khóa' },
};

const leading = (line) => line.match(/^ */)[0].length;

// Vertical guides: one per indent level, merged into runs of consecutive lines.
// A line with only spaces (just indented with Tab or Enter) shows its own guides
// at once; a blank line also takes the smaller indent of its neighbours, so
// guides do not break on it.
function indentGuides(value) {
  const lines = value.split('\n').map((l) => l.replace(/\t/g, ' '.repeat(UNIT)));
  const raw = lines.map((l) => (l.trim() ? leading(l) : -1));
  const levels = raw.map((n, i) => {
    if (n >= 0) return Math.ceil(n / UNIT);
    const own = Math.ceil(lines[i].length / UNIT);
    let p = i - 1;
    while (p >= 0 && raw[p] < 0) p--;
    let q = i + 1;
    while (q < raw.length && raw[q] < 0) q++;
    if (p < 0 || q >= raw.length) return own;
    return Math.max(own, Math.ceil(Math.min(raw[p], raw[q]) / UNIT));
  });
  const runs = [];
  const max = Math.max(0, ...levels);
  for (let k = 0; k < max; k++) {
    let start = -1;
    for (let i = 0; i <= levels.length; i++) {
      const on = i < levels.length && levels[i] > k;
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        runs.push({ k, start, len: i - start });
        start = -1;
      }
    }
  }
  return runs;
}

export default function SqlEditor({ value, onChange, onRun, onSubmit, onShiftEnter, minLines = 10, label = 'Truy vấn SQL', lang = 'sql', context = null, readOnly = false }) {
  const ta = useRef(null);
  const pre = useRef(null);
  const gutter = useRef(null);
  const meas = useRef(null);
  const escaped = useRef(false);
  const programmatic = useRef(false);
  const listRef = useRef(null);
  const [ac, setAc] = useState(null); // { from, to, items, sel }
  const [curLine, setCurLine] = useState(-1);
  const html = useMemo(() => highlight(value + '\n', lang), [value, lang]);
  const guides = useMemo(() => indentGuides(value), [value]);
  const lineCount = value.split('\n').length;
  const lines = Math.max(minLines, lineCount + 1);
  const listId = `ac${useId().replace(/:/g, '')}`;

  const sync = () => {
    if (pre.current && ta.current) {
      pre.current.scrollTop = ta.current.scrollTop;
      pre.current.scrollLeft = ta.current.scrollLeft;
    }
    if (gutter.current && ta.current) gutter.current.style.transform = `translateY(${-ta.current.scrollTop}px)`;
  };

  const trackLine = () => {
    const el = ta.current;
    if (!el) return;
    setCurLine(el.value.slice(0, el.selectionStart).split('\n').length - 1);
  };

  // Replace [start, end) with text through the browser's editing commands so Ctrl+Z still works.
  const replace = (start, end, text, selStart, selEnd = selStart) => {
    const el = ta.current;
    el.focus();
    el.setSelectionRange(start, end);
    programmatic.current = true;
    let ok;
    try {
      ok = text ? document.execCommand('insertText', false, text) : start === end || document.execCommand('delete');
    } catch {
      ok = false;
    }
    programmatic.current = false;
    if (!ok || el.value !== value.slice(0, start) + text + value.slice(end)) {
      onChange(value.slice(0, start) + text + value.slice(end));
      requestAnimationFrame(() => el.setSelectionRange(selStart, selEnd));
    } else {
      el.setSelectionRange(selStart, selEnd);
    }
    trackLine();
  };

  // Screen position of a text offset, measured from the textarea (called from handlers only).
  const caretBox = (text, offset) => {
    const el = ta.current;
    if (!el || !meas.current) return null;
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight);
    const cw = meas.current.getBoundingClientRect().width / 10;
    const before = text.slice(0, offset);
    const line = before.split('\n').length - 1;
    const col = offset - (before.lastIndexOf('\n') + 1);
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + parseFloat(cs.paddingLeft) + col * cw - el.scrollLeft,
      y: rect.top + PAD + (line + 1) * lh - el.scrollTop + 2,
      lh,
      top: rect.top,
      bottom: rect.bottom,
    };
  };

  const openAc = (text, pos, force = false) => {
    const res = complete(lang, text, pos, force, context);
    setAc(res ? { ...res, sel: 0, box: caretBox(text, res.from) } : null);
  };

  const accept = (item) => {
    if (!ac || !item) return;
    let { insert } = item;
    let caret = item.caret ?? insert.length;
    // a function picked right before an existing "(": do not add a second pair
    if (item.fn && value[ac.to] === '(') {
      insert = insert.slice(0, -2);
      caret = insert.length + 1;
    }
    setAc(null);
    replace(ac.from, ac.to, insert, ac.from + caret);
    // picking a table in DAX goes straight on to its columns once "[" is typed; picking a
    // function puts the cursor inside its parentheses
  };

  const handleChange = (e) => {
    onChange(e.target.value);
    if (programmatic.current) return;
    const next = e.target.value;
    const pos = e.target.selectionStart;
    // Decide from the text, not from event.data: Vietnamese input methods
    // (UniKey, Telex IME) send composition text or several characters at once.
    const type = e.nativeEvent?.inputType || '';
    const typed = type
      ? type.startsWith('insert') && !NO_TRIGGER.has(type)
      : next.length > value.length;
    const deleted = type ? type.startsWith('delete') : next.length < value.length;
    if (typed && (lang === 'python' ? /[\w.'"]/ : /[\w.[']/).test(next[pos - 1] || '')) {
      openAc(next, pos);
    } else if (deleted && ac) {
      openAc(next, pos);
    } else {
      setAc(null);
    }
    trackLine();
  };

  // indent or outdent the lines touched by the selection
  const shiftLines = (el, out) => {
    const { selectionStart: s, selectionEnd: t } = el;
    const first = value.lastIndexOf('\n', s - 1) + 1;
    const lastEnd = value.indexOf('\n', t - (t > s && value[t - 1] === '\n' ? 1 : 0));
    const end = lastEnd < 0 ? value.length : lastEnd;
    const block = value.slice(first, end).split('\n');
    let delta0 = 0;
    let total = 0;
    const next = block.map((l, i) => {
      if (out) {
        const n = Math.min(UNIT, leading(l));
        if (i === 0) delta0 = -n;
        total -= n;
        return l.slice(n);
      }
      if (!l.trim() && block.length > 1) return l;
      if (i === 0) delta0 = UNIT;
      total += UNIT;
      return ' '.repeat(UNIT) + l;
    });
    const a = Math.max(first, s + delta0);
    replace(first, end, next.join('\n'), a, Math.max(a, t + total));
  };

  const onKeyDown = (e) => {
    const el = e.currentTarget;
    const { selectionStart: s, selectionEnd: t } = el;

    if (ac) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = ac.items.length;
        setAc({ ...ac, sel: (ac.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n });
        return;
      }
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        accept(ac.items[ac.sel]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setAc(null);
        return;
      }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter'].includes(e.key)) setAc(null);
    }

    if (e.shiftKey && !e.ctrlKey && !e.metaKey && e.key === 'Enter' && onShiftEnter) {
      e.preventDefault();
      onShiftEnter();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) onSubmit?.();
      else onRun?.();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === ' ') {
      e.preventDefault();
      openAc(value, s, true);
      return;
    }
    if (e.key === 'Escape') {
      escaped.current = true;
      return;
    }
    if (e.key === 'Tab' && !escaped.current) {
      e.preventDefault();
      const multi = value.slice(s, t).includes('\n');
      if (e.shiftKey || multi) {
        shiftLines(el, e.shiftKey);
      } else {
        const col = s - (value.lastIndexOf('\n', s - 1) + 1);
        const pad = ' '.repeat(UNIT - (col % UNIT));
        replace(s, t, pad, s + pad.length);
      }
      return;
    }
    if (e.key === 'Backspace' && s === t && s > 0) {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const head = value.slice(lineStart, s);
      // inside the indentation: remove back to the previous indent stop
      if (head.length && /^ +$/.test(head)) {
        e.preventDefault();
        const n = head.length % UNIT || UNIT;
        replace(s - n, s, '', s - n);
        setAc(null);
        return;
      }
      // between an empty pair: remove both
      if ((value[s - 1] === '(' && value[s] === ')') || (value[s - 1] === '[' && value[s] === ']')) {
        e.preventDefault();
        replace(s - 1, s + 1, '', s - 1);
        setAc(null);
        return;
      }
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && s === t) {
      // close a pair automatically when the next character is not part of a word
      const nextCh = value[s] || '';
      if ((e.key === '(' || (e.key === '[' && (lang === 'dax' || lang === 'm' || lang === 'python'))) && /^[\s),\]]?$/.test(nextCh)) {
        e.preventDefault();
        const pair = e.key === '(' ? '()' : '[]';
        replace(s, s, pair, s + 1);
        if (e.key === '[' && lang !== 'python') {
          const text = value.slice(0, s) + pair + value.slice(s);
          openAc(text, s + 1, true);
        } else setAc(null);
        return;
      }
      // type over a closing character that is already there
      if ((e.key === ')' || e.key === ']') && nextCh === e.key) {
        const open = e.key === ')' ? '(' : '[';
        const count = (ch) => value.split(ch).length - 1;
        if (count(open) <= count(e.key)) {
          e.preventDefault();
          el.setSelectionRange(s + 1, s + 1);
          setAc(null);
          return;
        }
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const indent = value.slice(lineStart, s).match(/^\s*/)[0];
      const head = value.slice(lineStart, s);
      const prev = (lang === 'python' ? head.replace(/#.*$/, '') : head).trimEnd().slice(-1);
      const opens = prev === '(' || prev === '{' || (lang === 'python' && (prev === ':' || prev === '['));
      const closes = /^\s*[)}]/.test(value.slice(t));
      if (opens && closes) {
        // CALCULATE(|) -> block with the cursor on an indented middle line
        e.preventDefault();
        const inner = indent + ' '.repeat(UNIT);
        const rest = value.slice(t).match(/^\s*/)[0].length;
        replace(s, t + rest, `\n${inner}\n${indent}`, s + 1 + inner.length);
      } else if (opens || indent) {
        e.preventDefault();
        const inner = indent + (opens ? ' '.repeat(UNIT) : '');
        replace(s, t, `\n${inner}`, s + 1 + inner.length);
      }
    }
    escaped.current = false;
  };

  // keep the popup next to the caret while the page or the editor scrolls
  useEffect(() => {
    if (!ac) return undefined;
    const onScroll = (e) => {
      if (listRef.current?.contains(e.target)) return;
      setAc((a) => a && { ...a, box: caretBox(ta.current?.value ?? '', a.from) });
    };
    const onResize = () => setAc(null);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [ac]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [ac]);

  let popup = null;
  if (ac?.box) {
    const { x, y: yBelow, lh, top, bottom } = ac.box;
    const width = Math.min(440, window.innerWidth - 16);
    const left = Math.max(8, Math.min(x - 30, window.innerWidth - width - 8));
    const height = 300;
    const flip = yBelow + height > window.innerHeight && yBelow - lh - height > 0;
    const style = flip ? { left, width, bottom: window.innerHeight - (yBelow - lh - 4) } : { left, width, top: yBelow };
    const visible = yBelow > top && yBelow - lh < bottom;
    const cur = ac.items[ac.sel];
    popup = visible
      ? createPortal(
          <div className="code-ac" style={style} onMouseDown={(e) => e.preventDefault()}>
            <ul ref={listRef} id={listId} role="listbox" aria-label="Gợi ý" className="code-ac-list">
              {ac.items.map((it, i) => (
                <li
                  key={`${it.kind}:${it.label}:${it.detail}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === ac.sel}
                  className="code-ac-item"
                  onMouseEnter={() => setAc((a) => a && { ...a, sel: i })}
                  onClick={() => accept(it)}
                >
                  <span className={`code-ac-kind code-ac-kind-${it.kind}`} title={KIND[it.kind].label}>{KIND[it.kind].tag}</span>
                  <span className="code-ac-label">{it.label}</span>
                  {it.kind !== 'fn' && it.kind !== 'kw' && <span className="code-ac-detail">{it.detail}</span>}
                </li>
              ))}
            </ul>
            {cur && (cur.kind === 'fn' || cur.doc || cur.kind === 'measure') && (
              <div className="code-ac-doc">
                {(cur.kind === 'fn' || cur.kind === 'measure') && <code>{cur.detail}</code>}
                {cur.doc && <p>{cur.doc}</p>}
              </div>
            )}
            <div className="code-ac-hint">Tab chọn · ↑↓ di chuyển · Esc đóng</div>
          </div>,
          document.body,
        )
      : null;
  }

  return (
    <div className="sql-editor code-block" style={{ height: `calc(${lines * LINE}rem + ${PAD * 2}px)` }}>
      <div className="sql-gutter" aria-hidden="true">
        <div ref={gutter}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className={i === curLine ? 'is-current' : undefined}>{i + 1}</div>
          ))}
        </div>
      </div>
      <pre ref={pre} aria-hidden="true">
        {guides.map((g) => (
          <span
            key={`${g.k}-${g.start}`}
            className="indent-guide"
            style={{ left: `calc(var(--code-left) + ${g.k * UNIT}ch)`, top: `calc(${PAD}px + ${g.start * LINE}rem)`, height: `${g.len * LINE}rem` }}
          />
        ))}
        <span ref={meas} className="code-measure">0000000000</span>
        <code className={`hljs language-${lang}`} dangerouslySetInnerHTML={{ __html: html || '' }} />
      </pre>
      <textarea
        ref={ta}
        value={value}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        onScroll={sync}
        onSelect={trackLine}
        onFocus={trackLine}
        onBlur={() => {
          setAc(null);
          setCurLine(-1);
        }}
        onMouseDown={() => setAc(null)}
        readOnly={readOnly}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        wrap="off"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={!!ac}
        aria-controls={ac ? listId : undefined}
        aria-activedescendant={ac ? `${listId}-${ac.sel}` : undefined}
      />
      {popup}
    </div>
  );
}
