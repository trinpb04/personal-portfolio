// Diagram model shared by the editor, the lesson figures, the grader and the draw.io / Mermaid
// converters. Plain data, no React, so tools/verify-dg.mjs can run it in Node.
//
// diagram = {
//   layers: [{ id, name, visible, locked }],              // first = back, last = front
//   nodes:  [{ id, kind, x, y, w, h, label, layer, color? }],  // x, y = top-left corner
//   edges:  [{ id, from, to, label, layer, dashed?, arrow: 'end'|'both'|'none',
//              route: 'straight'|'elbow', fromCard?, toCard? ('one'|'many') }],
// }
// A node of kind "group" is a frame: the nodes whose centre lies inside it belong to it.

export const KIND_GROUPS = [
  { id: 'flow', label: 'Lưu đồ' },
  { id: 'data', label: 'Dữ liệu' },
  { id: 'arch', label: 'Hệ thống' },
  { id: 'frame', label: 'Khung và chữ' },
];

// shape: how it is drawn; icon: lucide icon name (cards); color: default palette key.
export const KINDS = {
  start: { label: 'Bắt đầu / kết thúc', group: 'flow', shape: 'pill', w: 140, h: 48, color: 'green' },
  process: { label: 'Bước xử lý', group: 'flow', shape: 'rect', w: 150, h: 56, color: 'blue' },
  decision: { label: 'Quyết định', group: 'flow', shape: 'diamond', w: 160, h: 86, color: 'gold' },
  io: { label: 'Nhập / xuất', group: 'flow', shape: 'parallelogram', w: 150, h: 56, color: 'gray' },
  document: { label: 'Tài liệu', group: 'flow', shape: 'document', w: 140, h: 64, color: 'gray' },

  database: { label: 'Cơ sở dữ liệu', group: 'data', shape: 'cylinder', icon: 'Database', w: 140, h: 84, color: 'gold' },
  file: { label: 'Tệp (CSV, Excel)', group: 'data', shape: 'card', icon: 'FileText', w: 150, h: 58, color: 'gold' },
  lake: { label: 'Data lake', group: 'data', shape: 'card', icon: 'HardDrive', w: 150, h: 58, color: 'gold' },
  warehouse: { label: 'Kho dữ liệu', group: 'data', shape: 'card', icon: 'Warehouse', w: 150, h: 58, color: 'gold' },
  entity: { label: 'Bảng (ERD)', group: 'data', shape: 'entity', w: 180, h: 110, color: 'green' },
  model: { label: 'Semantic model', group: 'data', shape: 'card', icon: 'Boxes', w: 150, h: 58, color: 'green' },

  app: { label: 'Ứng dụng nguồn', group: 'arch', shape: 'card', icon: 'AppWindow', w: 150, h: 58, color: 'gray' },
  api: { label: 'API', group: 'arch', shape: 'card', icon: 'Globe', w: 150, h: 58, color: 'gray' },
  etl: { label: 'Xử lý / ETL', group: 'arch', shape: 'card', icon: 'Cog', w: 150, h: 58, color: 'blue' },
  notebook: { label: 'Python / notebook', group: 'arch', shape: 'card', icon: 'NotebookPen', w: 150, h: 58, color: 'blue' },
  orchestrator: { label: 'Điều phối (Airflow)', group: 'arch', shape: 'card', icon: 'Workflow', w: 150, h: 58, color: 'blue' },
  queue: { label: 'Hàng đợi / stream', group: 'arch', shape: 'card', icon: 'Rows3', w: 150, h: 58, color: 'blue' },
  gateway: { label: 'Gateway', group: 'arch', shape: 'card', icon: 'Router', w: 150, h: 58, color: 'gray' },
  report: { label: 'Báo cáo / dashboard', group: 'arch', shape: 'card', icon: 'ChartColumn', w: 150, h: 58, color: 'green' },
  user: { label: 'Người dùng', group: 'arch', shape: 'card', icon: 'Users', w: 150, h: 58, color: 'green' },
  monitor: { label: 'Giám sát / cảnh báo', group: 'arch', shape: 'card', icon: 'Activity', w: 150, h: 58, color: 'red' },
  security: { label: 'Bảo mật / quyền', group: 'arch', shape: 'card', icon: 'ShieldCheck', w: 150, h: 58, color: 'red' },

  group: { label: 'Khung nhóm', group: 'frame', shape: 'group', w: 340, h: 220, color: 'gray' },
  note: { label: 'Ghi chú', group: 'frame', shape: 'note', w: 170, h: 72, color: 'yellow' },
  text: { label: 'Chữ', group: 'frame', shape: 'text', w: 140, h: 32, color: 'gray' },
};

