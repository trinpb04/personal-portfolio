import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, EyeOff, KeyRound, ArrowDownUp, MoreHorizontal, Plus, Shield, Pencil, Trash2, LayoutGrid, UserRound, X, AlertTriangle } from 'lucide-react';
import { PopupMenu, Dialog, Field } from '../pq/Menu';
import { ErrorBox } from '../pq/DataGrid';
import { DaxMatrix } from '../dax/DaxResult';
import { RelationshipDialog, RolesDialog } from './modelDialogs';
import { parseRef, refOf, normRef, viewModel, runVisual, checkSortBy, checkDateTable, STAFF_EMAILS, DEFAULT_USER } from '../../lib/pbi/model';

// Model view of the Power BI simulator: table cards you can move, relationships drawn between
// them (drag a column onto another to relate), column properties, security roles and a test
// visual evaluated by the DAX simulator. The whole model lives in `state` (see lib/pbi/model.js).

const CARD_W = 200;
const HEAD_H = 34;
const ROW_H = 22;
const MAX_ROWS = 9;
const PAD = 24;
const MIN_SCALE = 0.72;

// Star layout of the whole model, and a tighter one for lessons that show only the core tables.
const DEFAULT_LAYOUT = {
  Date: { x: 40, y: 110 },
  Target: { x: 40, y: 420 },
  Sales: { x: 400, y: 150 },
  Stock: { x: 400, y: 450 },
  Product: { x: 740, y: 24 },
  Customer: { x: 740, y: 330 },
  Staff: { x: 950, y: 420 },
};
const COMPACT_LAYOUT = {
  Date: { x: 16, y: 80 },
  Sales: { x: 256, y: 40 },
  Product: { x: 500, y: 16 },
  Customer: { x: 500, y: 270 },
  Staff: { x: 256, y: 330 },
};
const OTHER_USER = 'khach@vidu.vn';

const cardH = (t) => HEAD_H + Math.min(t.columns.length, MAX_ROWS) * ROW_H + 8;
const measureName = (m) => (/=/.test(m) && !/^\s*\[/.test(m) ? m.split('=')[0].trim() : m.replace(/^\[|\]$/g, ''));
const visualLabel = (v) => `${measureName(v.measure)} theo ${v.rows.map((r) => parseRef(r)?.column || r).join(' > ')}`;

// point where the segment from the card centre towards (tx, ty) leaves the card
function clip(cx, cy, tx, ty, w, h) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const s = Math.min(dx ? w / 2 / Math.abs(dx) : Infinity, dy ? h / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * s, cy + dy * s];
}

function TypeBadge({ type }) {
  const label = { int: '123', decimal: '1.2', text: 'ABC', date: '📅', bool: '✓✗' }[type] || type;
  return <span className="pm-type">{type === 'date' ? <CalendarDays size={11} /> : label}</span>;
}

