import { ICONS } from './icons';
import { KINDS, colorOf, wrapText, routeEdge, midPoint, drawOrder, FONT } from '../../lib/diagram/model';

// SVG drawing of a diagram in world coordinates. Only explicit colours and attributes are used,
// so the same markup can be serialised to a standalone SVG/PNG (see lib/diagram/image.js).

const LINE_H = 17;

function Label({ lines, x, y, color, size = 13, anchor = 'middle', weight }) {
  const top = y - ((lines.length - 1) * LINE_H) / 2;
  return (
    <text x={x} y={top} fill={color} fontSize={size} fontFamily={FONT} textAnchor={anchor} dominantBaseline="central" fontWeight={weight}>
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : LINE_H}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

function EntityBody({ n, c }) {
  const [title, ...fields] = n.label.split('\n');
  return (
    <>
      <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={6} fill="#ffffff" stroke={c.stroke} strokeWidth={1.5} />
      <path d={`M${n.x + 6} ${n.y} H${n.x + n.w - 6} Q${n.x + n.w} ${n.y} ${n.x + n.w} ${n.y + 6} V${n.y + 30} H${n.x} V${n.y + 6} Q${n.x} ${n.y} ${n.x + 6} ${n.y} Z`} fill={c.fill} stroke={c.stroke} strokeWidth={1.5} />
      <text x={n.x + n.w / 2} y={n.y + 15} fill={c.text} fontSize={13} fontWeight={700} fontFamily={FONT} textAnchor="middle" dominantBaseline="central">
        {title}
      </text>
      {fields.map((f, i) => {
        const key = f.match(/\s(PK|FK|UK)(,\s*(PK|FK|UK))*$/);
        const name = key ? f.slice(0, key.index) : f;
        return (
          <text key={i} x={n.x + 10} y={n.y + 44 + i * 20} fill="#1f2933" fontSize={12.5} fontFamily={FONT} dominantBaseline="central">
            {name}
            {key && (
              <tspan fill={c.stroke} fontWeight={700} fontSize={11}>
                {'  '}{key[0].trim()}
              </tspan>
            )}
          </text>
        );
      })}
    </>
  );
}

export function NodeShape({ n }) {
  const k = KINDS[n.kind] || KINDS.process;
  const c = colorOf(n);
  const { x, y, w, h } = n;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const stroke = { fill: c.fill, stroke: c.stroke, strokeWidth: 1.5 };
  switch (k.shape) {
    case 'entity':
      return <EntityBody n={n} c={c} />;
    case 'group':
      return (
        <>
          <rect x={x} y={y} width={w} height={h} rx={10} fill={c.fill} fillOpacity={0.45} stroke={c.stroke} strokeWidth={1.5} strokeDasharray="7 5" />
          <text x={x + 12} y={y + 18} fill={c.text} fontSize={13} fontWeight={700} fontFamily={FONT} dominantBaseline="central">
            {n.label.split('\n')[0]}
          </text>
        </>
      );
    case 'text':
      return <Label lines={wrapText(n.label, w - 8)} x={cx} y={cy} color={c.text} size={14} />;
    case 'note':
      return (
        <>
          <path d={`M${x} ${y} H${x + w - 14} L${x + w} ${y + 14} V${y + h} H${x} Z`} {...stroke} />
          <path d={`M${x + w - 14} ${y} V${y + 14} H${x + w}`} fill="none" stroke={c.stroke} strokeWidth={1.2} />
          <Label lines={wrapText(n.label, w - 20)} x={cx} y={cy} color={c.text} size={12.5} />
        </>
      );
    case 'pill':
      return (
        <>
          <rect x={x} y={y} width={w} height={h} rx={h / 2} {...stroke} />
          <Label lines={wrapText(n.label, w - 28)} x={cx} y={cy} color={c.text} />
        </>
      );
    case 'diamond':
      return (
        <>
          <polygon points={`${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`} {...stroke} />
          <Label lines={wrapText(n.label, w * 0.58)} x={cx} y={cy} color={c.text} />
        </>
      );
    case 'parallelogram':
      return (
        <>
          <polygon points={`${x + 14},${y} ${x + w},${y} ${x + w - 14},${y + h} ${x},${y + h}`} {...stroke} />
          <Label lines={wrapText(n.label, w - 40)} x={cx} y={cy} color={c.text} />
        </>
      );
    case 'document':
      return (
        <>
          <path d={`M${x} ${y} H${x + w} V${y + h - 10} Q${x + w * 0.75} ${y + h - 22} ${cx} ${y + h - 10} T${x} ${y + h - 10} Z`} {...stroke} />
          <Label lines={wrapText(n.label, w - 24)} x={cx} y={cy - 5} color={c.text} />
        </>
      );
    case 'cylinder': {
      const ry = 9;
      const Icon = ICONS[k.icon];
      return (
        <>
          <path d={`M${x} ${y + ry} A${w / 2} ${ry} 0 0 1 ${x + w} ${y + ry} V${y + h - ry} A${w / 2} ${ry} 0 0 1 ${x} ${y + h - ry} Z`} {...stroke} />
          <path d={`M${x} ${y + ry} A${w / 2} ${ry} 0 0 0 ${x + w} ${y + ry}`} fill="none" stroke={c.stroke} strokeWidth={1.5} />
          {Icon && h >= 76 && <Icon x={cx - 8} y={y + ry + 6} width={16} height={16} color={c.stroke} strokeWidth={2} />}
          <Label lines={wrapText(n.label, w - 20)} x={cx} y={cy + (h >= 76 ? 10 : 4)} color={c.text} />
        </>
      );
    }
    case 'card': {
      const Icon = ICONS[k.icon];
      const lines = wrapText(n.label, w - 58);
      return (
        <>
          <rect x={x} y={y} width={w} height={h} rx={9} {...stroke} />
          <rect x={x} y={y} width={5} height={h} rx={2} fill={c.stroke} />
          {Icon && <Icon x={x + 14} y={cy - 11} width={22} height={22} color={c.stroke} strokeWidth={1.8} />}
          <Label lines={lines} x={x + 44 + (w - 54) / 2} y={cy} color={c.text} />
        </>
      );
    }
    default:
      return (
        <>
          <rect x={x} y={y} width={w} height={h} rx={4} {...stroke} />
          <Label lines={wrapText(n.label, w - 20)} x={cx} y={cy} color={c.text} />
        </>
      );
  }
}

const EDGE_COLOR = '#3d4650';

function head(p, q, size = 10) {
  // triangle with its tip at q, pointing from p to q
  const a = Math.atan2(q.y - p.y, q.x - p.x);
  const l = { x: q.x - size * Math.cos(a - 0.42), y: q.y - size * Math.sin(a - 0.42) };
  const r = { x: q.x - size * Math.cos(a + 0.42), y: q.y - size * Math.sin(a + 0.42) };
  return `M${q.x} ${q.y} L${l.x} ${l.y} L${r.x} ${r.y} Z`;
}

// Crow's foot notation at end q (coming from p): one = two bars, many = foot + bar.
function card(p, q, kind) {
  const a = Math.atan2(q.y - p.y, q.x - p.x);
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const nx = -uy;
  const ny = ux;
  const at = (d) => ({ x: q.x - ux * d, y: q.y - uy * d });
  const bar = (d) => {
    const m = at(d);
    return `M${m.x + nx * 7} ${m.y + ny * 7} L${m.x - nx * 7} ${m.y - ny * 7}`;
  };
  if (kind === 'one') return `${bar(8)} ${bar(13)}`;
  const tip = at(14);
  return `M${tip.x} ${tip.y} L${q.x + nx * 8} ${q.y + ny * 8} M${tip.x} ${tip.y} L${q.x} ${q.y} M${tip.x} ${tip.y} L${q.x - nx * 8} ${q.y - ny * 8} ${bar(18)}`;
}

export function EdgeShape({ e, a, b }) {
  const pts = routeEdge(e, a, b);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const first = pts[0];
  const second = pts[1];
  const m = midPoint(pts);
  const lw = e.label ? Math.max(...e.label.split('\n').map((l) => l.length)) * 6.8 + 12 : 0;
  const lh = e.label ? e.label.split('\n').length * 16 + 4 : 0;
  return (
    <g>
      <path d={d} fill="none" stroke={EDGE_COLOR} strokeWidth={1.6} strokeDasharray={e.dashed ? '6 5' : undefined} strokeLinejoin="round" />
      {(e.fromCard || e.toCard) ? (
        <>
          {e.toCard && <path d={card(prev, last, e.toCard)} fill="none" stroke={EDGE_COLOR} strokeWidth={1.6} />}
          {e.fromCard && <path d={card(second, first, e.fromCard)} fill="none" stroke={EDGE_COLOR} strokeWidth={1.6} />}
        </>
      ) : (
        <>
          {e.arrow !== 'none' && <path d={head(prev, last)} fill={EDGE_COLOR} />}
          {e.arrow === 'both' && <path d={head(second, first)} fill={EDGE_COLOR} />}
        </>
      )}
      {e.label && (
        <>
          <rect x={m.x - lw / 2} y={m.y - lh / 2} width={lw} height={lh} rx={4} fill="#ffffff" fillOpacity={0.94} />
          <Label lines={e.label.split('\n')} x={m.x} y={m.y} color="#26303a" size={12} />
        </>
      )}
    </g>
  );
}

// The whole diagram (no interaction). Used by the editor and by read-only figures.
export function DiagramContent({ diagram }) {
  const byId = new Map(diagram.nodes.map((n) => [n.id, n]));
  const shown = new Set(diagram.layers.filter((l) => l.visible).map((l) => l.id));
  return drawOrder(diagram).map(({ layer, frames, edges, blocks }) => (
    <g key={layer.id} data-layer={layer.id}>
      {frames.map((n) => (
        <g key={n.id}>
          <NodeShape n={n} />
        </g>
      ))}
      {edges.map((e) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b || !shown.has(a.layer) || !shown.has(b.layer)) return null;
        return <EdgeShape key={e.id} e={e} a={a} b={b} />;
      })}
      {blocks.map((n) => (
        <g key={n.id}>
          <NodeShape n={n} />
        </g>
      ))}
    </g>
  ));
}
