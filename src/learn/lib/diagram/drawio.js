// draw.io (diagrams.net) files: write an uncompressed .drawio, read one back (plain or compressed).
// Layers become draw.io layers; the course kind is kept in the style as dgkind=... so a round trip
// restores it, and files drawn in draw.io itself are mapped by shape.

import { KINDS, colorOf, sanitize } from './model.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#xa;');

const SHAPE_STYLE = {
  rect: 'rounded=0;',
  pill: 'rounded=1;arcSize=50;',
  diamond: 'rhombus;',
  parallelogram: 'shape=parallelogram;perimeter=parallelogramPerimeter;fixedSize=1;size=14;',
  document: 'shape=document;boundedLbl=1;size=0.18;',
  cylinder: 'shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=10;',
  card: 'rounded=1;arcSize=14;',
  entity: 'swimlane;fontStyle=1;startSize=28;align=center;verticalAlign=top;horizontal=1;rounded=1;arcSize=6;',
  group: 'rounded=1;arcSize=4;dashed=1;fillOpacity=40;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontStyle=1;',
  note: 'shape=note;size=14;',
  text: 'text;strokeColor=none;fillColor=none;',
};

function nodeStyle(n) {
  const k = KINDS[n.kind];
  const c = colorOf(n);
  const base = SHAPE_STYLE[k.shape] || SHAPE_STYLE.rect;
  const colors = k.shape === 'text' ? `fontColor=${c.text};` : `fillColor=${c.fill};strokeColor=${c.stroke};fontColor=${c.text};`;
  const extra = k.shape === 'entity' ? `swimlaneFillColor=#ffffff;` : '';
  return `${base}whiteSpace=wrap;html=1;${colors}${extra}fontFamily=Helvetica;fontSize=13;dgkind=${n.kind};${n.color ? `dgcolor=${n.color};` : ''}`;
}

function edgeStyle(e) {
  let s = 'html=1;rounded=0;fontSize=12;strokeColor=#3d4650;';
  s += e.route === 'elbow' ? 'edgeStyle=orthogonalEdgeStyle;' : 'edgeStyle=none;';
  if (e.dashed) s += 'dashed=1;';
  if (e.fromCard || e.toCard) {
    s += `startArrow=${e.fromCard === 'many' ? 'ERmany' : e.fromCard === 'one' ? 'ERmandOne' : 'none'};startFill=0;`;
    s += `endArrow=${e.toCard === 'many' ? 'ERmany' : e.toCard === 'one' ? 'ERmandOne' : 'none'};endFill=0;`;
  } else {
    s += `endArrow=${e.arrow === 'none' ? 'none' : 'block'};endFill=1;`;
    s += `startArrow=${e.arrow === 'both' ? 'block' : 'none'};startFill=1;`;
  }
  return s;
}

const layerCellId = (i) => (i === 0 ? '1' : `layer-${i}`);