// tables: names of the table cards to show (default: all, without Staff unless roles are on).
export default function ModelLab({ base, state, onChange, visuals = [], height = 640, allowRoles = true, readOnly = false, tables: only }) {
  const canvasRef = useRef(null);
  const labRef = useRef(null);
  const [labW, setLabW] = useState(1200);
  useEffect(() => {
    const el = labRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setLabW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const drag = useRef(null);
  const [dragPos, setDragPos] = useState(null); // { name, x, y } while a card moves
  const [link, setLink] = useState(null); // { from, x1, y1, x2, y2 } while dragging a column
  const [selected, setSelected] = useState(-1);
  const [menu, setMenu] = useState(null);
  const [relDialog, setRelDialog] = useState(null);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [sortDialog, setSortDialog] = useState(null); // { ref, value }
  const [viewRole, setViewRole] = useState('');
  const [viewUser, setViewUser] = useState(DEFAULT_USER);
  const [toast, setToast] = useState(null);
  const [visualIdx, setVisualIdx] = useState(visuals.length ? 0 : -1);
  const [custom, setCustom] = useState({ rows: ['Product[Category]'], rows2: '', measure: '[Total Sales]', formula: '' });

  const shown = only || base.tables.map((t) => t.name).filter((n) => n !== 'Staff' || allowRoles);
  const tables = base.tables.filter((t) => shown.includes(t.name));
  const layoutBase = tables.every((t) => COMPACT_LAYOUT[t.name]) ? COMPACT_LAYOUT : DEFAULT_LAYOUT;
  const CANVAS_W = Math.max(...tables.map((t) => (layoutBase[t.name]?.x ?? 40) + CARD_W)) + PAD;
  const CANVAS_H = Math.max(...tables.map((t) => (layoutBase[t.name]?.y ?? 40) + cardH(t))) + PAD;
  // narrow containers: the side panel goes under the diagram and the diagram shrinks to fit
  const stacked = labW < 1000;
  const viewW = (stacked ? labW : labW - 320) - 2;
  const scale = Math.max(MIN_SCALE, Math.min(1, viewW / CANVAS_W));
  const hidden = useMemo(() => new Set((state.hidden || []).map((h) => normRef(h).toLowerCase())), [state.hidden]);
  const sortBy = state.sortBy || {};
  const sortOf = (ref) => Object.entries(sortBy).find(([k]) => normRef(k).toLowerCase() === ref.toLowerCase())?.[1];
  const roles = state.roles || [];
  const activeRole = roles.some((r) => r.name === viewRole) ? viewRole : '';

  const pos = (name) => {
    if (dragPos && dragPos.name === name) return dragPos;
    return state.layout?.[name] || layoutBase[name] || { x: 40, y: 40 };
  };
  const tableOf = (name) => tables.find((t) => t.name.toLowerCase() === String(name).toLowerCase());

  const update = (patch) => onChange({ ...state, ...patch });
  const flash = (text, bad = true) => {
    setToast({ text, bad });
    setTimeout(() => setToast((t) => (t && t.text === text ? null : t)), 4500);
  };

  // ---------------------------------------------------------------- visual
  const visual = visualIdx >= 0 && visuals[visualIdx]
    ? visuals[visualIdx]
    : {
        rows: [custom.rows[0], custom.rows2].filter(Boolean),
        measure: custom.measure === '__custom' ? custom.formula || 'Measure = BLANK()' : custom.measure,
      };
  const visualKey = JSON.stringify(visual);
  // the parts of the state that change the data (moving a card must not recompute the visual)
  const { rels, sortBy: sortState, hidden: hiddenState, dateTable, roles: roleState } = state;
  const modelState = useMemo(() => ({ rels, sortBy: sortState, hidden: hiddenState, dateTable, roles: roleState }), [rels, sortState, hiddenState, dateTable, roleState]);
  const result = useMemo(() => {
    try {
      const model = viewModel(base, modelState, activeRole || null, viewUser);
      return { out: runVisual(model, JSON.parse(visualKey)) };
    } catch (e) {
      return { error: e.message };
    }
  }, [base, modelState, visualKey, activeRole, viewUser]);

  // ---------------------------------------------------------------- geometry
  const lines = (() => {
    const groups = new Map();
    (state.rels || []).forEach((r, i) => {
      const a = parseRef(r.from)?.table;
      const b = parseRef(r.to)?.table;
      const k = [a, b].sort().join('|');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    });
    return (state.rels || []).map((r, i) => {
      const A = tableOf(parseRef(r.from)?.table);
      const B = tableOf(parseRef(r.to)?.table);
      if (!A || !B) return null;
      const pa = pos(A.name);
      const pb = pos(B.name);
      const ha = cardH(A);
      const hb = cardH(B);
      let ax = pa.x + CARD_W / 2;
      let ay = pa.y + ha / 2;
      let bx = pb.x + CARD_W / 2;
      let by = pb.y + hb / 2;
      const g = groups.get([A.name, B.name].sort().join('|'));
      const k = g.indexOf(i);
      const off = (k - (g.length - 1) / 2) * 16;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const nx = (-(by - ay) / len) * off;
      const ny = ((bx - ax) / len) * off;
      ax += nx;
      ay += ny;
      bx += nx;
      by += ny;
      const [x1, y1] = clip(ax, ay, bx, by, CARD_W + 6, ha + 6);
      const [x2, y2] = clip(bx, by, ax, ay, CARD_W + 6, hb + 6);
      return { i, r, x1, y1, x2, y2 };
    });
  })();

  const relCols = useMemo(() => {
    const s = new Set();
    if (selected >= 0 && state.rels?.[selected]) {
      s.add(normRef(state.rels[selected].from).toLowerCase());
      s.add(normRef(state.rels[selected].to).toLowerCase());
    }
    return s;
  }, [selected, state.rels]);

  // ---------------------------------------------------------------- pointer handling
  const local = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
  };

  const startCardDrag = (e, name) => {
    if (readOnly || e.button !== 0 || e.target.closest('button')) return;
    const [x, y] = local(e);
    const p = pos(name);
    drag.current = { kind: 'card', name, dx: x - p.x, dy: y - p.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const startColumnDrag = (e, ref) => {
    if (e.button !== 0) return;
    const [x, y] = local(e);
    drag.current = { kind: 'col', ref, x0: x, y0: y, cx: e.clientX, cy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = local(e);
    if (d.kind === 'card') {
      setDragPos({ name: d.name, x: Math.max(0, Math.min(CANVAS_W - CARD_W, x - d.dx)), y: Math.max(0, Math.min(CANVAS_H - 60, y - d.dy)) });
    } else if (!readOnly) {
      if (!d.moved && Math.hypot(x - d.x0, y - d.y0) < 5) return;
      d.moved = true;
      setLink({ from: d.ref, x1: d.x0, y1: d.y0, x2: x, y2: y });
    }
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.kind === 'card') {
      if (dragPos) update({ layout: { ...(state.layout || {}), [d.name]: { x: Math.round(dragPos.x), y: Math.round(dragPos.y) } } });
      setDragPos(null);
      return;
    }
    setLink(null);
    if (!d.moved) {
      openColumnMenu(d.ref, d.cx, d.cy);
      return;
    }
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-col]');
    const target = el?.getAttribute('data-col');
    if (!target) return;
    if (parseRef(target).table === parseRef(d.ref).table) {
      flash('Thả lên một cột của bảng khác để tạo quan hệ.');
      return;
    }
    setRelDialog({ index: -1, a: d.ref, b: target, active: true, cross: 'single' });
  };

  // ---------------------------------------------------------------- actions
  const setSortBy = (ref, col) => {
    if (col) {
      const err = checkSortBy(base, ref, col);
      if (err) {
        flash(err);
        return;
      }
    }
    const next = Object.fromEntries(Object.entries(sortBy).filter(([k]) => normRef(k).toLowerCase() !== ref.toLowerCase()));
    if (col) next[ref] = col;
    update({ sortBy: next });
  };
  const toggleHidden = (ref) => {
    const k = ref.toLowerCase();
    const list = state.hidden || [];
    update({ hidden: hidden.has(k) ? list.filter((h) => normRef(h).toLowerCase() !== k) : [...list, ref] });
  };
  const markDate = (name) => {
    if (state.dateTable === name) {
      update({ dateTable: null });
      return;
    }
    const err = checkDateTable(base, name);
    if (err) {
      flash(err);
      return;
    }
    update({ dateTable: name });
    flash(`Đã đánh dấu ${name} là bảng ngày, cột ngày là ${name}[Date].`, false);
  };
  const deleteRel = (i) => {
    update({ rels: state.rels.filter((_, j) => j !== i) });
    setSelected(-1);
  };
  const saveRel = (rel, index) => {
    const rels = [...(state.rels || [])];
    if (index >= 0) rels[index] = rel;
    else rels.push(rel);
    update({ rels });
    setRelDialog(null);
    setSelected(index >= 0 ? index : rels.length - 1);
  };

  const openColumnMenu = (ref, x, y) => {
    if (readOnly) return;
    const isHidden = hidden.has(ref.toLowerCase());
    const current = sortOf(ref);
    setMenu({
      x,
      y,
      items: [
        { label: 'Tạo quan hệ từ cột này...', icon: <Plus size={14} />, onClick: () => setRelDialog({ index: -1, a: ref, b: '', active: true, cross: 'single' }) },
        { label: `Sort by column...${current ? ` (đang theo ${current})` : ''}`, icon: <ArrowDownUp size={14} />, onClick: () => setSortDialog({ ref, value: current || '' }) },
        { label: isHidden ? 'Hiện lại trong report view' : 'Ẩn trong report view', icon: <EyeOff size={14} />, onClick: () => toggleHidden(ref) },
        { separator: true },
        {
          label: 'Đặt làm hàng của visual kiểm tra',
          onClick: () => {
            setVisualIdx(-1);
            setCustom((c) => ({ ...c, rows: [ref], rows2: '' }));
          },
        },
      ],
    });
  };
  const openTableMenu = (e, T) => {
    const b = e.currentTarget.getBoundingClientRect();
    const hasDate = T.columns.some((c) => c.name === 'Date' && c.type === 'date');
    setMenu({
      x: b.left,
      y: b.bottom + 4,
      items: [
        { label: 'Tạo quan hệ...', icon: <Plus size={14} />, onClick: () => setRelDialog({ index: -1, a: refOf(T.name, T.columns[0].name), b: '', active: true, cross: 'single' }) },
        {
          label: state.dateTable === T.name ? 'Bỏ đánh dấu bảng ngày' : 'Mark as date table',
          icon: <CalendarDays size={14} />,
          disabled: !hasDate,
          hint: hasDate ? undefined : 'Bảng cần có cột Date kiểu ngày',
          onClick: () => markDate(T.name),
        },
      ],
    });
  };

  // ---------------------------------------------------------------- render
  // relationships between tables that are on the diagram (others stay in the model)
  const visibleRels = (state.rels || []).map((r, i) => ({ r, i })).filter(({ r }) => shown.includes(parseRef(r.from)?.table) && shown.includes(parseRef(r.to)?.table));
  const fieldOptions = tables.map((t) => (
    <optgroup key={t.name} label={t.name}>
      {t.columns.map((c) => {
        const ref = refOf(t.name, c.name);
        return <option key={ref} value={ref}>{c.name}{hidden.has(ref.toLowerCase()) ? ' (ẩn)' : ''}</option>;
      })}
    </optgroup>
  ));

  return (
    <div ref={labRef} className={`pm-lab ${stacked ? 'pm-stacked' : ''}`} style={{ '--pm-h': `${height}px` }}>
      <div className="pm-toolbar">
        {!readOnly && (
          <button type="button" className="pm-tool" onClick={() => setRelDialog({ index: -1, a: 'Sales[ProductKey]', b: '', active: true, cross: 'single' })}>
            <Plus size={15} /> Tạo quan hệ
          </button>
        )}
        {allowRoles && !readOnly && (
          <button type="button" className="pm-tool" onClick={() => setRolesOpen(true)}>
            <Shield size={15} /> Quản lý role{roles.length ? ` (${roles.length})` : ''}
          </button>
        )}
        {allowRoles && (
          <label className="pm-tool pm-tool-select">
            <UserRound size={15} /> Xem dưới quyền
            <select className="pq-input" value={activeRole} onChange={(e) => setViewRole(e.target.value)} aria-label="Xem dưới quyền role">
              <option value="">(không, xem toàn bộ)</option>
              {roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
            </select>
          </label>
        )}
        {allowRoles && activeRole && (
          <label className="pm-tool pm-tool-select">
            Tài khoản
            <select className="pq-input" value={viewUser} onChange={(e) => setViewUser(e.target.value)} aria-label="Tài khoản đăng nhập">
              {[...STAFF_EMAILS, OTHER_USER].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>
        )}
        {!readOnly && (
          <button type="button" className="pm-tool ml-auto" onClick={() => update({ layout: {} })} title="Đưa các thẻ bảng về vị trí mặc định">
            <LayoutGrid size={15} /> Sắp lại sơ đồ
          </button>
        )}
      </div>

      <div className="pm-body">
        <div className="pm-canvas-wrap" style={stacked ? { height: CANVAS_H * scale + 4 } : undefined}>
          <div style={{ width: CANVAS_W * scale, height: CANVAS_H * scale }}>
          <div
            ref={canvasRef}
            className="pm-canvas"
            style={{ width: CANVAS_W, height: CANVAS_H, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: '0 0' }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null;
              setDragPos(null);
              setLink(null);
            }}
            onClick={(e) => e.target === e.currentTarget && setSelected(-1)}
          >
            <svg className="pm-lines" width={CANVAS_W} height={CANVAS_H} aria-hidden="true">
              <defs>
                <marker id="pm-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
                </marker>
              </defs>
              {lines.map((l) => {
                if (!l) return null;
                const { i, r, x1, y1, x2, y2 } = l;
                const sel = i === selected;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                const ang = (Math.atan2(y1 - y2, x1 - x2) * 180) / Math.PI; // one side -> many side
                const t = (f) => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
                const [ma, mb] = t(0.1);
                const [oa, ob] = t(0.9);
                return (
                  <g key={i} className={`pm-rel ${sel ? 'pm-rel-sel' : ''} ${r.active ? '' : 'pm-rel-off'}`} onClick={() => setSelected(i)}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} className="pm-rel-hit" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} className="pm-rel-line" />
                    <text x={ma} y={mb - 6} className="pm-card">*</text>
                    <text x={oa} y={ob - 6} className="pm-card">1</text>
                    <g transform={`translate(${mx} ${my}) rotate(${ang})`}>
                      <path d="M-6,-5 L4,0 L-6,5 z" className="pm-arrow" transform={r.cross === 'both' ? 'translate(7 0)' : undefined} />
                      {r.cross === 'both' && <path d="M6,-5 L-4,0 L6,5 z" className="pm-arrow" transform="translate(-7 0)" />}
                    </g>
                  </g>
                );
              })}
              {link && <line x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} className="pm-link" />}
            </svg>

            {tables.map((T) => {
              const p = pos(T.name);
              const isDate = state.dateTable === T.name;
              return (
                <div key={T.name} className="pm-table" style={{ left: p.x, top: p.y, width: CARD_W }}>
                  <div className="pm-table-head" onPointerDown={(e) => startCardDrag(e, T.name)}>
                    {isDate && <CalendarDays size={14} className="text-accent shrink-0" aria-label="Bảng ngày" />}
                    <span className="flex-1 truncate" title={T.description}>{T.name}</span>
                    {!readOnly && (
                      <button type="button" className="pm-head-btn" onClick={(e) => openTableMenu(e, T)} aria-label={`Tùy chọn bảng ${T.name}`}>
                        <MoreHorizontal size={15} />
                      </button>
                    )}
                  </div>
                  <ul className="pm-cols" style={{ maxHeight: MAX_ROWS * ROW_H + 8 }}>
                    {T.columns.map((c) => {
                      const ref = refOf(T.name, c.name);
                      const k = ref.toLowerCase();
                      const isHidden = hidden.has(k);
                      const srt = sortOf(ref);
                      return (
                        <li key={c.name}>
                          <button
                            type="button"
                            data-col={ref}
                            className={`pm-col ${isHidden ? 'pm-col-hidden' : ''} ${relCols.has(k) ? 'pm-col-rel' : ''}`}
                            title={`${c.description || ''}${readOnly ? '' : '\nKéo thả lên cột của bảng khác để tạo quan hệ, bấm để xem tùy chọn.'}`.trim()}
                            onPointerDown={(e) => startColumnDrag(e, ref)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                const b = e.currentTarget.getBoundingClientRect();
                                openColumnMenu(ref, b.left + 20, b.bottom);
                              }
                            }}
                          >
                            <TypeBadge type={c.type} />
                            <span className="flex-1 truncate text-left">{c.name}</span>
                            {T.key === c.name && <KeyRound size={11} className="opacity-60" aria-label="Khóa" />}
                            {srt && <ArrowDownUp size={11} className="text-accent" aria-label={`Sắp theo ${srt}`} />}
                            {isHidden && <EyeOff size={11} aria-label="Đã ẩn" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
          </div>
          {toast && (
            <div className={`pq-toast ${toast.bad ? 'pq-toast-bad' : ''}`} role="status">
              {toast.bad && <AlertTriangle size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--bad)' }} />}
              <span className="flex-1">{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Đóng" className="text-text-secondary hover:text-accent"><X size={14} /></button>
            </div>
          )}
        </div>

        <aside className="pm-side">
          <section className="pm-panel">
            <h3 className="pm-panel-title">Quan hệ ({visibleRels.length})</h3>
            {visibleRels.length === 0 && <p className="text-xs text-text-secondary">Chưa có quan hệ. Kéo một cột thả lên cột của bảng khác.</p>}
            <ul className="space-y-1">
              {visibleRels.map(({ r, i }) => (
                <li key={i} className={`pm-rel-item ${i === selected ? 'pm-rel-item-sel' : ''}`}>
                  <button type="button" className="flex-1 min-w-0 text-left" onClick={() => setSelected(i === selected ? -1 : i)}>
                    <span className="block font-mono text-[11.5px] truncate">{r.from}</span>
                    <span className="block font-mono text-[11.5px] truncate">→ {r.to}</span>
                    <span className="flex gap-1 mt-0.5">
                      <span className="pm-chip">*:1</span>
                      {r.cross === 'both' && <span className="pm-chip">Both</span>}
                      {!r.active && <span className="pm-chip pm-chip-off">Inactive</span>}
                    </span>
                  </button>
                  {!readOnly && (
                    <span className="flex flex-col gap-0.5">
                      <button type="button" className="pm-icon-btn" onClick={() => setRelDialog({ index: i, a: r.from, b: r.to, active: r.active, cross: r.cross })} aria-label="Sửa quan hệ"><Pencil size={13} /></button>
                      <button type="button" className="pm-icon-btn" onClick={() => deleteRel(i)} aria-label="Xóa quan hệ"><Trash2 size={13} /></button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="pm-panel pm-panel-visual flex-1 min-h-0 flex flex-col">
            <h3 className="pm-panel-title">Visual kiểm tra</h3>
            <select className="pq-input mb-2" value={visualIdx} onChange={(e) => setVisualIdx(Number(e.target.value))} aria-label="Chọn visual">
              {visuals.map((v, i) => <option key={i} value={i}>{visualLabel(v)}</option>)}
              <option value={-1}>Tự chọn trường và measure</option>
            </select>
            {visualIdx < 0 && (
              <div className="space-y-1.5 mb-2">
                <select className="pq-input" value={custom.rows[0]} onChange={(e) => setCustom((c) => ({ ...c, rows: [e.target.value] }))} aria-label="Trường ở hàng">
                  {fieldOptions}
                </select>
                <select className="pq-input" value={custom.rows2} onChange={(e) => setCustom((c) => ({ ...c, rows2: e.target.value }))} aria-label="Trường cấp 2">
                  <option value="">(không có cấp 2)</option>
                  {fieldOptions}
                </select>
                <select className="pq-input" value={custom.measure} onChange={(e) => setCustom((c) => ({ ...c, measure: e.target.value }))} aria-label="Measure">
                  {base.measures.map((m) => <option key={m.name} value={`[${m.name}]`}>[{m.name}]</option>)}
                  <option value="__custom">Tự viết measure...</option>
                </select>
                {custom.measure === '__custom' && (
                  <input
                    className="pq-input font-mono"
                    value={custom.formula}
                    onChange={(e) => setCustom((c) => ({ ...c, formula: e.target.value }))}
                    placeholder="Số khách = COUNTROWS ( Customer )"
                    aria-label="Công thức measure"
                    spellCheck={false}
                  />
                )}
              </div>
            )}
            {activeRole && (
              <p className="pm-viewas">
                <Shield size={13} /> Đang xem dưới role <b>{activeRole}</b> với {viewUser}
                <button type="button" onClick={() => setViewRole('')} className="ml-auto underline">Dừng</button>
              </p>
            )}
            <div className="pm-visual">
              {result.error ? <ErrorBox text={result.error} /> : <DaxMatrix matrix={result.out.matrix} graded={false} />}
            </div>
          </section>
        </aside>
      </div>

      {menu && <PopupMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
      {relDialog && <RelationshipDialog base={base} rels={state.rels || []} init={relDialog} onClose={() => setRelDialog(null)} onSave={saveRel} />}
      {sortDialog && (
        <Dialog
          title="Sort by column"
          subtitle={`Sắp xếp các giá trị của ${sortDialog.ref} theo thứ tự của một cột khác cùng bảng.`}
          onClose={() => setSortDialog(null)}
          onOk={() => {
            setSortBy(sortDialog.ref, sortDialog.value || null);
            setSortDialog(null);
          }}
        >
          <Field label="Sắp theo cột">
            <select className="pq-input" value={sortDialog.value} onChange={(e) => setSortDialog((d) => ({ ...d, value: e.target.value }))}>
              <option value="">(chính cột này)</option>
              {tableOf(parseRef(sortDialog.ref).table)
                .columns.filter((c) => c.name.toLowerCase() !== parseRef(sortDialog.ref).column.toLowerCase())
                .map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </Field>
        </Dialog>
      )}
      {rolesOpen && (
        <RolesDialog
          base={base}
          state={state}
          onClose={() => setRolesOpen(false)}
          onSave={(next) => {
            update({ roles: next });
            setRolesOpen(false);
          }}
        />
      )}
    </div>
  );
}
