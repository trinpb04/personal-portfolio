import { useEffect, useId, useRef, useState } from 'react';
import {
  Undo2, Redo2, Trash2, Copy, AlignStartVertical, AlignCenterVertical, AlignStartHorizontal, AlignCenterHorizontal, Magnet, Hand, ZoomIn, ZoomOut, Scan,
  FileDown, FileUp, Maximize2, Minimize2, ChevronDown, PanelLeft, Columns3, Rows3 as RowsIcon,
} from 'lucide-react';
import { NodeShape, EdgeShape } from './Canvas';
import { Palette, Inspector, LayersPanel } from './panels';
import {
  KINDS, makeNode, makeEdge, sanitize, snap, center, inside, membersOf, bounds, fitSize, drawOrder, isFrame, area, emptyDiagram, newId, routeEdge, midPoint,
} from '../../lib/diagram/model';
import { toDrawio, fromDrawio } from '../../lib/diagram/drawio';
import { mermaidToDiagram, diagramToMermaid } from '../../lib/diagram/mermaid';
import { svgString, pngBlob, downloadBlob } from '../../lib/diagram/image';

// Diagram editor: palette on the left, SVG canvas, properties and layers on the right.
// Props: initial (diagram, read once; remount with a new key to load another), onChange(diagram),
// height (px), wheelPan (plain wheel pans the canvas; otherwise it scrolls the page), name (file names),
// extra (buttons appended to the toolbar).

const MIN_K = 0.2;
const MAX_K = 3;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const editableIn = (d, n) => {
  const l = d.layers.find((x) => x.id === n.layer);
  return !!l && l.visible && !l.locked;
};

