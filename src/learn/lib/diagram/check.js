// Grader: compares a learner's diagram with the rules of an exercise.
//
// spec = {
//   nodes: { key: { name, label: [keywords], kind?: kind | [kinds], in?: frameKey } },
//            a node spec of kind 'group' is a frame; label keywords match without case or marks
//   edges: [ ['a', 'b'] | { from, to, label?: [keywords], dashed?: bool, undirected?: bool,
//            card?: ['one'|'many', 'one'|'many'] (from end, to end), back?: true (ignored by flow) } ],
//   exact?: true        no extra arrows between the named blocks, no extra unnamed blocks
//   flow?: 'LR' | 'TB'  every named arrow goes right (LR) or down (TB)
//   noCrossing?: true   arrows do not cross each other
//   noOverlap?: true    blocks do not overlap
//   direction?: 'LR'    (Mermaid exercises) the header direction
// }
// Returns { ok, message, problems: [text] }.

import { KINDS, norm, center, routeEdge, segmentsCross, framesOf, isFrame, isDecor } from './model.js';

const kindName = (k) => KINDS[k]?.label.toLowerCase() || k;
const asList = (x) => (x == null ? [] : [].concat(x));

function matches(label, keywords) {
  const l = norm(label);
  return asList(keywords).some((k) => l.includes(norm(k)));
}

// ERD tables are named by their first line; the column list must not decide the match.
function nodeMatches(n, keywords) {
  return matches(n.kind === 'entity' ? n.label.split('\n')[0] : n.label, keywords);
}

function edgeSpec(e) {
  return Array.isArray(e) ? { from: e[0], to: e[1], ...(e[2] || {}) } : e;
}

export function gradeDiagram(diagram, spec, extra = {}) {
  const problems = [];
  const nodes = diagram.nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const specNodes = Object.entries(spec.nodes || {});
  const assigned = new Map(); // spec key -> node
  const used = new Set();

  if (spec.direction && extra.direction && spec.direction !== extra.direction) {
    problems.push(`Hướng sơ đồ cần là ${spec.direction} (dòng đầu "flowchart ${spec.direction}"), đang là ${extra.direction}.`);
  }

  // 1. find each named block: label first, then kind
  // more specific rules (with a kind) are matched first so a loose rule does not steal their block
  const order = [...specNodes].sort((a, b) => (b[1].kind ? 1 : 0) - (a[1].kind ? 1 : 0));
  for (const [key, s] of order) {
    const kinds = asList(s.kind);
    const pool = nodes.filter((n) => !used.has(n.id) && (s.kind === 'group' ? isFrame(n) : !isFrame(n) || kinds.includes('group')) && nodeMatches(n, s.label));
    const good = pool.find((n) => !kinds.length || kinds.includes(n.kind));
    const pick = good || pool[0];
    if (!pick) {
      problems.push(s.kind === 'group' ? `Thiếu khung "${s.name}".` : `Thiếu khối "${s.name}".`);
      continue;
    }
    assigned.set(key, pick);
    used.add(pick.id);
    if (!good) {
      const want = kinds.map(kindName).join(' hoặc ');
      problems.push(`Khối "${pick.label.split('\n')[0]}" nên dùng hình ${want}, đang là ${kindName(pick.kind)}.`);
    }
  }

  // 2. frames
  const frames = framesOf(diagram);
  for (const [key, s] of specNodes) {
    if (!s.in) continue;
    const n = assigned.get(key);
    const f = assigned.get(s.in);
    if (!n || !f) continue;
    if (!frames.get(n.id).includes(f.id)) problems.push(`Khối "${s.name}" cần nằm trong khung "${spec.nodes[s.in].name}".`);
  }

  // 3. arrows
  const edges = diagram.edges.filter((e) => byId.has(e.from) && byId.has(e.to));
  const named = new Set();
  const flowEdges = [];
  for (const raw of spec.edges || []) {
    const s = edgeSpec(raw);
    const a = assigned.get(s.from);
    const b = assigned.get(s.to);
    if (!a || !b) continue;
    const an = spec.nodes[s.from].name;
    const bn = spec.nodes[s.to].name;
    let e = edges.find((x) => x.from === a.id && x.to === b.id);
    let reversed = false;
    if (!e) {
      e = edges.find((x) => x.from === b.id && x.to === a.id);
      reversed = !!e;
    }
    if (!e) {
      problems.push(`Thiếu mũi tên từ "${an}" tới "${bn}".`);
      continue;
    }
    named.add(e.id);
    // an arrow drawn both ways or without a head has no direction to get wrong
    if (reversed && !s.undirected && e.arrow === 'end') {
      problems.push(`Mũi tên giữa "${an}" và "${bn}" đang ngược chiều: dữ liệu đi từ "${an}" sang "${bn}".`);
      continue;
    }
    if (s.label && !matches(e.label, s.label)) {
      problems.push(`Mũi tên "${an}" → "${bn}" cần có nhãn, ví dụ "${asList(s.label)[0]}"${e.label ? `, đang là "${e.label}"` : ''}.`);
    }
    if (s.dashed === true && !e.dashed) problems.push(`Mũi tên "${an}" → "${bn}" nên là nét đứt (quan hệ điều khiển hoặc giám sát, không phải luồng dữ liệu).`);
    if (s.dashed === false && e.dashed) problems.push(`Mũi tên "${an}" → "${bn}" là luồng dữ liệu, nên dùng nét liền.`);
    if (s.card) {
      const [fc, tc] = reversed ? [e.toCard, e.fromCard] : [e.fromCard, e.toCard];
      if (fc !== s.card[0] || tc !== s.card[1]) {
        const word = (c) => (c === 'one' ? '1' : c === 'many' ? 'nhiều' : 'chưa đặt');
        problems.push(`Quan hệ "${an}" - "${bn}" cần là ${word(s.card[0])} - ${word(s.card[1])} (phía "${an}" là ${word(s.card[0])}), đang là ${word(fc)} - ${word(tc)}.`);
      }
    }
    if (!s.back) flowEdges.push([a, b, an, bn]);
  }

  // 4. strict mode
  if (spec.exact) {
    const mine = new Set([...assigned.values()].map((n) => n.id));
    for (const e of edges) {
      if (named.has(e.id) || !mine.has(e.from) || !mine.has(e.to)) continue;
      problems.push(`Mũi tên thừa: "${byId.get(e.from).label.split('\n')[0]}" → "${byId.get(e.to).label.split('\n')[0]}".`);
    }
    for (const n of nodes) {
      if (mine.has(n.id) || isDecor(n) || isFrame(n)) continue;
      problems.push(`Khối thừa: "${n.label.split('\n')[0] || 'không tên'}".`);
    }
  }

  // 5. layout rules
  if (spec.flow) {
    let bad = 0;
    let example = null;
    for (const [a, b, an, bn] of flowEdges) {
      const ca = center(a);
      const cb = center(b);
      const okDir = spec.flow === 'LR' ? cb.x - ca.x >= 20 : cb.y - ca.y >= 20;
      if (!okDir) {
        bad += 1;
        example = example || `"${an}" → "${bn}"`;
      }
    }
    if (bad) problems.push(`${bad} mũi tên chưa đi ${spec.flow === 'LR' ? 'từ trái sang phải' : 'từ trên xuống dưới'}, ví dụ ${example}.`);
  }
  if (spec.noCrossing) {
    const segs = edges.map((e) => {
      const pts = routeEdge(e, byId.get(e.from), byId.get(e.to));
      return { e, s: pts.slice(1).map((p, i) => [pts[i], p]) };
    });
    let crossings = 0;
    for (let i = 0; i < segs.length; i += 1) {
      for (let j = i + 1; j < segs.length; j += 1) {
        const x = segs[i].e;
        const y = segs[j].e;
        if (x.from === y.from || x.from === y.to || x.to === y.from || x.to === y.to) continue;
        if (segs[i].s.some(([p, q]) => segs[j].s.some(([r, t]) => segmentsCross(p, q, r, t)))) crossings += 1;
      }
    }
    if (crossings) problems.push(`Còn ${crossings} chỗ mũi tên cắt nhau. Đổi chỗ các khối để đường đi thẳng hơn.`);
  }
  if (spec.noOverlap) {
    const solid = nodes.filter((n) => !isFrame(n));
    let overlaps = 0;
    for (let i = 0; i < solid.length; i += 1) {
      for (let j = i + 1; j < solid.length; j += 1) {
        const a = solid[i];
        const b = solid[j];
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps += 1;
      }
    }
    if (overlaps) problems.push(`Có ${overlaps} cặp khối đè lên nhau.`);
  }

  const ok = problems.length === 0;
  return {
    ok,
    problems,
    message: ok ? 'Sơ đồ có đủ khối, đúng mũi tên và đạt các yêu cầu của đề.' : `Còn ${problems.length} điểm cần sửa.`,
  };
}