export function toDrawio(diagram, title = 'Sơ đồ') {
  const cells = ['<mxCell id="0" />'];
  diagram.layers.forEach((l, i) => {
    const attrs = [`id="${layerCellId(i)}"`, 'parent="0"', `value="${esc(l.name)}"`];
    if (!l.visible) attrs.push('visible="0"');
    if (l.locked) attrs.push('style="locked=1;"');
    cells.push(`<mxCell ${attrs.join(' ')} />`);
  });
  const layerOf = (id) => layerCellId(Math.max(0, diagram.layers.findIndex((l) => l.id === id)));
  // frames first so they sit behind the blocks
  const ordered = [...diagram.nodes].sort((a, b) => (a.kind === 'group' ? 0 : 1) - (b.kind === 'group' ? 0 : 1));
  for (const n of ordered) {
    let value = esc(n.label);
    if (n.kind === 'entity') {
      const [title2, ...fields] = n.label.split('\n');
      value = esc(title2);
      cells.push(`<mxCell id="${esc(n.id)}" value="${value}" style="${nodeStyle(n)}" vertex="1" parent="${layerOf(n.layer)}"><mxGeometry x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" as="geometry" /></mxCell>`);
      cells.push(`<mxCell id="${esc(n.id)}-fields" value="${esc(fields.join('\n'))}" style="text;html=1;whiteSpace=wrap;align=left;verticalAlign=top;spacingLeft=8;spacingTop=2;fontSize=12;fontColor=#1f2933;dgpart=fields;" vertex="1" parent="${esc(n.id)}"><mxGeometry y="28" width="${n.w}" height="${Math.max(20, n.h - 28)}" as="geometry" /></mxCell>`);
      continue;
    }
    cells.push(`<mxCell id="${esc(n.id)}" value="${value}" style="${nodeStyle(n)}" vertex="1" parent="${layerOf(n.layer)}"><mxGeometry x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" as="geometry" /></mxCell>`);
  }
  for (const e of diagram.edges) {
    cells.push(`<mxCell id="${esc(e.id)}" value="${esc(e.label || '')}" style="${edgeStyle(e)}" edge="1" parent="${layerOf(e.layer)}" source="${esc(e.from)}" target="${esc(e.to)}"><mxGeometry relative="1" as="geometry" /></mxCell>`);
  }
  return [
    '<mxfile host="trinpb04.vercel.app" agent="learn-diagram" version="1">',
    `  <diagram id="dg" name="${esc(title)}">`,
    '    <mxGraphModel grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0">',
    '      <root>',
    ...cells.map((c) => `        ${c}`),
    '      </root>',
    '    </mxGraphModel>',
    '  </diagram>',
    '</mxfile>',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------- reading

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1]] = decode(m[3] ?? m[4] ?? '');
  return out;
}

function parseStyle(s) {
  const out = {};
  for (const part of String(s || '').split(';')) {
    if (!part) continue;
    const i = part.indexOf('=');
    if (i < 0) out[part] = '1';
    else out[part.slice(0, i)] = part.slice(i + 1);
  }
  return out;
}

