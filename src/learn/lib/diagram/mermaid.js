// A small reader for the Mermaid subset the course uses, and a writer back to Mermaid.
//   flowchart / graph: TD|TB|LR|RL|BT, node shapes, ::: classes, links with text, chains, &,
//                      subgraph ... end (nested), class A,B name; style/classDef/linkStyle/click ignored
//   erDiagram:         ENTITY { type name PK|FK "comment" }, A ||--o{ B : label
// Extensions (still valid Mermaid, because they are a class name and a comment):
//   A[Kho dữ liệu]:::warehouse   the class name picks the shape of the course editor (see KINDS)
//   %% @pos A 120 40             hand-placed top-left corner (a frame: %% @pos G x y w h)
// Errors carry a Vietnamese message and the line number.

import { KINDS, layoutGraph, framesOf, isFrame, center } from './model.js';

export class MermaidError extends Error {
  constructor(message, line) {
    super(line ? `Dòng ${line}: ${message}` : message);
    this.line = line;
  }
}

const ID = /^[\p{L}\p{N}_]+/u;

const SHAPES = [
  ['(((', ')))', 'start'],
  ['((', '))', 'start'],
  ['([', '])', 'start'],
  ['[(', ')]', 'database'],
  ['[[', ']]', 'process'],
  ['[/', ['/]', '\\]'], 'io'],
  ['[\\', ['\\]', '/]'], 'io'],
  ['{{', '}}', 'process'],
  ['[', ']', 'process'],
  ['(', ')', 'process'],
  ['{', '}', 'decision'],
  ['>', ']', 'document'],
];