export const isFrame = (n) => n.kind === 'group';
export const isDecor = (n) => n.kind === 'text' || n.kind === 'note';

// Fixed colours (not CSS variables) so an exported PNG/SVG looks the same anywhere.
export const COLORS = {
  gray: { label: 'Xám', stroke: '#5b6470', fill: '#f3f4f6', text: '#1f2933' },
  green: { label: 'Xanh lá', stroke: '#1f7a55', fill: '#e6f4ec', text: '#0f3d2a' },
  blue: { label: 'Xanh dương', stroke: '#2f6db5', fill: '#e8f0fb', text: '#11335c' },
  gold: { label: 'Vàng đất', stroke: '#a26b00', fill: '#fbf1dc', text: '#4d3300' },
  red: { label: 'Đỏ', stroke: '#b5432f', fill: '#fbe9e5', text: '#5c1a0e' },
  purple: { label: 'Tím', stroke: '#6b4fb3', fill: '#efeafb', text: '#2e1d5c' },
  yellow: { label: 'Vàng', stroke: '#c9a227', fill: '#fff7cc', text: '#4d3d00' },
};
export const colorOf = (n) => COLORS[n.color] || COLORS[KINDS[n.kind]?.color] || COLORS.gray;
export const FONT = "'Segoe UI', Arial, Helvetica, sans-serif";
export const GRID = 10;

// ---------------------------------------------------------------- text

// Lower case, no Vietnamese marks, single spaces: "Kho Dữ  liệu" -> "kho du lieu".
export function norm(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .trim();
}

const CHAR_W = 7.1; // average glyph width at 13px

// Wraps each line of a label to fit `width` pixels (approximate, deterministic).
export function wrapText(text, width) {
  const max = Math.max(4, Math.floor(width / CHAR_W));
  const out = [];
  for (const raw of String(text ?? '').split('\n')) {
    const words = raw.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (next.length <= max || !line) line = next;
      else {
        out.push(line);
        line = w;
      }
    }
    out.push(line);
  }
  return out;
}

// Size a node so its label fits (used by the Mermaid layout and when a kind changes).
export function fitSize(kind, label) {
  const k = KINDS[kind] || KINDS.process;
  const lines = String(label ?? '').split('\n');
  if (k.shape === 'entity') {
    const longest = Math.max(...lines.map((l) => l.length), 8);
    return { w: Math.max(150, Math.min(260, Math.round(longest * CHAR_W + 40))), h: 34 + Math.max(1, lines.length - 1) * 20 + 10 };
  }
  if (k.shape === 'group') return { w: k.w, h: k.h };
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const extra = k.shape === 'card' ? 52 : k.shape === 'diamond' ? 70 : k.shape === 'parallelogram' ? 44 : 30;
  const w = Math.max(k.w, Math.min(240, Math.round(longest * CHAR_W + extra)));
  const inner = w - extra + 10;
  const rows = wrapText(label, inner).length;
  const h = Math.max(k.h, rows * 17 + (k.shape === 'diamond' ? 50 : k.shape === 'cylinder' ? 44 : 24));
  return { w: snap(w), h: snap(h) };
}

export const snap = (v, g = GRID) => Math.round(v / g) * g;

// ---------------------------------------------------------------- geometry

export const center = (n) => ({ x: n.x + n.w / 2, y: n.y + n.h / 2 });
export const area = (n) => n.w * n.h;
export const inside = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

export function bounds(nodes) {
  if (!nodes.length) return { x: 0, y: 0, w: 0, h: 0 };
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const n of nodes) {
    x1 = Math.min(x1, n.x);
    y1 = Math.min(y1, n.y);
    x2 = Math.max(x2, n.x + n.w);
    y2 = Math.max(y2, n.y + n.h);
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

// Point on the outline of node n in the direction of point p.
export function borderPoint(n, p) {
  const c = center(n);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  if (!dx && !dy) return c;
  const hw = n.w / 2;
  const hh = n.h / 2;
  const shape = KINDS[n.kind]?.shape;
  let t;
  if (shape === 'diamond') t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
  else t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: c.x + dx * t, y: c.y + dy * t };
}

