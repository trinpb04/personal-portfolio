// Text helpers shared by the markdown renderer and the table of contents,
// so heading ids always match the links that point at them.

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Plain text of a hast (HTML AST) node.
export function hastText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value;
  return (node.children || []).map(hastText).join('');
}

// Strip inline markdown so a "## `XCom` là gì" heading matches its rendered text.
function stripInline(s) {
  return s
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/\*([^*]*)\*/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim();
}

// Walk markdown line by line, skipping fenced code, and call fn for each non-code line.
function eachProseLine(md, fn) {
  let fence = null; // the opening fence string while inside a code block
  for (const line of md.split(/\r?\n/)) {
    if (!fence) {
      const open = line.match(/^(`{3,}|~{3,})/);
      if (open) fence = open[1];
      else fn(line);
      continue;
    }
    // A closing fence uses the same character, at least as long, and nothing else.
    const close = line.trim().match(/^(`{3,}|~{3,})$/);
    if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
  }
}

export function extractToc(md) {
  const toc = [];
  eachProseLine(md, (line) => {
    const m = line.match(/^(##|###)\s+(.+?)\s*$/);
    if (m) {
      const text = stripInline(m[2]);
      toc.push({ depth: m[1].length, text, id: slugify(text) });
    }
  });
  return toc;
}

// All ```quiz blocks, parsed. Used to show a score for the lesson.
export function extractQuizzes(md) {
  const out = [];
  const re = /```quiz\s*\n([\s\S]*?)\n```/g;
  let m;
  while ((m = re.exec(md))) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      /* malformed quiz block: skipped, renderer shows the error */
    }
  }
  return out;
}

export function readingMinutes(md) {
  let words = 0;
  eachProseLine(md, (line) => {
    words += line.split(/\s+/).filter(Boolean).length;
  });
  const codeLines = (md.match(/\n/g) || []).length;
  return Math.max(3, Math.round(words / 200 + codeLines / 120));
}

// Stable short id for a quiz question (used as a localStorage key).
export function quizId(q) {
  let h = 0;
  for (const ch of String(q)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return 'q' + (h >>> 0).toString(36);
}