const cleanLabel = (s) =>
  s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/^"(.*)"$/s, '$1')
    .replace(/^`(.*)`$/s, '$1')
    .replace(/#quot;/g, '"')
    .trim();

function readNode(src, i, lineNo) {
  const m = src.slice(i).match(ID);
  if (!m) return null;
  const node = { id: m[0] };
  i += m[0].length;
  for (const [open, close, kind] of SHAPES) {
    if (!src.startsWith(open, i)) continue;
    const closes = [].concat(close);
    let j = i + open.length;
    let text;
    if (src[j] === '"') {
      const q = src.indexOf('"', j + 1);
      if (q < 0) throw new MermaidError('thiếu dấu " đóng nhãn', lineNo);
      text = src.slice(j + 1, q);
      j = q + 1;
      const c = closes.find((cl) => src.startsWith(cl, j));
      if (!c) throw new MermaidError(`thiếu ${closes[0]} đóng hình của ${node.id}`, lineNo);
      j += c.length;
    } else {
      let best = -1;
      let used = '';
      for (const cl of closes) {
        const k = src.indexOf(cl, j);
        if (k >= 0 && (best < 0 || k < best)) {
          best = k;
          used = cl;
        }
      }
      if (best < 0) throw new MermaidError(`thiếu ${closes[0]} đóng hình của ${node.id}`, lineNo);
      text = src.slice(j, best);
      j = best + used.length;
    }
    node.label = cleanLabel(text);
    node.kind = kind;
    i = j;
    break;
  }
  const cls = src.slice(i).match(/^:::([\p{L}\p{N}_-]+)/u);
  if (cls) {
    node.cls = cls[1];
    i += cls[0].length;
  }
  return { node, i };
}

// Link between nodes: returns { i, edge: { label, dashed, arrow, thick } } or null.
function readLink(src, i) {
  const rest = src.slice(i);
  const ws = rest.match(/^\s*/)[0].length;
  const s = rest.slice(ws);
  // text in the middle: A -- text --> B, A == text ==> B, A -. text .-> B
  let m = s.match(/^(<?)(--|==|-\.)\s+(.+?)\s+(--+>|==+>|\.-+>|---+|===+|\.-+)/);
  if (m && !/^(--|==|-\.)[->=.]/.test(s)) {
    const head = /[>]$/.test(m[4]);
    return {
      i: i + ws + m[0].length,
      edge: { label: cleanLabel(m[3]), dashed: m[2] === '-.', thick: m[2] === '==', arrow: head ? (m[1] ? 'both' : 'end') : 'none' },
    };
  }
  m = s.match(/^(<?)(-{2,}|={2,}|-\.+-)(>|x|o)?(?:\s*\|([^|]*)\|)?/);
  if (!m || (!m[3] && m[2].length < 3 && !m[2].includes('.'))) return null;
  const head = !!m[3];
  return {
    i: i + ws + m[0].length,
    edge: { label: m[4] ? cleanLabel(m[4]) : '', dashed: m[2].includes('.'), thick: m[2].startsWith('='), arrow: head ? (m[1] ? 'both' : 'end') : m[1] ? 'end' : 'none', reversed: !head && !!m[1] },
  };
}

function readGroup(src, i, lineNo) {
  const list = [];
  for (;;) {
    while (src[i] === ' ' || src[i] === '\t') i += 1;
    const r = readNode(src, i, lineNo);
    if (!r) break;
    list.push(r.node);
    i = r.i;
    const amp = src.slice(i).match(/^\s*&\s*/);
    if (!amp) break;
    i += amp[0].length;
  }
  return { list, i };
}

function parseFlowchart(lines, header, startLine) {
  const direction = (header.match(/\b(TB|TD|LR|RL|BT)\b/) || [])[1]?.replace('TD', 'TB') || 'TB';
  const nodes = new Map();
  const edges = [];
  const groups = [];
  const stack = [];
  const classOf = new Map();
  const touch = (n) => {
    const prev = nodes.get(n.id);
    if (!prev) nodes.set(n.id, { id: n.id, label: n.label ?? n.id, kind: n.kind || 'process', order: nodes.size });
    else if (n.label != null) Object.assign(prev, { label: n.label, kind: n.kind });
    if (n.cls) classOf.set(n.id, n.cls);
    if (stack.length) {
      const g = stack[stack.length - 1];
      if (!groups.some((x) => x.members.includes(n.id))) g.members.push(n.id);
    }
  };
  lines.forEach((raw, k) => {
    const lineNo = startLine + k;
    for (let stmt of raw.split(';')) {
      stmt = stmt.trim();
      if (!stmt || stmt.startsWith('%%')) continue;
      let m = stmt.match(/^subgraph\s+(.+)$/);
      if (m) {
        const body = m[1].trim();
        let id;
        let label;
        const withTitle = body.match(/^([\p{L}\p{N}_]+)\s*\[\s*"?([^\]"]*)"?\s*\]$/u);
        if (withTitle) [, id, label] = withTitle;
        else if (/^"[^"]*"$/.test(body)) {
          label = body.slice(1, -1);
          id = `sg${groups.length + 1}`;
        } else if (/^[\p{L}\p{N}_]+$/u.test(body)) {
          id = body;
          label = body;
        } else {
          label = body;
          id = `sg${groups.length + 1}`;
        }
        const g = { id, label: cleanLabel(label), members: [], parent: stack.length ? stack[stack.length - 1].id : null };
        groups.push(g);
        stack.push(g);
        continue;
      }
      if (stmt === 'end') {
        if (!stack.length) throw new MermaidError('"end" thừa: không có subgraph nào đang mở', lineNo);
        stack.pop();
        continue;
      }
      if (/^(direction|classDef|style|linkStyle|click|accTitle|accDescr|title)\b/.test(stmt)) continue;
      m = stmt.match(/^class\s+([\p{L}\p{N}_,\s]+?)\s+([\p{L}\p{N}_-]+)$/u);
      if (m) {
        for (const id of m[1].split(',').map((s) => s.trim()).filter(Boolean)) classOf.set(id, m[2]);
        continue;
      }
      let { list, i } = readGroup(stmt, 0, lineNo);
      if (!list.length) throw new MermaidError(`không hiểu "${stmt}"`, lineNo);
      list.forEach(touch);
      for (;;) {
        const link = readLink(stmt, i);
        if (!link) break;
        const next = readGroup(stmt, link.i, lineNo);
        if (!next.list.length) throw new MermaidError('mũi tên chưa có khối đích', lineNo);
        next.list.forEach(touch);
        for (const a of list) {
          for (const b of next.list) {
            const { reversed, label, dashed, arrow } = link.edge;
            const e = { label, dashed, arrow };
            edges.push(reversed ? { ...e, from: b.id, to: a.id } : { ...e, from: a.id, to: b.id });
          }
        }
        list = next.list;
        i = next.i;
      }
      if (stmt.slice(i).trim()) throw new MermaidError(`không hiểu phần "${stmt.slice(i).trim()}"`, lineNo);
    }
  });
  if (stack.length) throw new MermaidError(`subgraph "${stack[stack.length - 1].label}" chưa có "end"`);
  for (const [id, cls] of classOf) {
    const n = nodes.get(id);
    if (n && KINDS[cls] && cls !== 'group') n.kind = cls;
  }
  // a subgraph id used in a link stays a frame, not a node
  for (const g of groups) {
    if (nodes.has(g.id)) {
      nodes.delete(g.id);
      for (const other of groups) other.members = other.members.filter((x) => x !== g.id);
    }
  }
  return { type: 'flowchart', direction, nodes: [...nodes.values()], edges, groups };
}