// Polyline of an edge. Straight: outline to outline. Elbow: horizontal or vertical first,
// whichever the larger distance is, with one bend in the middle.
export function routeEdge(edge, a, b) {
  const ca = center(a);
  const cb = center(b);
  if (edge.route === 'elbow') {
    const horizontal = Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y);
    if (horizontal) {
      const s = { x: cb.x >= ca.x ? a.x + a.w : a.x, y: ca.y };
      const e = { x: cb.x >= ca.x ? b.x : b.x + b.w, y: cb.y };
      if (Math.abs(s.y - e.y) < 1) return [s, e];
      const mx = (s.x + e.x) / 2;
      return [s, { x: mx, y: s.y }, { x: mx, y: e.y }, e];
    }
    const s = { x: ca.x, y: cb.y >= ca.y ? a.y + a.h : a.y };
    const e = { x: cb.x, y: cb.y >= ca.y ? b.y : b.y + b.h };
    if (Math.abs(s.x - e.x) < 1) return [s, e];
    const my = (s.y + e.y) / 2;
    return [s, { x: s.x, y: my }, { x: e.x, y: my }, e];
  }
  return [borderPoint(a, cb), borderPoint(b, ca)];
}

// Middle of a polyline (by length), for the edge label.
export function midPoint(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  let left = total / 2;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i - 1];
    const q = points[i];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (left <= len && len > 0) return { x: p.x + ((q.x - p.x) * left) / len, y: p.y + ((q.y - p.y) * left) / len };
    left -= len;
  }
  return points[0];
}