function Menu({ label, Icon, items }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={box}>
      <button type="button" className="dg-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon size={15} /> {label} <ChevronDown size={13} />
      </button>
      {open && (
        <div className="dg-menu" role="menu">
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                it.run();
              }}
            >
              <span className="font-semibold text-text-primary">{it.label}</span>
              {it.hint && <span className="block text-xs text-text-secondary">{it.hint}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ToolBtn({ label, onClick, disabled, active, children }) {
  return (
    <button type="button" className={`dg-tool ${active ? 'is-on' : ''}`} onClick={onClick} disabled={disabled} aria-label={label} title={label} aria-pressed={active === undefined ? undefined : active}>
      {children}
    </button>
  );
}

export default function DiagramEditor({ initial, onChange, height = 560, wheelPan = false, name = 'so-do', extra = null }) {
  const [doc, setDoc] = useState(() => sanitize(initial || emptyDiagram()));
  const docRef = useRef(doc);
  const past = useRef([]);
  const future = useRef([]);
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const [sel, setSelState] = useState(() => new Set());
  const selRef = useRef(sel);
  const [view, setViewState] = useState({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  const [active, setActive] = useState(() => doc.layers[doc.layers.length - 1].id);
  const [snapOn, setSnapOn] = useState(true);
  const [hand, setHand] = useState(false);
  const [temp, setTemp] = useState(null);
  const [hover, setHover] = useState(null);
  const [editing, setEditing] = useState(null);
  const [full, setFull] = useState(false);
  const [panning, setPanning] = useState(false);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState('props');
  const [showPalette, setShowPalette] = useState(true);
  const [showPanel, setShowPanel] = useState(true);
  const svgRef = useRef(null);
  const areaRef = useRef(null);
  const fileRef = useRef(null);
  const gesture = useRef(null);
  const lastHit = useRef(null); // what the last press landed on (dblclick targets the captured area)
  const space = useRef(false);
  const clip = useRef(null);
  const pasteCount = useRef(0);
  const fitted = useRef(false);
  const onChangeRef = useRef(onChange);
  const wheelRef = useRef(wheelPan);
  const gridId = `dg-grid-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    onChangeRef.current = onChange;
    wheelRef.current = wheelPan || full;
  });
  useEffect(() => {
    onChangeRef.current?.(doc);
  }, [doc]);

  // ---------------------------------------------------------------- state helpers
  const setView = (v) => {
    viewRef.current = v;
    setViewState(v);
  };
  const setSel = (s) => {
    selRef.current = s;
    setSelState(s);
  };
  const apply = (next, record = true) => {
    if (record) {
      past.current = [...past.current.slice(-100), docRef.current];
      future.current = [];
    }
    docRef.current = next;
    setDoc(next);
    setHist({ undo: past.current.length, redo: future.current.length });
  };
  const snapshot = () => {
    past.current = [...past.current.slice(-100), docRef.current];
    future.current = [];
    setHist({ undo: past.current.length, redo: 0 });
  };
  const undo = () => {
    if (!past.current.length) return;
    future.current = [...future.current, docRef.current];
    const prev = past.current[past.current.length - 1];
    past.current = past.current.slice(0, -1);
    apply(prev, false);
    pruneSel(prev);
  };
  const redo = () => {
    if (!future.current.length) return;
    past.current = [...past.current, docRef.current];
    const next = future.current[future.current.length - 1];
    future.current = future.current.slice(0, -1);
    apply(next, false);
    pruneSel(next);
  };
  const pruneSel = (d) => {
    const ids = new Set([...d.nodes.map((n) => n.id), ...d.edges.map((e) => e.id)]);
    setSel(new Set([...selRef.current].filter((id) => ids.has(id))));
  };

  const layerOf = (id) => docRef.current.layers.find((l) => l.id === id);
  const editable = (n) => editableIn(docRef.current, n);

  // ---------------------------------------------------------------- view
  const areaRect = () => areaRef.current?.getBoundingClientRect() || { left: 0, top: 0, width: 800, height: 500 };
  const toWorld = (clientX, clientY) => {
    const r = areaRect();
    const v = viewRef.current;
    return { x: (clientX - r.left - v.x) / v.k, y: (clientY - r.top - v.y) / v.k };
  };
  const fit = (d = docRef.current) => {
    const r = areaRect();
    const shown = new Set(d.layers.filter((l) => l.visible).map((l) => l.id));
    const nodes = d.nodes.filter((n) => shown.has(n.layer));
    if (!nodes.length) {
      setView({ x: 40, y: 40, k: 1 });
      return;
    }
    const b = bounds(nodes);
    const pad = 36;
    const k = clamp(Math.min((r.width - pad * 2) / Math.max(b.w, 1), (r.height - pad * 2) / Math.max(b.h, 1), 1.25), MIN_K, MAX_K);
    setView({ k, x: (r.width - b.w * k) / 2 - b.x * k, y: (r.height - b.h * k) / 2 - b.y * k });
  };
  const zoomAt = (factor, sx, sy) => {
    const v = viewRef.current;
    const k = clamp(v.k * factor, MIN_K, MAX_K);
    setView({ k, x: sx - ((sx - v.x) * k) / v.k, y: sy - ((sy - v.y) * k) / v.k });
  };
  const zoomCenter = (factor) => {
    const r = areaRect();
    zoomAt(factor, r.width / 2, r.height / 2);
  };
  const fitRef = useRef(fit);
  const zoomRef = useRef(zoomAt);
  useEffect(() => {
    fitRef.current = fit;
    zoomRef.current = zoomAt;
  });

  // first fit once the canvas has a size; refit when entering or leaving full screen
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      if (width > 0 && !fitted.current) {
        fitted.current = true;
        fitRef.current();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(() => fitRef.current());
    return () => cancelAnimationFrame(id);
  }, [full]);

  // wheel: Ctrl/Cmd zooms; plain wheel pans only when wheelPan (or full screen), else the page scrolls
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomRef.current(Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top);
      } else if (wheelRef.current) {
        e.preventDefault();
        const v = viewRef.current;
        const next = { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY };
        viewRef.current = next;
        setViewState(next);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    if (!full) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e) => e.key === 'Escape' && !editing && setFull(false);
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', esc);
    };
  }, [full, editing]);

  // ---------------------------------------------------------------- editing actions
  const say = (text) => setMsg(text);

  const targetLayer = () => {
    const l = layerOf(active);
    if (!l || !l.visible || l.locked) {
      say('Lớp đang chọn bị ẩn hoặc bị khóa: chọn lớp khác ở thẻ Lớp.');
      return null;
    }
    return l.id;
  };

  const addNode = (kind, at = null) => {
    const layer = targetLayer();
    if (!layer) return;
    const d = docRef.current;
    let p = at;
    if (!p) {
      const r = areaRect();
      const v = viewRef.current;
      const off = (d.nodes.length % 5) * 20;
      p = { x: (r.width / 2 - v.x) / v.k + off, y: (r.height / 2 - v.y) / v.k + off };
    }
    const n = makeNode(d, kind, p.x, p.y, undefined, layer);
    apply({ ...d, nodes: [...d.nodes, n] });
    setSel(new Set([n.id]));
    setTab('props');
    say('');
  };

  const updateNode = (id, patch, record = true) => {
    const d = docRef.current;
    apply({ ...d, nodes: d.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }, record);
  };
  const updateEdge = (id, patch, record = true) => {
    const d = docRef.current;
    apply({ ...d, edges: d.edges.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, record);
  };
  // grow a block so its text fits (never shrinks)
  const fitNode = (id) => {
    const n = docRef.current.nodes.find((x) => x.id === id);
    if (!n || isFrame(n) || n.kind === 'text' || n.kind === 'note') return;
    const f = fitSize(n.kind, n.label);
    if (f.w > n.w || f.h > n.h) updateNode(id, { w: Math.max(n.w, f.w), h: Math.max(n.h, f.h) }, false);
  };
  const changeKind = (id, kind) => {
    const n = docRef.current.nodes.find((x) => x.id === id);
    if (!n) return;
    const c = center(n);
    const size = kind === 'group' ? { w: Math.max(n.w, KINDS.group.w), h: Math.max(n.h, KINDS.group.h) } : fitSize(kind, n.label);
    updateNode(id, { kind, w: size.w, h: size.h, x: snap(c.x - size.w / 2), y: snap(c.y - size.h / 2) });
  };
  const connect = (from, to) => {
    const d = docRef.current;
    if (from === to) return;
    if (d.edges.some((e) => e.from === from && e.to === to)) {
      say('Hai khối này đã có mũi tên cùng chiều.');
      return;
    }
    const a = d.nodes.find((n) => n.id === from);
    const layer = layerOf(active)?.visible && !layerOf(active)?.locked ? active : a.layer;
    const e = makeEdge(d, from, to, layer);
    apply({ ...d, edges: [...d.edges, e] });
    setSel(new Set([e.id]));
    setTab('props');
    say('');
  };
  const reverseEdge = (id) => {
    const e = docRef.current.edges.find((x) => x.id === id);
    if (e) updateEdge(id, { from: e.to, to: e.from, fromCard: e.toCard, toCard: e.fromCard });
  };
  const deleteSel = () => {
    const d = docRef.current;
    const s = selRef.current;
    const gone = new Set(d.nodes.filter((n) => s.has(n.id) && editable(n)).map((n) => n.id));
    const edges = d.edges.filter((e) => !(s.has(e.id) && layerOf(e.layer)?.locked !== true) && !gone.has(e.from) && !gone.has(e.to));
    if (!gone.size && edges.length === d.edges.length) return;
    apply({ ...d, nodes: d.nodes.filter((n) => !gone.has(n.id)), edges });
    setSel(new Set());
  };
  const copySel = () => {
    const d = docRef.current;
    const s = selRef.current;
    const nodes = d.nodes.filter((n) => s.has(n.id));
    if (!nodes.length) return false;
    const ids = new Set(nodes.map((n) => n.id));
    clip.current = { nodes, edges: d.edges.filter((e) => ids.has(e.from) && ids.has(e.to)) };
    pasteCount.current = 0;
    return true;
  };
  const paste = () => {
    if (!clip.current) return;
    const layer = targetLayer();
    if (!layer) return;
    pasteCount.current += 1;
    const off = 20 * pasteCount.current;
    const d = docRef.current;
    const taken = new Set([...d.nodes.map((n) => n.id), ...d.edges.map((e) => e.id)]);
    const map = new Map();
    const nodes = clip.current.nodes.map((n) => {
      const id = newId('n', taken);
      taken.add(id);
      map.set(n.id, id);
      return { ...n, id, x: n.x + off, y: n.y + off, layer };
    });
    const edges = clip.current.edges.map((e) => {
      const id = newId('e', taken);
      taken.add(id);
      return { ...e, id, from: map.get(e.from), to: map.get(e.to), layer };
    });
    apply({ ...d, nodes: [...d.nodes, ...nodes], edges: [...d.edges, ...edges] });
    setSel(new Set(nodes.map((n) => n.id)));
  };
  const duplicate = () => {
    if (copySel()) paste();
  };
  const nudge = (dx, dy) => {
    const d = docRef.current;
    const s = selRef.current;
    const ids = new Set();
    for (const n of d.nodes) {
      if (!s.has(n.id) || !editable(n)) continue;
      ids.add(n.id);
      if (isFrame(n)) membersOf(d, n.id).forEach((m) => ids.add(m));
    }
    if (!ids.size) return;
    apply({ ...d, nodes: d.nodes.map((n) => (ids.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n)) });
  };
  const align = (mode) => {
    const d = docRef.current;
    const list = d.nodes.filter((n) => selRef.current.has(n.id) && editable(n));
    if (list.length < 2) return;
    const b = bounds(list);
    const sorted = [...list].sort((a, c) => (mode === 'distH' ? center(a).x - center(c).x : center(a).y - center(c).y));
    const pos = new Map();
    if (mode === 'distH' || mode === 'distV') {
      if (list.length < 3) return;
      const first = center(sorted[0]);
      const last = center(sorted[sorted.length - 1]);
      sorted.forEach((n, i) => {
        const t = i / (sorted.length - 1);
        if (mode === 'distH') pos.set(n.id, { x: snap(first.x + (last.x - first.x) * t - n.w / 2) });
        else pos.set(n.id, { y: snap(first.y + (last.y - first.y) * t - n.h / 2) });
      });
    } else {
      for (const n of list) {
        if (mode === 'left') pos.set(n.id, { x: b.x });
        if (mode === 'centerH') pos.set(n.id, { x: snap(b.x + b.w / 2 - n.w / 2) });
        if (mode === 'top') pos.set(n.id, { y: b.y });
        if (mode === 'middle') pos.set(n.id, { y: snap(b.y + b.h / 2 - n.h / 2) });
      }
    }
    apply({ ...d, nodes: d.nodes.map((n) => (pos.has(n.id) ? { ...n, ...pos.get(n.id) } : n)) });
  };
  const selectAll = () => {
    const d = docRef.current;
    setSel(new Set(d.nodes.filter(editable).map((n) => n.id)));
  };

  // layers
  const moveToLayer = (layer) => {
    const d = docRef.current;
    const s = selRef.current;
    if (!s.size) {
      say('Chưa chọn khối nào để chuyển lớp.');
      return;
    }
    apply({ ...d, nodes: d.nodes.map((n) => (s.has(n.id) ? { ...n, layer } : n)), edges: d.edges.map((e) => (s.has(e.id) ? { ...e, layer } : e)) });
  };
  const layerAct = {
    addLayer: () => {
      const d = docRef.current;
      const id = newId('l', new Set(d.layers.map((l) => l.id)));
      apply({ ...d, layers: [...d.layers, { id, name: `Lớp ${d.layers.length + 1}`, visible: true, locked: false }] });
      setActive(id);
    },
    renameLayer: (id, nameText) => {
      const d = docRef.current;
      apply({ ...d, layers: d.layers.map((l) => (l.id === id ? { ...l, name: nameText } : l)) });
    },
    toggleLayer: (id, key) => {
      const d = docRef.current;
      apply({ ...d, layers: d.layers.map((l) => (l.id === id ? { ...l, [key]: !l[key] } : l)) });
      setSel(new Set());
    },
    moveLayer: (id, dir) => {
      const d = docRef.current;
      const i = d.layers.findIndex((l) => l.id === id);
      const j = i + dir;
      if (j < 0 || j >= d.layers.length) return;
      const layers = [...d.layers];
      [layers[i], layers[j]] = [layers[j], layers[i]];
      apply({ ...d, layers });
    },
    deleteLayer: (id) => {
      const d = docRef.current;
      if (d.layers.length === 1) return;
      const i = d.layers.findIndex((l) => l.id === id);
      const to = d.layers[i === 0 ? 1 : i - 1].id;
      apply({
        ...d,
        layers: d.layers.filter((l) => l.id !== id),
        nodes: d.nodes.map((n) => (n.layer === id ? { ...n, layer: to } : n)),
        edges: d.edges.map((e) => (e.layer === id ? { ...e, layer: to } : e)),
      });
      if (active === id) setActive(to);
    },
    moveToLayer,
  };

  const act = { updateNode, updateEdge, snapshot, fitNode, changeKind, connect, reverseEdge, moveToLayer, ...layerAct };

  // ---------------------------------------------------------------- import / export
  const exportPng = () =>
    pngBlob(svgRef.current, docRef.current)
      .then((b) => downloadBlob(`${name}.png`, b))
      .catch((err) => say(err.message));
  const exportSvg = () => downloadBlob(`${name}.svg`, new Blob([svgString(svgRef.current, docRef.current).text], { type: 'image/svg+xml' }));
  const exportDrawio = () => downloadBlob(`${name}.drawio`, new Blob([toDrawio(docRef.current, name)], { type: 'application/xml' }));
  const exportMermaid = async () => {
    const text = diagramToMermaid(docRef.current);
    try {
      await navigator.clipboard.writeText(text);
      say('Đã chép code Mermaid vào bộ nhớ tạm. Dán vào tệp .md trên GitHub hay mermaid.live là thấy sơ đồ.');
    } catch {
      downloadBlob(`${name}.mmd`, new Blob([text], { type: 'text/plain' }));
      say('Trình duyệt không cho chép, đã tải tệp .mmd.');
    }
  };
  const exportJson = () => downloadBlob(`${name}.json`, new Blob([JSON.stringify(docRef.current, null, 2)], { type: 'application/json' }));

  const load = (d, label) => {
    apply(sanitize(d));
    setSel(new Set());
    setActive(d.layers[d.layers.length - 1].id);
    requestAnimationFrame(() => fitRef.current(d));
    say(`Đã mở ${label}. Ctrl+Z để quay lại sơ đồ cũ.`);
  };
  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const ext = file.name.split('.').pop().toLowerCase();
      let d;
      if (ext === 'json') d = sanitize(JSON.parse(text));
      else if (ext === 'drawio' || ext === 'xml' || /<mxfile|<mxGraphModel/.test(text)) d = await fromDrawio(text);
      else d = mermaidToDiagram(text).diagram;
      load(sanitize(d), file.name);
    } catch (err) {
      say(`Không mở được ${file.name}: ${err.message}`);
    }
  };

  // ---------------------------------------------------------------- pointer
  const hitOf = (target) => {
    const el = target.closest?.('[data-hit]');
    if (!el) return null;
    const [type, id, extra2] = el.getAttribute('data-hit').split('|');
    return { type, id, extra: extra2 };
  };

  // topmost editable block under a world point (frames only when nothing else is there)
  const nodeAt = (p, exclude) => {
    const d = docRef.current;
    const layers = drawOrder(d).reverse();
    for (const { layer, blocks } of layers) {
      if (layer.locked) continue;
      for (let i = blocks.length - 1; i >= 0; i -= 1) if (blocks[i].id !== exclude && inside(p, blocks[i], 4)) return blocks[i];
    }
    for (const { layer, frames } of layers) {
      if (layer.locked) continue;
      const hit = [...frames].sort((a, b) => area(a) - area(b)).find((f) => f.id !== exclude && inside(p, f, 4));
      if (hit) return hit;
    }
    return null;
  };

  const onPointerDown = (e) => {
    if (editing) commitEdit();
    areaRef.current?.focus({ preventScroll: true });
    const p = toWorld(e.clientX, e.clientY);
    const hit = hitOf(e.target);
    lastHit.current = hit;
    const d = docRef.current;
    const capture = () => e.currentTarget.setPointerCapture?.(e.pointerId);
    if (e.button === 1 || e.button === 2 || hand || space.current) {
      e.preventDefault();
      gesture.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v: viewRef.current };
      setPanning(true);
      capture();
      return;
    }
    if (e.button !== 0) return;
    if (hit?.type === 'handle') {
      gesture.current = { type: 'connect', from: hit.id };
      setTemp({ type: 'connect', from: hit.id, x: p.x, y: p.y, target: null });
      capture();
      return;
    }
    if (hit?.type === 'resize') {
      const n = d.nodes.find((x) => x.id === hit.id);
      gesture.current = { type: 'resize', id: n.id, start: p, w: n.w, h: n.h, done: false };
      capture();
      return;
    }
    if (hit?.type === 'node') {
      const n = d.nodes.find((x) => x.id === hit.id);
      if (n && editable(n)) {
        let s = selRef.current;
        if (e.shiftKey) {
          s = new Set(s);
          if (s.has(n.id)) s.delete(n.id);
          else s.add(n.id);
          setSel(s);
        } else if (!s.has(n.id)) {
          s = new Set([n.id]);
          setSel(s);
        }
        const ids = new Set();
        for (const x of d.nodes) {
          if (!s.has(x.id) || !editable(x)) continue;
          ids.add(x.id);
          if (isFrame(x)) membersOf(d, x.id).forEach((m) => ids.add(m));
        }
        const orig = new Map(d.nodes.filter((x) => ids.has(x.id)).map((x) => [x.id, { x: x.x, y: x.y }]));
        gesture.current = { type: 'move', start: p, ids, orig, lead: n.id, done: false };
        setTab('props');
        capture();
        return;
      }
    }
    if (hit?.type === 'edge') {
      const ed = d.edges.find((x) => x.id === hit.id);
      if (ed && !layerOf(ed.layer)?.locked) {
        const s = e.shiftKey ? new Set(selRef.current) : new Set();
        if (s.has(ed.id)) s.delete(ed.id);
        else s.add(ed.id);
        setSel(s);
        setTab('props');
        return;
      }
    }
    // empty space: rubber-band selection
    const keep = e.shiftKey ? new Set(selRef.current) : new Set();
    if (!e.shiftKey) setSel(keep);
    gesture.current = { type: 'marquee', start: p, keep };
    setTemp({ type: 'marquee', x: p.x, y: p.y, w: 0, h: 0 });
    capture();
  };

  const onPointerMove = (e) => {
    const g = gesture.current;
    if (!g) {
      const hit = hitOf(e.target);
      const id = hit && (hit.type === 'node' || hit.type === 'handle' || hit.type === 'resize') ? hit.id : null;
      if (id !== hover) setHover(id);
      return;
    }
    if (g.type === 'pan') {
      setView({ ...g.v, x: g.v.x + e.clientX - g.sx, y: g.v.y + e.clientY - g.sy });
      return;
    }
    const p = toWorld(e.clientX, e.clientY);
    const d = docRef.current;
    if (g.type === 'move') {
      let dx = p.x - g.start.x;
      let dy = p.y - g.start.y;
      const lead = g.orig.get(g.lead);
      if (snapOn && lead) {
        dx = snap(lead.x + dx) - lead.x;
        dy = snap(lead.y + dy) - lead.y;
      }
      if (!g.done && (Math.abs(dx) >= 1 || Math.abs(dy) >= 1)) {
        g.done = true;
        snapshot();
      }
      if (!g.done) return;
      apply({ ...d, nodes: d.nodes.map((n) => (g.ids.has(n.id) ? { ...n, x: g.orig.get(n.id).x + dx, y: g.orig.get(n.id).y + dy } : n)) }, false);
    } else if (g.type === 'resize') {
      const raw = { w: g.w + p.x - g.start.x, h: g.h + p.y - g.start.y };
      const w = Math.max(30, snapOn ? snap(raw.w) : Math.round(raw.w));
      const h = Math.max(24, snapOn ? snap(raw.h) : Math.round(raw.h));
      if (!g.done) {
        g.done = true;
        snapshot();
      }
      apply({ ...d, nodes: d.nodes.map((n) => (n.id === g.id ? { ...n, w, h } : n)) }, false);
    } else if (g.type === 'connect') {
      const t = nodeAt(p, g.from);
      setTemp({ type: 'connect', from: g.from, x: p.x, y: p.y, target: t?.id || null });
    } else if (g.type === 'marquee') {
      setTemp({ type: 'marquee', x: Math.min(g.start.x, p.x), y: Math.min(g.start.y, p.y), w: Math.abs(p.x - g.start.x), h: Math.abs(p.y - g.start.y) });
    }
  };

  const onPointerUp = (e) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.type === 'pan') setPanning(false);
    const p = toWorld(e.clientX, e.clientY);
    if (g.type === 'connect') {
      const t = nodeAt(p, g.from);
      if (t) connect(g.from, t.id);
      setTemp(null);
    } else if (g.type === 'marquee') {
      const r = { x: Math.min(g.start.x, p.x), y: Math.min(g.start.y, p.y), w: Math.abs(p.x - g.start.x), h: Math.abs(p.y - g.start.y) };
      if (r.w > 4 || r.h > 4) {
        const s = new Set(g.keep);
        for (const n of docRef.current.nodes) {
          if (editable(n) && n.x >= r.x && n.y >= r.y && n.x + n.w <= r.x + r.w && n.y + n.h <= r.y + r.h) s.add(n.id);
        }
        setSel(s);
      }
      setTemp(null);
    }
  };

  // ---------------------------------------------------------------- text editing
  const startEdit = (type, id) => {
    const d = docRef.current;
    const item = type === 'node' ? d.nodes.find((n) => n.id === id) : d.edges.find((x) => x.id === id);
    if (!item) return;
    if (type === 'node' && !editable(item)) return;
    setEditing({ type, id, value: item.label });
  };
  const commitEdit = () => {
    if (!editing) return;
    const d = docRef.current;
    if (editing.type === 'node') {
      const n = d.nodes.find((x) => x.id === editing.id);
      if (n && n.label !== editing.value) {
        let patch = { label: editing.value };
        if (!isFrame(n) && n.kind !== 'text' && n.kind !== 'note') {
          const f = fitSize(n.kind, editing.value);
          patch = { ...patch, w: Math.max(n.w, f.w), h: Math.max(n.h, f.h) };
        }
        updateNode(n.id, patch);
      }
    } else {
      const ed = d.edges.find((x) => x.id === editing.id);
      if (ed && ed.label !== editing.value) updateEdge(ed.id, { label: editing.value.trim() });
    }
    setEditing(null);
    areaRef.current?.focus({ preventScroll: true });
  };
  const onDoubleClick = (e) => {
    // with pointer capture the browser sends dblclick to the area, so use the press target
    const hit = hitOf(e.target) || lastHit.current;
    if (hit?.type === 'node' || hit?.type === 'edge') startEdit(hit.type, hit.id);
  };

  // ---------------------------------------------------------------- keyboard
  const onKeyDown = (e) => {
    if (editing || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (e.key === ' ') {
      space.current = true;
      e.preventDefault();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSel();
    } else if (mod && k === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
    } else if (mod && k === 'c') {
      copySel();
    } else if (mod && k === 'v') {
      e.preventDefault();
      paste();
    } else if (mod && k === 'd') {
      e.preventDefault();
      duplicate();
    } else if (mod && k === 'a') {
      e.preventDefault();
      selectAll();
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      const step = e.shiftKey ? 50 : 10;
      nudge(e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0);
    } else if (e.key === 'Escape') {
      setSel(new Set());
    } else if ((e.key === 'Enter' || e.key === 'F2') && selRef.current.size === 1) {
      e.preventDefault();
      const id = [...selRef.current][0];
      startEdit(docRef.current.nodes.some((n) => n.id === id) ? 'node' : 'edge', id);
    } else if (!mod && (e.key === '+' || e.key === '=')) {
      zoomCenter(1.2);
    } else if (!mod && e.key === '-') {
      zoomCenter(1 / 1.2);
    }
  };
  const onKeyUp = (e) => {
    if (e.key === ' ') space.current = false;
  };

  // ---------------------------------------------------------------- drop from palette
  const onDragOver = (e) => {
    if (e.dataTransfer.types.includes('application/x-dg-kind')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };
  const onDrop = (e) => {
    const kind = e.dataTransfer.getData('application/x-dg-kind');
    if (!KINDS[kind]) return;
    e.preventDefault();
    addNode(kind, toWorld(e.clientX, e.clientY));
    areaRef.current?.focus({ preventScroll: true });
  };

  // ---------------------------------------------------------------- render
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const order = drawOrder(doc);
  const shown = new Set(doc.layers.filter((l) => l.visible).map((l) => l.id));
  const transform = `translate(${view.x} ${view.y}) scale(${view.k})`;
  const selNodes = doc.nodes.filter((n) => sel.has(n.id) && shown.has(n.layer));
  const single = selNodes.length === 1 && sel.size === 1 ? selNodes[0] : null;
  const hovered = hover ? byId.get(hover) : null;
  const handleFor = [hovered, single].filter((n, i, arr) => n && editableIn(doc, n) && arr.indexOf(n) === i);
  const multi = doc.nodes.filter((n) => sel.has(n.id)).length >= 2;
  const cursor = panning ? 'grabbing' : hand ? 'grab' : temp?.type === 'connect' ? 'crosshair' : 'default';
  const edgeText = (e) => e.label || '';

  let editBox = null;
  if (editing) {
    if (editing.type === 'node') {
      const n = byId.get(editing.id);
      if (n) {
        const fr = isFrame(n);
        editBox = { left: n.x * view.k + view.x, top: n.y * view.k + view.y, width: Math.max(120, (fr ? 220 : n.w) * view.k), height: Math.max(44, (fr ? 40 : n.h) * view.k) };
      }
    } else {
      const ed = doc.edges.find((x) => x.id === editing.id);
      const a = ed && byId.get(ed.from);
      const b = ed && byId.get(ed.to);
      if (a && b) {
        const m = midPoint(routeEdge(ed, a, b));
        editBox = { left: m.x * view.k + view.x - 80, top: m.y * view.k + view.y - 20, width: 160, height: 40 };
      }
    }
  }

  const stats = `${doc.nodes.filter((n) => !isFrame(n)).length} khối, ${doc.nodes.filter(isFrame).length} khung, ${doc.edges.length} mũi tên`;

  return (
    <div className={`dg-editor ${full ? 'is-full' : ''}`} style={full ? undefined : { height }}>
      <div className="dg-toolbar" role="toolbar" aria-label="Công cụ bảng vẽ">
        <ToolBtn label="Hiện hoặc ẩn bảng hình khối" onClick={() => setShowPalette((v) => !v)} active={showPalette}><PanelLeft size={16} /></ToolBtn>
        <span className="dg-sep" />
        <ToolBtn label="Hoàn tác (Ctrl+Z)" onClick={undo} disabled={!hist.undo}><Undo2 size={16} /></ToolBtn>
        <ToolBtn label="Làm lại (Ctrl+Y)" onClick={redo} disabled={!hist.redo}><Redo2 size={16} /></ToolBtn>
        <span className="dg-sep" />
        <ToolBtn label="Nhân bản (Ctrl+D)" onClick={duplicate} disabled={!selNodes.length}><Copy size={16} /></ToolBtn>
        <ToolBtn label="Xóa (Delete)" onClick={deleteSel} disabled={!sel.size}><Trash2 size={16} /></ToolBtn>
        <span className="dg-sep" />
        <ToolBtn label="Căn trái" onClick={() => align('left')} disabled={!multi}><AlignStartVertical size={16} /></ToolBtn>
        <ToolBtn label="Căn giữa theo chiều dọc" onClick={() => align('centerH')} disabled={!multi}><AlignCenterVertical size={16} /></ToolBtn>
        <ToolBtn label="Căn trên" onClick={() => align('top')} disabled={!multi}><AlignStartHorizontal size={16} /></ToolBtn>
        <ToolBtn label="Căn giữa theo chiều ngang" onClick={() => align('middle')} disabled={!multi}><AlignCenterHorizontal size={16} /></ToolBtn>
        <ToolBtn label="Giãn đều theo chiều ngang (từ 3 khối)" onClick={() => align('distH')} disabled={!multi}><Columns3 size={16} /></ToolBtn>
        <ToolBtn label="Giãn đều theo chiều dọc (từ 3 khối)" onClick={() => align('distV')} disabled={!multi}><RowsIcon size={16} /></ToolBtn>
        <span className="dg-sep" />
        <ToolBtn label="Hút vào lưới" onClick={() => setSnapOn((v) => !v)} active={snapOn}><Magnet size={16} /></ToolBtn>
        <ToolBtn label="Kéo khung nhìn (hoặc giữ phím cách)" onClick={() => setHand((v) => !v)} active={hand}><Hand size={16} /></ToolBtn>
        <ToolBtn label="Thu nhỏ" onClick={() => zoomCenter(1 / 1.2)}><ZoomOut size={16} /></ToolBtn>
        <button type="button" className="dg-zoom" onClick={() => setView({ ...viewRef.current, k: 1 })} title="Về 100%">{Math.round(view.k * 100)}%</button>
        <ToolBtn label="Phóng to" onClick={() => zoomCenter(1.2)}><ZoomIn size={16} /></ToolBtn>
        <ToolBtn label="Vừa khung" onClick={() => fit()}><Scan size={16} /></ToolBtn>
        <span className="flex-1" />
        <Menu
          label="Mở"
          Icon={FileUp}
          items={[{ label: 'Mở tệp...', hint: '.drawio, .xml (draw.io), .mmd (Mermaid) hoặc .json', run: () => fileRef.current?.click() }]}
        />
        <Menu
          label="Xuất"
          Icon={FileDown}
          items={[
            { label: 'Ảnh PNG', hint: 'Nền trắng, nét gấp đôi để chèn slide', run: exportPng },
            { label: 'Ảnh SVG', hint: 'Phóng to không vỡ', run: exportSvg },
            { label: 'Tệp draw.io', hint: 'Mở tiếp ở app.diagrams.net, giữ lớp và màu', run: exportDrawio },
            { label: 'Chép code Mermaid', hint: 'Dán vào README trên GitHub', run: exportMermaid },
            { label: 'Tệp JSON', hint: 'Bản lưu đầy đủ của trang này', run: exportJson },
          ]}
        />
        {extra}
        <ToolBtn label="Hiện hoặc ẩn bảng thuộc tính" onClick={() => setShowPanel((v) => !v)} active={showPanel}><PanelLeft size={16} className="rotate-180" /></ToolBtn>
        <ToolBtn label={full ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình'} onClick={() => setFull((v) => !v)}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</ToolBtn>
        <input ref={fileRef} type="file" accept=".drawio,.xml,.mmd,.md,.txt,.json" className="hidden" onChange={importFile} />
      </div>

      <div className={`dg-body ${showPalette ? '' : 'no-palette'} ${showPanel ? '' : 'no-panel'}`}>
        {showPalette && <Palette onAdd={(k) => addNode(k)} />}

        <div
          ref={areaRef}
          className="dg-area"
          tabIndex={0}
          role="application"
          aria-label={`Bảng vẽ: ${stats}`}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onContextMenu={(e) => e.preventDefault()}
        >
          <svg
            ref={svgRef}
            className="dg-svg"
            style={{ cursor, touchAction: 'none' }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => {
              if (!gesture.current && hover) setHover(null);
            }}
            onDoubleClick={onDoubleClick}
          >
            <defs>
              <pattern id={gridId} width={20 * view.k} height={20 * view.k} patternUnits="userSpaceOnUse" patternTransform={`translate(${view.x} ${view.y})`}>
                <circle cx={1} cy={1} r={1} fill="#c9cfd6" />
              </pattern>
            </defs>
            <rect data-ui="1" width="100%" height="100%" fill={`url(#${gridId})`} />

            <g data-content="1" transform={transform}>
              {order.map(({ layer, frames, edges, blocks }) => (
                <g key={layer.id} opacity={layer.locked ? 0.75 : 1}>
                  {frames.map((n) => (
                    <g key={n.id} data-hit={`node|${n.id}`}>
                      <NodeShape n={n} />
                    </g>
                  ))}
                  {edges.map((e) => {
                    const a = byId.get(e.from);
                    const b = byId.get(e.to);
                    if (!a || !b || !shown.has(a.layer) || !shown.has(b.layer)) return null;
                    const pts = routeEdge(e, a, b);
                    return (
                      <g key={e.id} data-hit={`edge|${e.id}`}>
                        <EdgeShape e={{ ...e, label: editing?.id === e.id ? '' : edgeText(e) }} a={a} b={b} />
                        <path data-ui="1" d={pts.map((q, i) => `${i ? 'L' : 'M'}${q.x} ${q.y}`).join(' ')} fill="none" stroke="transparent" strokeWidth={14 / view.k} />
                      </g>
                    );
                  })}
                  {blocks.map((n) => (
                    <g key={n.id} data-hit={`node|${n.id}`}>
                      <NodeShape n={editing?.id === n.id ? { ...n, label: '' } : n} />
                    </g>
                  ))}
                </g>
              ))}
            </g>

            <g data-ui="1" transform={transform}>
              {doc.edges
                .filter((e) => sel.has(e.id))
                .map((e) => {
                  const a = byId.get(e.from);
                  const b = byId.get(e.to);
                  if (!a || !b) return null;
                  const pts = routeEdge(e, a, b);
                  return <path key={e.id} d={pts.map((q, i) => `${i ? 'L' : 'M'}${q.x} ${q.y}`).join(' ')} fill="none" stroke="#2f8f6b" strokeOpacity={0.45} strokeWidth={7 / view.k} pointerEvents="none" />;
                })}
              {selNodes.map((n) => (
                <rect key={n.id} x={n.x - 4} y={n.y - 4} width={n.w + 8} height={n.h + 8} rx={6} fill="none" stroke="#2f8f6b" strokeWidth={1.5 / view.k} strokeDasharray={`${5 / view.k} ${4 / view.k}`} pointerEvents="none" />
              ))}
              {temp?.type === 'connect' && byId.get(temp.target) && (() => {
                const t = byId.get(temp.target);
                return <rect x={t.x - 5} y={t.y - 5} width={t.w + 10} height={t.h + 10} rx={8} fill="#2f8f6b" fillOpacity={0.08} stroke="#2f8f6b" strokeWidth={2 / view.k} pointerEvents="none" />;
              })()}
              {!temp &&
                handleFor.map((n) =>
                  [
                    [n.x + n.w / 2, n.y],
                    [n.x + n.w, n.y + n.h / 2],
                    [n.x + n.w / 2, n.y + n.h],
                    [n.x, n.y + n.h / 2],
                  ].map(([hx, hy], i) => (
                    <g key={`${n.id}-${i}`} data-hit={`handle|${n.id}|${i}`} className="dg-handle">
                      <circle cx={hx} cy={hy} r={11 / view.k} fill="transparent" />
                      <circle cx={hx} cy={hy} r={5 / view.k} fill="#ffffff" stroke="#2f8f6b" strokeWidth={1.6 / view.k} />
                    </g>
                  )),
                )}
              {!temp && single && editableIn(doc, single) && (
                <rect data-hit={`resize|${single.id}`} x={single.x + single.w - 5 / view.k} y={single.y + single.h - 5 / view.k} width={10 / view.k} height={10 / view.k} fill="#2f8f6b" style={{ cursor: 'nwse-resize' }} />
              )}
              {temp?.type === 'connect' && byId.get(temp.from) && (() => {
                const a = byId.get(temp.from);
                const c = center(a);
                return <line x1={c.x} y1={c.y} x2={temp.x} y2={temp.y} stroke="#2f8f6b" strokeWidth={1.8 / view.k} strokeDasharray={`${6 / view.k} ${4 / view.k}`} pointerEvents="none" />;
              })()}
              {temp?.type === 'marquee' && <rect x={temp.x} y={temp.y} width={temp.w} height={temp.h} fill="#2f8f6b" fillOpacity={0.07} stroke="#2f8f6b" strokeWidth={1 / view.k} pointerEvents="none" />}
            </g>
          </svg>

          {editBox && (
            <textarea
              className="dg-inline-edit"
              style={editBox}
              value={editing.value}
              autoFocus
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setEditing({ ...editing, value: e.target.value })}
              onBlur={commitEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  commitEdit();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditing(null);
                  areaRef.current?.focus({ preventScroll: true });
                }
              }}
              aria-label="Sửa chữ (Enter để xong, Shift+Enter xuống dòng)"
            />
          )}
          {!doc.nodes.length && (
            <p className="dg-empty">Bảng vẽ trống. Bấm hoặc kéo một hình ở cột trái vào đây.</p>
          )}
        </div>

        {showPanel && (
          <aside className="dg-panel" aria-label="Thuộc tính và lớp">
            <div className="dg-panel-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'props'} className={tab === 'props' ? 'is-on' : ''} onClick={() => setTab('props')}>Thuộc tính</button>
              <button type="button" role="tab" aria-selected={tab === 'layers'} className={tab === 'layers' ? 'is-on' : ''} onClick={() => setTab('layers')}>Lớp ({doc.layers.length})</button>
            </div>
            <div className="dg-panel-body">
              {tab === 'props' ? <Inspector doc={doc} sel={sel} act={act} /> : <LayersPanel doc={doc} active={active} setActive={setActive} act={layerAct} />}
            </div>
          </aside>
        )}
      </div>

      <div className="dg-status">
        <span>{stats}</span>
        {msg && <span className="dg-status-msg" role="status">{msg}</span>}
      </div>
    </div>
  );
}