// HTML labels from draw.io: <br> and block ends become new lines, tags dropped.
function plain(value) {
  return decode(
    String(value || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(div|p|li)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/\u00a0/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

async function inflate(b64) {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const text = await new Response(stream).text();
  return decodeURIComponent(text);
}

function kindFromStyle(st) {
  if (st.dgkind && KINDS[st.dgkind]) return st.dgkind;
  if (st.text != null) return 'text';
  if (st.rhombus != null || st.shape === 'rhombus') return 'decision';
  if (st.shape?.startsWith('cylinder') || st.shape === 'datastore') return 'database';
  if (st.shape === 'document') return 'document';
  if (st.shape === 'parallelogram') return 'io';
  if (st.shape === 'note') return 'note';
  if (st.swimlane != null || st.shape === 'table') return 'entity';
  if (st.ellipse != null || (st.rounded === '1' && Number(st.arcSize) >= 40)) return 'start';
  if (st.container === '1' || st.group != null || (st.dashed === '1' && st.verticalAlign === 'top')) return 'group';
  return 'process';
}

const cardOf = (arrow) => (!arrow || arrow === 'none' ? null : /many/i.test(arrow) ? 'many' : /one|mandOne/i.test(arrow) ? 'one' : null);

export async function fromDrawio(xml) {
  let text = String(xml);
  const diagramTag = text.match(/<diagram\b[^>]*>([\s\S]*?)<\/diagram>/);
  if (diagramTag && !/<mxGraphModel/.test(diagramTag[1]) && diagramTag[1].trim()) {
    text = await inflate(diagramTag[1]);
  }
  if (!/<mxGraphModel/.test(text) && !/<mxCell/.test(text)) throw new Error('Không thấy sơ đồ draw.io trong tệp này.');
  const cells = [];
  for (const m of text.matchAll(/<mxCell\b([^>]*?)(\/>|>([\s\S]*?)<\/mxCell>)/g)) {
    const a = attrs(m[1]);
    const geo = m[3] ? m[3].match(/<mxGeometry\b([^>]*?)\/?>/) : null;
    cells.push({ ...a, geo: geo ? attrs(geo[1]) : null });
  }
  // also <object label=...><mxCell ...></object> wrappers
  for (const m of text.matchAll(/<(?:object|UserObject)\b([^>]*)>\s*<mxCell\b([^>]*?)(\/>|>([\s\S]*?)<\/mxCell>)\s*<\/(?:object|UserObject)>/g)) {
    const o = attrs(m[1]);
    const a = attrs(m[2]);
    const geo = m[4] ? m[4].match(/<mxGeometry\b([^>]*?)\/?>/) : null;
    cells.push({ ...a, id: o.id, value: o.label ?? '', geo: geo ? attrs(geo[1]) : null });
  }
  const byId = new Map(cells.map((c) => [c.id, c]));
  const root = cells.find((c) => c.parent == null || c.parent === '')?.id ?? '0';
  const layerCells = cells.filter((c) => c.parent === root && c.vertex !== '1' && c.edge !== '1');
  const layers = (layerCells.length ? layerCells : [{ id: '1', value: 'Lớp 1' }]).map((c, i) => ({
    id: `l${i + 1}`,
    name: plain(c.value) || `Lớp ${i + 1}`,
    visible: c.visible !== '0',
    locked: parseStyle(c.style).locked === '1',
    cell: c.id,
  }));
  const layerByCell = new Map(layers.map((l) => [l.cell, l.id]));
  // walk up to the layer, adding parent offsets (children of groups/containers are relative)
  const place = (c) => {
    let x = Number(c.geo?.x) || 0;
    let y = Number(c.geo?.y) || 0;
    let p = byId.get(c.parent);
    while (p && !layerByCell.has(p.id) && p.id !== root) {
      x += Number(p.geo?.x) || 0;
      y += Number(p.geo?.y) || 0;
      p = byId.get(p.parent);
    }
    return { x, y, layer: p ? layerByCell.get(p.id) : layers[0].id };
  };
  const nodes = [];
  const fieldsOf = new Map();
  for (const c of cells) {
    if (c.vertex !== '1') continue;
    const st = parseStyle(c.style);
    if (st.dgpart === 'fields') {
      fieldsOf.set(c.parent, plain(c.value));
      continue;
    }
    const parent = byId.get(c.parent);
    // rows inside a draw.io table/swimlane become fields of the entity
    if (parent && parent.vertex === '1' && kindFromStyle(parseStyle(parent.style)) === 'entity') {
      const prev = fieldsOf.get(parent.id);
      fieldsOf.set(parent.id, prev ? `${prev}\n${plain(c.value)}` : plain(c.value));
      continue;
    }
    const kind = kindFromStyle(st);
    const { x, y, layer } = place(c);
    nodes.push({
      id: c.id,
      kind,
      x: Math.round(x),
      y: Math.round(y),
      w: Math.round(Number(c.geo?.width) || 120),
      h: Math.round(Number(c.geo?.height) || 60),
      label: plain(c.value),
      layer,
      ...(st.dgcolor ? { color: st.dgcolor } : {}),
    });
  }
  for (const n of nodes) {
    if (n.kind === 'entity' && fieldsOf.get(n.id)) n.label = `${n.label}\n${fieldsOf.get(n.id)}`;
  }
  const ids = new Set(nodes.map((n) => n.id));
  const edges = [];
  for (const c of cells) {
    if (c.edge !== '1' || !ids.has(c.source) || !ids.has(c.target)) continue;
    const st = parseStyle(c.style);
    const fromCard = cardOf(st.startArrow);
    const toCard = cardOf(st.endArrow);
    const endHead = st.endArrow ? st.endArrow !== 'none' : true;
    const startHead = st.startArrow ? st.startArrow !== 'none' : false;
    edges.push({
      id: c.id,
      from: c.source,
      to: c.target,
      label: plain(c.value),
      layer: place(c).layer,
      route: st.edgeStyle && st.edgeStyle !== 'none' ? 'elbow' : 'straight',
      ...(st.dashed === '1' ? { dashed: true } : {}),
      ...(fromCard || toCard ? { fromCard: fromCard || undefined, toCard: toCard || undefined, arrow: 'none' } : { arrow: endHead && startHead ? 'both' : endHead ? 'end' : 'none' }),
    });
  }
  return sanitize({ layers: layers.map((l) => ({ id: l.id, name: l.name, visible: l.visible, locked: l.locked })), nodes, edges });
}