function cross(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

// Proper crossing of two segments (touching at an end does not count).
export function segmentsCross(p1, p2, q1, q2) {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

// node id -> ids of the frames that contain its centre (innermost first).
export function framesOf(diagram) {
  const frames = diagram.nodes.filter(isFrame).sort((a, b) => area(a) - area(b));
  const map = new Map();
  for (const n of diagram.nodes) {
    const c = center(n);
    map.set(
      n.id,
      frames.filter((f) => f.id !== n.id && area(f) > area(n) && inside(c, f)).map((f) => f.id),
    );
  }
  return map;
}

// Everything inside a frame (moved together with it).
export function membersOf(diagram, frameId) {
  const f = diagram.nodes.find((n) => n.id === frameId);
  if (!f) return [];
  return diagram.nodes.filter((n) => n.id !== f.id && area(n) < area(f) && inside(center(n), f)).map((n) => n.id);
}

// ---------------------------------------------------------------- creation

export function emptyDiagram() {
  return { layers: [{ id: 'l1', name: 'Lớp 1', visible: true, locked: false }], nodes: [], edges: [] };
}

export function newId(prefix, taken) {
  let i = taken.size + 1;
  while (taken.has(`${prefix}${i}`)) i += 1;
  return `${prefix}${i}`;
}

export function makeNode(diagram, kind, x, y, label, layer) {
  const taken = new Set([...diagram.nodes.map((n) => n.id), ...diagram.edges.map((e) => e.id)]);
  const k = KINDS[kind];
  const text = label ?? (kind === 'entity' ? 'TenBang\nKhoaChinh PK\nCot' : kind === 'group' ? 'Khung' : k.label);
  const size = kind === 'group' || kind === 'text' || kind === 'note' ? { w: k.w, h: k.h } : fitSize(kind, text);
  return { id: newId('n', taken), kind, x: snap(x - size.w / 2), y: snap(y - size.h / 2), w: size.w, h: size.h, label: text, layer: layer || diagram.layers[0].id };
}

export function makeEdge(diagram, from, to, layer) {
  const taken = new Set([...diagram.nodes.map((n) => n.id), ...diagram.edges.map((e) => e.id)]);
  const a = diagram.nodes.find((n) => n.id === from);
  const b = diagram.nodes.find((n) => n.id === to);
  const er = a?.kind === 'entity' && b?.kind === 'entity';
  return { id: newId('e', taken), from, to, label: '', layer: layer || a?.layer || diagram.layers[0].id, arrow: er ? 'none' : 'end', route: 'straight', ...(er ? { fromCard: 'one', toCard: 'many' } : {}) };
}

// Make any loaded object a valid diagram (unknown kinds become process, missing layers are added).
export function sanitize(d) {
  const base = emptyDiagram();
  const layers = Array.isArray(d?.layers) && d.layers.length ? d.layers.map((l, i) => ({ id: String(l.id || `l${i + 1}`), name: String(l.name || `Lớp ${i + 1}`), visible: l.visible !== false, locked: !!l.locked })) : base.layers;
  const layerIds = new Set(layers.map((l) => l.id));
  const nodes = (d?.nodes || [])
    .filter((n) => n && n.id != null)
    .map((n) => ({
      id: String(n.id),
      kind: KINDS[n.kind] ? n.kind : 'process',
      x: Number(n.x) || 0,
      y: Number(n.y) || 0,
      w: Math.max(20, Number(n.w) || 120),
      h: Math.max(20, Number(n.h) || 50),
      label: String(n.label ?? ''),
      layer: layerIds.has(n.layer) ? n.layer : layers[0].id,
      ...(COLORS[n.color] ? { color: n.color } : {}),
    }));
  const ids = new Set(nodes.map((n) => n.id));
  const edges = (d?.edges || [])
    .filter((e) => e && ids.has(String(e.from)) && ids.has(String(e.to)))
    .map((e, i) => ({
      id: String(e.id ?? `e${i + 1}`),
      from: String(e.from),
      to: String(e.to),
      label: String(e.label ?? ''),
      layer: layerIds.has(e.layer) ? e.layer : layers[0].id,
      arrow: ['end', 'both', 'none'].includes(e.arrow) ? e.arrow : 'end',
      route: e.route === 'elbow' ? 'elbow' : 'straight',
      ...(e.dashed ? { dashed: true } : {}),
      ...(e.fromCard === 'one' || e.fromCard === 'many' ? { fromCard: e.fromCard } : {}),
      ...(e.toCard === 'one' || e.toCard === 'many' ? { toCard: e.toCard } : {}),
    }));
  return { layers, nodes, edges };
}

// ---------------------------------------------------------------- automatic layout

// Layered layout (used for Mermaid text): ranks by longest path, order by barycentre,
// nodes of the same subgraph kept next to each other, then frames drawn around their members.
// graph = { direction, nodes: [{ id, kind, label }], edges: [{ from, to }], groups: [{ id, label, members, parent }] }
export function layoutGraph(graph, positions = {}) {
  const dir = graph.direction || 'TB';
  const horizontal = dir === 'LR' || dir === 'RL';
  const nodes = graph.nodes.map((n) => ({ ...n, ...fitSize(n.kind, n.label) }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const groupOf = new Map();
  for (const g of graph.groups) for (const m of g.members) if (byId.has(m)) groupOf.set(m, g.id);
  const groupIndex = new Map(graph.groups.map((g, i) => [g.id, i]));

  const allFixed = nodes.length > 0 && nodes.every((n) => positions[n.id]);
  if (!allFixed) {
    // ranks: longest path over the DAG left after dropping back edges (DFS order)
    const out = new Map(nodes.map((n) => [n.id, []]));
    const state = new Map();
    const dag = [];
    const visit = (id) => {
      state.set(id, 1);
      for (const e of graph.edges) {
        if (e.from !== id || !byId.has(e.to) || e.from === e.to) continue;
        if (state.get(e.to) === 1) continue; // back edge
        dag.push([e.from, e.to]);
        if (!state.get(e.to)) visit(e.to);
      }
      state.set(id, 2);
    };
    for (const n of nodes) if (!state.get(n.id)) visit(n.id);
    const uniq = [...new Set(dag.map(([a, b]) => `${a}\u0000${b}`))].map((k) => k.split('\u0000'));
    for (const [a, b] of uniq) out.get(a).push(b);
    const indeg = new Map(nodes.map((n) => [n.id, 0]));
    for (const [, b] of uniq) indeg.set(b, indeg.get(b) + 1);
    const rank = new Map(nodes.map((n) => [n.id, 0]));
    const queue = nodes.filter((n) => !indeg.get(n.id)).map((n) => n.id);
    while (queue.length) {
      const id = queue.shift();
      for (const b of out.get(id)) {
        rank.set(b, Math.max(rank.get(b), rank.get(id) + 1));
        indeg.set(b, indeg.get(b) - 1);
        if (!indeg.get(b)) queue.push(b);
      }
    }
    // a block nothing points to (Airflow, a security rule) sits just before what it points to,
    // and not before the rest of its subgraph, so frames do not stretch back over other frames
    const hasIn = new Set(uniq.map(([, b]) => b));
    const groupMin = new Map();
    for (const n of nodes) {
      const g = groupOf.get(n.id);
      if (g == null || !hasIn.has(n.id)) continue;
      groupMin.set(g, Math.min(groupMin.get(g) ?? Infinity, rank.get(n.id)));
    }
    for (const n of nodes) {
      const next = out.get(n.id);
      if (hasIn.has(n.id)) continue;
      const g = groupOf.get(n.id);
      if (!next.length) {
        // not connected yet: stand with the rest of its subgraph
        if (g != null && groupMin.has(g) && groupMin.get(g) > rank.get(n.id)) rank.set(n.id, groupMin.get(g));
        continue;
      }
      const first = Math.min(...next.map((b) => rank.get(b)));
      let r = first - 1;
      if (g != null && groupMin.has(g)) {
        // already next to its subgraph (e.g. the source that starts it): leave it
        if (rank.get(n.id) >= groupMin.get(g) - 1) continue;
        r = Math.min(groupMin.get(g), first);
      }
      if (r > rank.get(n.id)) rank.set(n.id, r);
    }
    const maxRank = Math.max(0, ...rank.values());
    const layers = Array.from({ length: maxRank + 1 }, () => []);
    nodes.forEach((n, i) => layers[rank.get(n.id)].push({ id: n.id, order: i }));

    const neighbours = (id, up) => uniq.filter(([a, b]) => (up ? b === id : a === id)).map(([a, b]) => (up ? a : b));
    const pos = new Map();
    const setPos = () => layers.forEach((l) => l.forEach((x, i) => pos.set(x.id, i)));
    const cluster = (l) => {
      // keep members of one subgraph together, at the place of their first member
      const firstAt = new Map();
      l.forEach((x, i) => {
        const g = groupOf.get(x.id) ?? `_${x.id}`;
        if (!firstAt.has(g)) firstAt.set(g, i);
      });
      return l
        .map((x, i) => ({ ...x, i }))
        .sort((p, q) => firstAt.get(groupOf.get(p.id) ?? `_${p.id}`) - firstAt.get(groupOf.get(q.id) ?? `_${q.id}`) || p.i - q.i)
        .map(({ id, order }) => ({ id, order }));
    };
    for (let i = 0; i < layers.length; i += 1) layers[i] = cluster(layers[i].sort((p, q) => (groupIndex.get(groupOf.get(p.id)) ?? -1) - (groupIndex.get(groupOf.get(q.id)) ?? -1) || p.order - q.order));
    setPos();
    for (let sweep = 0; sweep < 4; sweep += 1) {
      const down = sweep % 2 === 0;
      const order = down ? layers.map((_, i) => i).slice(1) : layers.map((_, i) => i).reverse().slice(1);
      for (const li of order) {
        const l = layers[li];
        const bary = (x) => {
          const ns = neighbours(x.id, down).filter((m) => pos.has(m));
          return ns.length ? ns.reduce((s, m) => s + pos.get(m), 0) / ns.length : pos.get(x.id);
        };
        layers[li] = cluster(l.map((x) => ({ ...x, b: bary(x) })).sort((p, q) => p.b - q.b || p.order - q.order).map(({ id, order: o }) => ({ id, order: o })));
        setPos();
      }
    }

    // coordinates: main axis by rank, cross axis stacked, then pulled towards the parents
    const GAP_RANK = 66; // room for a short arrow label
    const GAP = 34;
    const main = (n) => (horizontal ? n.w : n.h);
    const crossSize = (n) => (horizontal ? n.h : n.w);
    let offset = 0;
    const crossPos = new Map(); // centre on the cross axis
    layers.forEach((l) => {
      const thick = Math.max(...l.map((x) => main(byId.get(x.id))));
      for (const x of l) {
        const n = byId.get(x.id);
        const m = offset + (thick - main(n)) / 2;
        if (horizontal) n.x = m;
        else n.y = m;
      }
      offset += thick + GAP_RANK;
      // cross axis
      const wants = l.map((x) => {
        const ps = neighbours(x.id, true).filter((m) => crossPos.has(m));
        return ps.length ? ps.reduce((s, m) => s + crossPos.get(m), 0) / ps.length : null;
      });
      let cursor = -Infinity;
      const placed = [];
      l.forEach((x, i) => {
        const n = byId.get(x.id);
        const size = crossSize(n);
        const extra = i > 0 && groupOf.get(l[i - 1].id) !== groupOf.get(x.id) ? 30 : 0;
        const want = wants[i];
        let c = want ??(cursor === -Infinity ? 0 : cursor + GAP + extra + size / 2);
        if (cursor !== -Infinity) c = Math.max(c, cursor + GAP + extra + size / 2);
        placed.push(c);
        cursor = c + size / 2;
      });
      // centre ranks without parents around 0
      if (wants.every((w) => w == null) && placed.length) {
        const first = placed[0] - crossSize(byId.get(l[0].id)) / 2;
        const last = placed[placed.length - 1] + crossSize(byId.get(l[l.length - 1].id)) / 2;
        const shift = (first + last) / 2;
        for (let i = 0; i < placed.length; i += 1) placed[i] -= shift;
      }
      l.forEach((x, i) => crossPos.set(x.id, placed[i]));
    });
    for (const n of nodes) {
      const c = crossPos.get(n.id);
      if (horizontal) n.y = c - n.h / 2;
      else n.x = c - n.w / 2;
    }
    if (dir === 'RL' || dir === 'BT') {
      const max = Math.max(...nodes.map((n) => (horizontal ? n.x + n.w : n.y + n.h)));
      for (const n of nodes) {
        if (horizontal) n.x = max - n.x - n.w;
        else n.y = max - n.y - n.h;
      }
    }
  }
  for (const n of nodes) {
    if (positions[n.id]) [n.x, n.y] = positions[n.id];
  }

  // frames around subgraphs, inner ones first
  const depth = (g) => (g.parent ? 1 + depth(graph.groups.find((p) => p.id === g.parent) || {}) : 0);
  const frames = [];
  const frameById = new Map();
  for (const g of [...graph.groups].sort((a, b) => depth(b) - depth(a))) {
    const inner = [...g.members.map((m) => byId.get(m)).filter(Boolean), ...graph.groups.filter((c) => c.parent === g.id).map((c) => frameById.get(c.id)).filter(Boolean)];
    let f;
    if (positions[g.id]) {
      const [x, y, w, h] = positions[g.id];
      f = { id: g.id, kind: 'group', label: g.label, x, y, w: w || 300, h: h || 200 };
    } else if (inner.length) {
      const b = bounds(inner);
      f = { id: g.id, kind: 'group', label: g.label, x: b.x - 22, y: b.y - 40, w: b.w + 44, h: b.h + 62 };
    } else continue;
    frames.push(f);
    frameById.set(g.id, f);
  }

  const all = [...frames.reverse(), ...nodes];
  const b = bounds(all);
  // with hand-placed positions (%% @pos) the coordinates are kept as written
  const fixed = Object.keys(positions).length > 0;
  const dx = fixed ? 0 : 40 - b.x;
  const dy = fixed ? 0 : 40 - b.y;
  const moved = (n) => ({ ...n, x: snap(n.x + dx), y: snap(n.y + dy) });
  return {
    layers: [{ id: 'l1', name: 'Lớp 1', visible: true, locked: false }],
    nodes: all.map((n) => ({ id: n.id, kind: n.kind, x: moved(n).x, y: moved(n).y, w: n.w, h: n.h, label: n.label, layer: 'l1', ...(n.color ? { color: n.color } : {}) })),
    edges: graph.edges
      .filter((e) => byId.has(e.from) || frameById.has(e.from))
      .filter((e) => byId.has(e.to) || frameById.has(e.to))
      .map((e, i) => ({
        id: `e${i + 1}`,
        from: e.from,
        to: e.to,
        label: e.label || '',
        layer: 'l1',
        arrow: e.arrow || 'end',
        route: e.route || 'straight',
        ...(e.dashed ? { dashed: true } : {}),
        ...(e.fromCard ? { fromCard: e.fromCard } : {}),
        ...(e.toCard ? { toCard: e.toCard } : {}),
      })),
  };
}

// Drawing order: per layer, frames (largest first), then arrows, then blocks.
export function drawOrder(diagram) {
  const visible = diagram.layers.filter((l) => l.visible);
  return visible.map((l) => {
    const nodes = diagram.nodes.filter((n) => n.layer === l.id);
    return {
      layer: l,
      frames: nodes.filter(isFrame).sort((a, b) => area(b) - area(a)),
      edges: diagram.edges.filter((e) => e.layer === l.id),
      blocks: nodes.filter((n) => !isFrame(n)),
    };
  });
}