const ONE_LEFT = new Set(['||', '|o']);
const ONE_RIGHT = new Set(['||', 'o|']);

function parseEr(lines, header, startLine) {
  const nodes = new Map();
  const edges = [];
  let open = null;
  const ensure = (id) => {
    if (!nodes.has(id)) nodes.set(id, { id, label: id, kind: 'entity', fields: [] });
    return nodes.get(id);
  };
  const direction = (header.match(/\b(TB|TD|LR|RL|BT)\b/) || [])[1]?.replace('TD', 'TB') || 'TB';
  lines.forEach((raw, k) => {
    const lineNo = startLine + k;
    const line = raw.trim();
    if (!line || line.startsWith('%%')) return;
    if (open) {
      if (line === '}') {
        open = null;
        return;
      }
      const f = line.match(/^([\p{L}\p{N}_()[\],-]+)\s+([\p{L}\p{N}_-]+)((?:\s+(?:PK|FK|UK)(?:\s*,\s*(?:PK|FK|UK))*)?)(?:\s+"[^"]*")?$/u);
      if (!f) throw new MermaidError(`dòng thuộc tính cần dạng "kiểu tên [PK|FK]": "${line}"`, lineNo);
      const keys = f[3].replace(/\s+/g, '').trim();
      open.fields.push(keys ? `${f[2]} ${keys.replace(/,/g, ', ')}` : f[2]);
      return;
    }
    let m = line.match(/^([\p{L}\p{N}_-]+)\s*\{\s*(\})?$/u);
    if (m) {
      const n = ensure(m[1]);
      if (!m[2]) open = n;
      return;
    }
    m = line.match(/^([\p{L}\p{N}_-]+)\s+([|}][|o]|[|}]o|o\||\|\|)(--|\.\.)([|o][|{]|o\{|\|\{|\|\||o\|)\s+([\p{L}\p{N}_-]+)\s*(?::\s*(.*))?$/u);
    if (m) {
      const [, a, left, line2, right, b, text] = m;
      ensure(a);
      ensure(b);
      const leftCard = ONE_LEFT.has(left) ? 'one' : 'many';
      const rightCard = ONE_RIGHT.has(right) ? 'one' : 'many';
      const label = cleanLabel(text || '');
      // the arrow runs from the "one" side to the "many" side, like a filter in Power BI
      const flip = leftCard === 'many' && rightCard === 'one';
      edges.push({
        from: flip ? b : a,
        to: flip ? a : b,
        fromCard: flip ? rightCard : leftCard,
        toCard: flip ? leftCard : rightCard,
        label,
        arrow: 'none',
        dashed: line2 === '..',
      });
      return;
    }
    m = line.match(/^([\p{L}\p{N}_-]+)$/u);
    if (m) {
      ensure(m[1]);
      return;
    }
    throw new MermaidError(`không hiểu "${line}" (quan hệ cần dạng A ||--o{ B : nhãn)`, lineNo);
  });
  if (open) throw new MermaidError(`bảng ${open.id} chưa có "}" đóng`);
  const list = [...nodes.values()].map((n) => ({ id: n.id, kind: 'entity', label: [n.id, ...n.fields].join('\n') }));
  return { type: 'er', direction, nodes: list, edges, groups: [] };
}

// Text -> graph (no positions). Throws MermaidError.
export function parseMermaid(text) {
  const all = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const positions = {};
  for (const l of all) {
    const m = l.match(/^\s*%%\s*@pos\s+([\p{L}\p{N}_]+)\s+(-?\d+)\s+(-?\d+)(?:\s+(\d+)\s+(\d+))?/u);
    if (m) positions[m[1]] = [Number(m[2]), Number(m[3]), ...(m[4] ? [Number(m[4]), Number(m[5])] : [])];
  }
  let h = 0;
  while (h < all.length && (!all[h].trim() || all[h].trim().startsWith('%%'))) h += 1;
  if (h >= all.length) throw new MermaidError('Chưa có nội dung. Bắt đầu bằng "flowchart LR" hoặc "erDiagram".');
  const header = all[h].trim();
  const body = all.slice(h + 1);
  let graph;
  if (/^(flowchart|graph)\b/.test(header)) graph = parseFlowchart(body, header, h + 2);
  else if (/^erDiagram\b/.test(header)) graph = parseEr(body, header, h + 2);
  else if (/^(sequenceDiagram|classDiagram|stateDiagram|gantt|pie|journey|mindmap|timeline|gitGraph)/.test(header)) {
    throw new MermaidError(`Trang chỉ vẽ được flowchart và erDiagram; "${header.split(/\s/)[0]}" hãy mở trên mermaid.live.`, h + 1);
  } else throw new MermaidError(`Dòng đầu cần là "flowchart LR" (hoặc TD) hoặc "erDiagram", đang là "${header}".`, h + 1);
  graph.positions = positions;
  return graph;
}

// Text -> diagram for the canvas (automatic layout unless every node has @pos).
export function mermaidToDiagram(text) {
  const g = parseMermaid(text);
  const d = layoutGraph(g, g.positions);
  // ER entities get their stored size from the text; nothing else to do
  return { diagram: d, graph: g };
}

// ---------------------------------------------------------------- diagram -> Mermaid

const OPEN = {
  start: ['([', '])'],
  process: ['[', ']'],
  decision: ['{', '}'],
  io: ['[/', '/]'],
  document: ['>', ']'],
  database: ['[(', ')]'],
};

const quote = (s) => `"${String(s).replace(/"/g, '#quot;').replace(/\n/g, '<br>')}"`;

function safeIds(nodes) {
  const map = new Map();
  const used = new Set();
  for (const n of nodes) {
    let id = String(n.id).replace(/[^\p{L}\p{N}_]/gu, '_') || 'n';
    if (/^(end|graph|subgraph|style|class|click)$/i.test(id) || /^\d/.test(id)) id = `n_${id}`;
    let k = id;
    let i = 2;
    while (used.has(k)) k = `${id}_${i++}`;
    used.add(k);
    map.set(n.id, k);
  }
  return map;
}

export function diagramToMermaid(diagram) {
  const entities = diagram.nodes.filter((n) => n.kind === 'entity');
  if (entities.length && entities.length === diagram.nodes.filter((n) => !isFrame(n) && n.kind !== 'text' && n.kind !== 'note').length) {
    const ids = safeIds(entities);
    const out = ['erDiagram'];
    for (const e of diagram.edges) {
      if (!ids.has(e.from) || !ids.has(e.to)) continue;
      const l = e.fromCard === 'many' ? '}o' : '||';
      const r = e.toCard === 'one' ? '||' : 'o{';
      out.push(`    ${ids.get(e.from)} ${l}${e.dashed ? '..' : '--'}${r} ${ids.get(e.to)} : ${quote(e.label || 'có')}`);
    }
    const linked = new Set(diagram.edges.flatMap((e) => [e.from, e.to]));
    for (const n of entities) {
      const [, ...fields] = n.label.split('\n');
      if (!fields.some((x) => x.trim())) {
        if (!linked.has(n.id)) out.push(`    ${ids.get(n.id)}`);
        continue;
      }
      out.push(`    ${ids.get(n.id)} {`);
      for (const f of fields.filter((x) => x.trim())) {
        const parts = f.trim().split(/\s+/);
        const keys = parts.filter((p) => /^(PK|FK|UK),?$/.test(p)).map((p) => p.replace(',', ''));
        const name = parts.filter((p) => !/^(PK|FK|UK),?$/.test(p)).join('_') || 'cot';
        out.push(`        string ${name}${keys.length ? ` ${keys.join(', ')}` : ''}`);
      }
      out.push('    }');
    }
    return out.join('\n');
  }
  const ids = safeIds(diagram.nodes);
  const frames = framesOf(diagram);
  const nodes = diagram.nodes.filter((n) => !isFrame(n));
  const groups = diagram.nodes.filter(isFrame);
  const xs = nodes.map((n) => center(n));
  const spreadX = xs.length ? Math.max(...xs.map((p) => p.x)) - Math.min(...xs.map((p) => p.x)) : 0;
  const spreadY = xs.length ? Math.max(...xs.map((p) => p.y)) - Math.min(...xs.map((p) => p.y)) : 0;
  const out = [`flowchart ${spreadX >= spreadY ? 'LR' : 'TB'}`];
  const decl = (n, pad) => {
    const [o, c] = OPEN[n.kind] || ['[', ']'];
    const cls = OPEN[n.kind] ? '' : `:::${n.kind}`; // shapes Mermaid lacks keep their kind as a class
    return `${pad}${ids.get(n.id)}${o}${quote(n.label)}${c}${cls}`;
  };
  const write = (parent, pad) => {
    for (const g of groups.filter((x) => (frames.get(x.id)[0] ?? null) === parent)) {
      out.push(`${pad}subgraph ${ids.get(g.id)}[${quote(g.label)}]`);
      write(g.id, `${pad}    `);
      out.push(`${pad}end`);
    }
    for (const n of nodes.filter((x) => (frames.get(x.id)[0] ?? null) === parent)) out.push(decl(n, pad));
  };
  write(null, '    ');
  for (const e of diagram.edges) {
    const a = ids.get(e.from);
    const b = ids.get(e.to);
    if (!a || !b) continue;
    let link = e.dashed ? (e.arrow === 'none' ? '-.-' : '-.->') : e.arrow === 'none' ? '---' : '-->';
    if (e.arrow === 'both') link = `<${link}`;
    out.push(`    ${a} ${link}${e.label ? `|${quote(e.label)}|` : ''} ${b}`);
  }
  return out.join('\n');
}

// mermaid.live link (the editor accepts the state as base64 JSON in the hash)
export function mermaidLiveUrl(code) {
  const json = JSON.stringify({ code, mermaid: '{"theme": "default"}', autoSync: true, updateDiagram: true });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `https://mermaid.live/edit#base64:${btoa(bin)}`;
}
