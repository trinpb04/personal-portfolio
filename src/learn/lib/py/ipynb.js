// Convert lessons and notebooks to Jupyter .ipynb (nbformat 4) and back.
// Pure JS: used in the browser ("Tải .ipynb") and by tools/build-notebooks.mjs (Colab files).
import { DATA_FILES, GITHUB_DATA } from '../../tracks/python/data.js';

const CALLOUT_TITLES = { tip: 'Mẹo', note: 'Ghi chú', info: 'Bối cảnh', warning: 'Cẩn thận', mistake: 'Lỗi thường gặp', key: 'Ý chính cần nhớ' };

const lines = (text) => {
  const parts = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  return parts.map((l, i) => (i < parts.length - 1 ? `${l}\n` : l));
};

const md = (text, id) => ({ cell_type: 'markdown', id, metadata: {}, source: lines(text) });
const code = (text, id, metadata = {}) => ({ cell_type: 'code', id, metadata, execution_count: null, outputs: [], source: lines(text) });

// ```pyrun error cells fail on purpose: say so in the cell, and tag it so nbclient/papermill run on.
const ERROR_NOTE = '# Cell này cố ý gây lỗi để xem thông báo lỗi. "Run all" sẽ dừng ở đây: chạy tiếp các cell bên dưới.\n';

export function dataCell() {
  const files = DATA_FILES.map((f) => `    "${f.name}",`).join('\n');
  return `# Chạy cell này khi mở notebook ngoài trang học (Colab, Jupyter, VS Code):
# nó tải dữ liệu của khóa vào thư mục đang làm việc. Trên trang học dữ liệu đã có sẵn.
import os, urllib.request

BASE = "${GITHUB_DATA}"
FILES = [
${files}
]
for f in FILES:
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f) or ".", exist_ok=True)
        urllib.request.urlretrieve(BASE + f, f)
print("Đã có", len(FILES), "tệp dữ liệu.")`;
}

// Split lesson markdown into text and fenced blocks (``` or ````, matching closers).
export function splitFences(source) {
  const out = [];
  let text = [];
  const all = source.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < all.length; i++) {
    const m = all[i].match(/^(`{3,})([\w-]*)\s*(.*)$/);
    if (!m) {
      text.push(all[i]);
      continue;
    }
    const fence = m[1];
    const body = [];
    let j = i + 1;
    while (j < all.length && all[j].trim() !== fence) body.push(all[j++]);
    if (text.join('\n').trim()) out.push({ kind: 'text', text: text.join('\n').trim() });
    text = [];
    out.push({ kind: 'fence', lang: m[2], meta: m[3], body: body.join('\n'), raw: [all[i], ...body, fence].join('\n') });
    i = j;
  }
  if (text.join('\n').trim()) out.push({ kind: 'text', text: text.join('\n').trim() });
  return out;
}

function quizMarkdown(body) {
  try {
    const q = JSON.parse(body);
    const opts = q.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join('  \n');
    return `**Câu hỏi:** ${q.q}\n\n${opts}\n\n<details><summary>Đáp án</summary>\n\n${String.fromCharCode(65 + q.answer)}. ${q.explain || ''}\n\n</details>`;
  } catch {
    return '';
  }
}

// Lesson markdown -> notebook object. ```pyrun blocks become code cells.
export function lessonToIpynb({ title, summary, source, url }) {
  const cells = [];
  let n = 0;
  const id = () => `c${String(++n).padStart(3, '0')}`;
  cells.push(md(`# ${title}\n\n${summary || ''}${url ? `\n\nBài học gốc (có giải thích đầy đủ và chạy ngay trên trình duyệt): ${url}` : ''}`, id()));
  cells.push(code(dataCell(), id()));
  let buf = [];
  const flush = () => {
    if (buf.join('\n\n').trim()) cells.push(md(buf.join('\n\n'), id()));
    buf = [];
  };
  for (const part of splitFences(source)) {
    if (part.kind === 'text') buf.push(part.text);
    else if (part.lang === 'pyrun') {
      flush();
      const fails = /\berror\b/.test(part.meta);
      cells.push(fails ? code(ERROR_NOTE + part.body, id(), { tags: ['raises-exception'] }) : code(part.body, id()));
    } else if (part.lang === 'quiz') buf.push(quizMarkdown(part.body));
    else if (CALLOUT_TITLES[part.lang]) {
      const body = part.body.replace(/^title:\s*(.+)\n/, '');
      const head = part.body.match(/^title:\s*(.+)\n/)?.[1] || CALLOUT_TITLES[part.lang];
      buf.push(`> **${head}**\n>\n${body.split('\n').map((l) => `> ${l}`).join('\n')}`);
    } else if (part.lang === 'solution') buf.push(`<details><summary>Xem lời giải</summary>\n\n${part.body}\n\n</details>`);
    else buf.push(part.raw);
  }
  flush();
  return notebook(cells);
}

function notebook(cells) {
  return {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
      language_info: { name: 'python' },
    },
    cells,
  };
}

// Playground cells [{ type: 'code'|'markdown', source }] -> notebook object
export function cellsToIpynb(list, { withData = true } = {}) {
  let n = 0;
  const id = () => `c${String(++n).padStart(3, '0')}`;
  const cells = withData ? [code(dataCell(), id())] : [];
  for (const c of list) cells.push(c.type === 'markdown' ? md(c.source, id()) : code(c.source, id()));
  return notebook(cells);
}

// .ipynb text -> playground cells (outputs are dropped; our own data cell is skipped)
export function ipynbToCells(text) {
  const nb = JSON.parse(text);
  if (!Array.isArray(nb.cells)) throw new Error('Tệp không phải notebook Jupyter (.ipynb).');
  return nb.cells
    .filter((c) => c.cell_type === 'code' || c.cell_type === 'markdown')
    .map((c) => ({ type: c.cell_type, source: Array.isArray(c.source) ? c.source.join('') : String(c.source || '') }))
    .filter((c) => !(c.type === 'code' && c.source.includes('urllib.request.urlretrieve(BASE + f, f)')));
}

export const ipynbText = (nb) => `${JSON.stringify(nb, null, 1)}\n`;