// Human summary of what an exercise checks (shown before submitting, without giving the answer).
export function describeSpec(spec, type) {
  const out = [];
  const nNodes = Object.values(spec.nodes || {}).filter((s) => s.kind !== 'group').length;
  const nFrames = Object.values(spec.nodes || {}).filter((s) => s.kind === 'group').length;
  out.push(`${nNodes} khối được nhận theo tên (không phân biệt hoa thường, có dấu hay không); khối thường cần đúng loại hình.`);
  if (nFrames) out.push(`${nFrames} khung nhóm; khối nằm trong khung khi tâm của nó nằm trong khung.`);
  if ((spec.edges || []).length) out.push(`${spec.edges.length} mũi tên, có kiểm tra chiều.`);
  if ((spec.edges || []).some((e) => edgeSpec(e).label)) out.push('Một số mũi tên cần có nhãn.');
  if ((spec.edges || []).some((e) => edgeSpec(e).card)) out.push('Quan hệ ERD cần đúng phía 1 và phía nhiều.');
  if ((spec.edges || []).some((e) => edgeSpec(e).dashed != null)) out.push('Phân biệt nét liền (luồng dữ liệu) và nét đứt (điều khiển, giám sát).');
  if (spec.exact) out.push('Không thừa khối hay mũi tên giữa các khối (khung, chữ và ghi chú thì thoải mái).');
  if (spec.flow) out.push(spec.flow === 'LR' ? 'Luồng đi từ trái sang phải.' : 'Luồng đi từ trên xuống dưới.');
  if (spec.noCrossing) out.push('Không có mũi tên cắt nhau.');
  if (spec.noOverlap) out.push('Không có khối đè lên nhau.');
  if (type === 'mermaid' && spec.direction) out.push(`Dòng đầu là flowchart ${spec.direction}.`);
  return out;
}
