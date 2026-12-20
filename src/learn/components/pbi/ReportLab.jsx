import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChartColumn,
  ChartColumnStacked,
  ChartBar,
  ChartLine,
  ChartPie,
  CreditCard,
  Table2,
  ChartScatter,
  ChartCandlestick,
  ListFilter,
  Sigma,
  Hash,
  Type,
  CalendarDays,
  ToggleLeft,
  Group,
  ArrowUp,
  ArrowDown,
  ChevronsDown,
  ArrowDownToLine,
  MoreHorizontal,
  Calculator,
  MousePointerClick,
  Filter,
  Ban,
  FilterX,
  Search,
  X,
  Plus,
  Trash2,
  Pencil,
  AlertTriangle,
  MoveDiagonal2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { PopupMenu, Dialog, Field } from '../pq/Menu';
import SqlEditor from '../sql/SqlEditor';
import { CategoryChart, PieChart, ScatterChart, BoxChart, CardVisual, TableVisual, SlicerVisual } from './charts';
import { parseRef } from '../../lib/pbi/model';
import {
  VISUALS,
  VISUAL_ORDER,
  AGG,
  ANALYTICS,
  THEMES,
  CF_MODES,
  PAGE_W,
  PAGE_H,
  analyticsFor,
  cfModesFor,
  computeVisual,
  itemFor,
  itemLabel,
  isNumericType,
  columnType,
  defaultWell,
  convertFields,
  autoTitle,
  freeSpot,
  newId,
  checkMeasure,
} from '../../lib/pbi/report';

const TYPE_ICON = { column: ChartColumn, stacked: ChartColumnStacked, bar: ChartBar, line: ChartLine, pie: ChartPie, card: CreditCard, table: Table2, scatter: ChartScatter, boxplot: ChartCandlestick, slicer: ListFilter };
const COL_ICON = { int: Hash, decimal: Hash, text: Type, date: CalendarDays, bool: ToggleLeft };
const MIME = 'application/x-pbi-field';
const HEAD_H = 26;
const sameSel = (a, b) => a && b && a.values.length === b.values.length && a.values.every((x, i) => x === b.values[i]) && a.refs.every((r, i) => r === b.refs[i]);

// Mini Power BI report editor: a page of visuals, the Visualizations pane (Build / Format / Analytics)
// and the Data pane. Controlled: `report` in, `onChange(report)` out. Cross-filter selections and
// drill state live here only, like in Power BI they are not part of the saved layout.
// fit: the page is only as tall as its visuals (lessons, expected results), up to the 16:9 page.
export default function ReportLab({ base, report, onChange, readOnly = false, panes = true, fit = false }) {
  const wrapRef = useRef(null);
  const labRef = useRef(null);
  const [labW, setLabW] = useState(1200);
  const [wrapW, setWrapW] = useState(PAGE_W);
  const [selectedId, setSelectedId] = useState(null);
  const [runtime, setRuntime] = useState({ selected: {}, drill: {}, slicers: {} });
  const [editInter, setEditInter] = useState(false);
  const [tab, setTab] = useState('build');
  const [drag, setDrag] = useState(null);
  const [menu, setMenu] = useState(null);
  const [measureDlg, setMeasureDlg] = useState(null);
  const [binDlg, setBinDlg] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    const lab = labRef.current;
    const wrap = wrapRef.current;
    if (!lab || !wrap || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      setLabW(lab.clientWidth);
      setWrapW(wrap.clientWidth);
    });
    ro.observe(lab);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const showPanes = panes && !readOnly;
  const stacked = labW < 1120;
  const scale = Math.max(0.45, Math.min(1.25, (wrapW - 2) / PAGE_W));
  const colors = THEMES[report.theme]?.colors || THEMES.default.colors;
  const pageH = fit ? Math.min(PAGE_H, Math.max(readOnly ? 120 : 300, ...report.visuals.map((v) => v.y + v.h + 10))) : PAGE_H;

  // slicer selections made in read-only mode stay local
  const eff = useMemo(() => {
    if (!Object.keys(runtime.slicers).length) return report;
    return { ...report, visuals: report.visuals.map((v) => (runtime.slicers[v.id] ? { ...v, selection: runtime.slicers[v.id] } : v)) };
  }, [report, runtime.slicers]);

  const results = useMemo(() => {
    const out = {};
    for (const v of eff.visuals) {
      try {
        out[v.id] = computeVisual(base, eff, v, runtime);
      } catch (e) {
        out[v.id] = { kind: 'error', message: e.message };
      }
    }
    return out;
  }, [base, eff, runtime]);

  const flash = (text, bad = true) => {
    setToast({ text, bad });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  };

  const update = (fn) => !readOnly && onChange(fn(report));
  const updateVisual = (id, patch) => update((r) => ({ ...r, visuals: r.visuals.map((v) => (v.id === id ? { ...v, ...(typeof patch === 'function' ? patch(v) : patch) } : v)) }));
  const selected = report.visuals.find((v) => v.id === selectedId) || null;

  // ------------------------------------------------------------ fields
  const addField = (vid, wellId, field) => {
    const v = report.visuals.find((x) => x.id === vid);
    if (!v) return;
    const well = wellId ? VISUALS[v.type].wells.find((w) => w.id === wellId) : defaultWell(base, report, v.type, v.fields, field);
    if (!well) return flash(`${VISUALS[v.type].label} không nhận thêm field này.`);
    let item;
    try {
      item = itemFor(base, report, field, well.accepts);
    } catch (e) {
      return flash(e.message);
    }
    const list = v.fields[well.id] || [];
    if (list.some((x) => x.ref === item.ref && x.measure === item.measure && x.agg === item.agg)) return flash('Field này đã có trong ô.');
    const next = well.max && list.length >= well.max ? [...list.slice(0, well.max - 1), item] : [...list, item];
    updateVisual(vid, (old) => ({ fields: { ...old.fields, [well.id]: next } }));
    resetRuntime(vid);
  };
  const removeItem = (vid, wellId, idx) => {
    updateVisual(vid, (old) => ({ fields: { ...old.fields, [wellId]: old.fields[wellId].filter((_, i) => i !== idx) }, cf: wellId === 'columns' ? (old.cf || []).filter((c) => c.col !== idx).map((c) => (c.col > idx ? { ...c, col: c.col - 1 } : c)) : old.cf }));
    resetRuntime(vid);
  };
  const setAgg = (vid, wellId, idx, agg) => updateVisual(vid, (old) => ({ fields: { ...old.fields, [wellId]: old.fields[wellId].map((it, i) => (i === idx ? (agg ? { ref: it.ref, agg } : { ref: it.ref }) : it)) } }));

  const addVisual = (type, field) => {
    const spot = freeSpot(report, type === 'card' ? 220 : type === 'slicer' ? 200 : 305, type === 'card' ? 130 : 252);
    const v = { id: newId(), type, ...spot, fields: {} };
    if (field) {
      const well = defaultWell(base, report, type, {}, field);
      try {
        if (well) v.fields[well.id] = [itemFor(base, report, field, well.accepts)];
      } catch (e) {
        flash(e.message);
      }
    }
    update((r) => ({ ...r, visuals: [...r.visuals, v] }));
    setSelectedId(v.id);
  };
  const changeType = (type) => {
    if (!selected) return addVisual(type);
    if (selected.type === type) return;
    updateVisual(selected.id, (old) => ({ type, fields: convertFields(base, report, old.fields, type), analytics: analyticsFor(type).length ? (old.analytics || []).filter((l) => analyticsFor(type).includes(l.type)) : [], cf: cfModesFor(type).length && type !== 'table' && old.type !== 'table' ? old.cf : [], selection: undefined }));
    resetRuntime(selected.id);
  };
  const removeVisual = (id) => {
    update((r) => {
      const interactions = {};
      for (const [s, m] of Object.entries(r.interactions || {})) {
        if (s === id) continue;
        interactions[s] = Object.fromEntries(Object.entries(m).filter(([t]) => t !== id));
      }
      return { ...r, visuals: r.visuals.filter((v) => v.id !== id), interactions };
    });
    if (selectedId === id) setSelectedId(null);
    resetRuntime(id);
  };
  const resetRuntime = (id) =>
    setRuntime((rt) => {
      const selectedMap = { ...rt.selected };
      const drill = { ...rt.drill };
      delete selectedMap[id];
      delete drill[id];
      return { ...rt, selected: selectedMap, drill };
    });

  const clickField = (field) => {
    if (readOnly) return;
    if (selected) addField(selected.id, null, field);
    else addVisual(field.measure || isNumericType(columnType(base, report, field.ref)) ? 'card' : 'table', field);
  };

  // ------------------------------------------------------------ cross-filter, drill
  const pick = (v, refs, values, index) => {
    const res = results[v.id];
    const dr = runtime.drill[v.id];
    if (refs && dr?.mode && res?.kind === 'category' && res.level < res.levels - 1 && !dr.expanded) {
      setRuntime((rt) => ({ ...rt, selected: { ...rt.selected, [v.id]: undefined }, drill: { ...rt.drill, [v.id]: { ...dr, level: res.level + 1, path: [...(dr.path || []).slice(0, res.level), res.categories[index].keys[0]] } } }));
      return;
    }
    setRuntime((rt) => {
      const cur = rt.selected[v.id];
      const next = !refs || sameSel(cur, { refs, values }) ? undefined : { refs, values };
      if (!cur && !next) return rt;
      return { ...rt, selected: { ...rt.selected, [v.id]: next } };
    });
  };
  const drillTo = (v, change) => {
    const res = results[v.id];
    const dr = runtime.drill[v.id] || { level: 0, path: [] };
    let next;
    if (change === 'up') next = { ...dr, level: Math.max(0, res.level - 1), path: (dr.path || []).slice(0, Math.max(0, res.level - 1)), expanded: false };
    else if (change === 'next') next = { ...dr, level: res.level + 1, path: [], expanded: false };
    else if (change === 'expand') next = { ...dr, level: res.level + 1, path: [], expanded: true };
    else next = { ...dr, mode: !dr.mode };
    setRuntime((rt) => ({ ...rt, selected: { ...rt.selected, [v.id]: undefined }, drill: { ...rt.drill, [v.id]: next } }));
  };
  const setSlicer = (v, sel) => {
    if (readOnly) setRuntime((rt) => ({ ...rt, slicers: { ...rt.slicers, [v.id]: sel } }));
    else updateVisual(v.id, { selection: sel });
  };
  const anySelection = Object.values(runtime.selected).some(Boolean);

  const setInteraction = (src, tgt, mode) =>
    update((r) => {
      const m = { ...(r.interactions?.[src] || {}) };
      if (mode === 'none') m[tgt] = 'none';
      else delete m[tgt];
      return { ...r, interactions: { ...r.interactions, [src]: m } };
    });

  // ------------------------------------------------------------ move / resize
  const startDrag = (e, v, kind) => {
    if (readOnly || e.button !== 0) return;
    if (kind === 'move' && e.target.closest('button,select,input,label')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { id: v.id, kind, sx: e.clientX, sy: e.clientY, x: v.x, y: v.y, w: v.w, h: v.h };
    setSelectedId(v.id);
  };
  const moveDrag = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.sx) / scale;
    const dy = (e.clientY - d.sy) / scale;
    const snap = (n) => Math.round(n / 5) * 5;
    if (d.kind === 'move') setDrag({ id: d.id, x: snap(Math.max(0, Math.min(PAGE_W - d.w, d.x + dx))), y: snap(Math.max(0, Math.min(PAGE_H - d.h, d.y + dy))), w: d.w, h: d.h });
    else setDrag({ id: d.id, x: d.x, y: d.y, w: snap(Math.max(140, Math.min(PAGE_W - d.x, d.w + dx))), h: snap(Math.max(90, Math.min(PAGE_H - d.y, d.h + dy))) });
  };
  const endDrag = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && drag && drag.id === d.id) updateVisual(d.id, { x: drag.x, y: drag.y, w: drag.w, h: drag.h });
    setDrag(null);
  };

  const onDropVisual = (e, v) => {
    const raw = e.dataTransfer.getData(MIME);
    if (!raw) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(v.id);
    addField(v.id, null, JSON.parse(raw));
  };
  const onDropPage = (e) => {
    const raw = e.dataTransfer.getData(MIME);
    if (!raw || readOnly) return;
    e.preventDefault();
    const field = JSON.parse(raw);
    addVisual(field.measure || isNumericType(columnType(base, report, field.ref)) ? 'card' : 'table', field);
  };
  const allowDrop = (e) => {
    if (!readOnly && e.dataTransfer.types.includes(MIME)) e.preventDefault();
  };

  const visualMenu = (e, v) => {
    const res = results[v.id];
    const r = e.currentTarget.getBoundingClientRect();
    const items = [];
    if (res?.kind === 'category' || res?.kind === 'table') {
      const vals = res.kind === 'category' ? res.series.map((s, i) => ({ label: s.name, by: i })) : res.columns.map((c, i) => ({ label: c.label, by: i }));
      const sort = v.sort || (res.kind === 'category' ? (v.type === 'line' ? { by: 'axis', desc: false } : { by: 0, desc: true }) : null);
      const byOpts = res.kind === 'category' ? [{ label: res.axisLabel, by: 'axis' }, ...(res.legendRef ? vals.slice(0, 1).map((x) => ({ ...x, label: v.fields.values[0] ? itemLabel(v.fields.values[0]) : x.label })) : vals)] : vals;
      items.push({
        label: 'Sort axis',
        items: [
          ...byOpts.map((o) => ({ label: `${sort?.by === o.by ? '✓ ' : ''}${o.label}`, onClick: () => updateVisual(v.id, { sort: { by: o.by, desc: sort?.desc ?? true } }) })),
          { separator: true },
          { label: `${sort?.desc ? '✓ ' : ''}Sort descending`, onClick: () => updateVisual(v.id, { sort: { by: sort?.by ?? 0, desc: true } }) },
          { label: `${sort && !sort.desc ? '✓ ' : ''}Sort ascending`, onClick: () => updateVisual(v.id, { sort: { by: sort?.by ?? 0, desc: false } }) },
        ],
      });
      items.push({ separator: true });
    }
    items.push({ label: 'Remove', icon: <Trash2 size={14} />, onClick: () => removeVisual(v.id) });
    setMenu({ x: r.left, y: r.bottom + 4, items });
  };

  // ------------------------------------------------------------ rendering
  const renderBody = (v, res, w, h) => {
    if (!res) return null;
    if (res.kind === 'error') return <p className="rl-empty rl-error">{res.message}</p>;
    if (res.kind === 'empty') return <p className="rl-empty">{res.need}</p>;
    const props = { v, res, w, h, colors, sel: runtime.selected[v.id], onPick: (refs, values, i) => pick(v, refs, values, i) };
    switch (res.kind) {
      case 'card':
        return <CardVisual res={res} />;
      case 'table':
        return <TableVisual {...props} />;
      case 'slicer':
        return <SlicerVisual res={res} selection={eff.visuals.find((x) => x.id === v.id)?.selection || []} onSelect={(s) => setSlicer(v, s)} />;
      case 'scatter':
        return <ScatterChart {...props} />;
      case 'box':
        return <BoxChart {...props} />;
      default:
        return v.type === 'pie' ? <PieChart {...props} /> : <CategoryChart {...props} />;
    }
  };

  const page = (
    <div
      className="rl-page"
      style={{ width: PAGE_W, height: pageH, transform: `scale(${scale})` }}
      onPointerDown={(e) => e.target === e.currentTarget && setSelectedId(null)}
      onDragOver={allowDrop}
      onDrop={onDropPage}
    >
      {report.visuals.length === 0 && (
        <p className="rl-page-empty">{readOnly ? 'Trang trống.' : 'Trang báo cáo trống. Bấm một loại visual trong khung Visualizations, hoặc kéo một field từ khung Data thả vào đây.'}</p>
      )}
      {report.visuals.map((v, i) => {
        const pos = drag?.id === v.id ? drag : v;
        const res = results[v.id];
        const isSel = !readOnly && selectedId === v.id;
        const title = v.title ?? autoTitle(v);
        const showTitle = v.type !== 'card' && v.type !== 'slicer' && title;
        const dr = runtime.drill[v.id] || {};
        const canDrill = res?.kind === 'category' && res.levels > 1;
        const inter = editInter && selected && selected.id !== v.id && selected.type !== 'card' ? report.interactions?.[selected.id]?.[v.id] || 'filter' : null;
        return (
          <div
            key={v.id}
            className={`rl-visual ${isSel ? 'is-selected' : ''} ${inter ? 'is-target' : ''}`}
            style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h, zIndex: isSel ? 5 : 1 }}
            tabIndex={0}
            role="group"
            aria-label={v.altText || title || VISUALS[v.type].label}
            data-visual={i + 1}
            onPointerDown={() => !readOnly && setSelectedId(v.id)}
            onKeyDown={(e) => {
              if (!readOnly && e.key === 'Delete' && e.target === e.currentTarget) removeVisual(v.id);
            }}
            onDragOver={allowDrop}
            onDrop={(e) => onDropVisual(e, v)}
          >
            <div className="rl-vhead" style={{ height: HEAD_H }} onPointerDown={(e) => startDrag(e, v, 'move')} onPointerMove={moveDrag} onPointerUp={endDrag}>
              <span className="rl-vtitle" title={title}>{showTitle ? title : ''}</span>
              <span className="rl-vtools">
                {canDrill && (
                  <>
                    <button type="button" title="Drill up" aria-label="Drill up" disabled={res.level === 0} onClick={() => drillTo(v, 'up')}><ArrowUp size={13} /></button>
                    <button type="button" title="Drill mode: bấm vào một cột để đi sâu vào nó" aria-label="Drill mode" aria-pressed={!!dr.mode} className={dr.mode ? 'on' : ''} onClick={() => drillTo(v, 'mode')} disabled={res.level >= res.levels - 1}><ArrowDown size={13} /></button>
                    <button type="button" title="Go to the next level in the hierarchy" aria-label="Go to the next level" disabled={res.level >= res.levels - 1} onClick={() => drillTo(v, 'next')}><ChevronsDown size={13} /></button>
                    <button type="button" title="Expand all down one level in the hierarchy" aria-label="Expand all down one level" disabled={res.level >= res.levels - 1} onClick={() => drillTo(v, 'expand')}><ArrowDownToLine size={13} /></button>
                  </>
                )}
                {!readOnly && <button type="button" title="More options" aria-label="More options" onClick={(e) => visualMenu(e, v)}><MoreHorizontal size={14} /></button>}
              </span>
            </div>
            <div className="rl-vbody">{renderBody(v, res, pos.w - 12, pos.h - HEAD_H - 8)}</div>
            {inter && (
              <div className="rl-inter" role="group" aria-label="Edit interactions" onPointerDown={(e) => e.stopPropagation()}>
                <button type="button" className={inter === 'filter' ? 'on' : ''} title="Filter" aria-label="Filter" onClick={() => setInteraction(selected.id, v.id, 'filter')}><Filter size={13} /></button>
                <button type="button" className={inter === 'none' ? 'on' : ''} title="None" aria-label="None" onClick={() => setInteraction(selected.id, v.id, 'none')}><Ban size={13} /></button>
              </div>
            )}
            {isSel && (
              <span className="rl-resize" onPointerDown={(e) => startDrag(e, v, 'resize')} onPointerMove={moveDrag} onPointerUp={endDrag} aria-hidden="true">
                <MoveDiagonal2 size={12} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={labRef} className={`rl-lab ${stacked ? 'rl-stacked' : ''} ${readOnly ? 'rl-readonly' : ''}`}>
      {!readOnly && (
        <div className="rl-toolbar" role="toolbar" aria-label="Report">
          <button type="button" onClick={() => setMeasureDlg({ name: '', expr: '' })}><Calculator size={15} /> New measure</button>
          <button type="button" aria-pressed={editInter} className={editInter ? 'on' : ''} onClick={() => setEditInter((x) => !x)} title="Chọn một visual rồi đặt Filter hoặc None cho từng visual khác">
            <MousePointerClick size={15} /> Edit interactions
          </button>
          <label className="rl-theme">
            Theme
            <select value={report.theme} onChange={(e) => update((r) => ({ ...r, theme: e.target.value }))}>
              {Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
            </select>
          </label>
          {anySelection && (
            <button type="button" onClick={() => setRuntime((rt) => ({ ...rt, selected: {} }))}><FilterX size={15} /> Bỏ lọc chéo</button>
          )}
          {editInter && <span className="rl-hint">{selected ? `Đang chỉnh: ${selected.title || autoTitle(selected) || VISUALS[selected.type].label} tác động tới các visual khác` : 'Chọn visual nguồn trước'}</span>}
        </div>
      )}
      {readOnly && anySelection && (
        <div className="rl-toolbar">
          <button type="button" onClick={() => setRuntime((rt) => ({ ...rt, selected: {} }))}><FilterX size={15} /> Bỏ lọc chéo</button>
        </div>
      )}
      <div className="rl-body">
        <div ref={wrapRef} className="rl-canvas-wrap">
          <div style={{ width: PAGE_W * scale, height: pageH * scale }}>{page}</div>
          {toast && (
            <div className={`pq-toast ${toast.bad ? 'pq-toast-bad' : ''}`} role="status">
              {toast.bad && <AlertTriangle size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--bad)' }} />}
              <span className="flex-1">{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} aria-label="Đóng"><X size={14} /></button>
            </div>
          )}
        </div>
        {showPanes && (
          <div className="rl-panes">
            <VisualizationsPane
              base={base}
              report={report}
              selected={selected}
              result={selected ? results[selected.id] : null}
              tab={tab}
              setTab={setTab}
              changeType={changeType}
              addField={addField}
              removeItem={removeItem}
              setAgg={setAgg}
              updateVisual={updateVisual}
            />
            <DataPane
              base={base}
              report={report}
              onClickField={clickField}
              onMenu={(e, field) => {
                const r = e.currentTarget.getBoundingClientRect();
                const items = [];
                if (field.ref && !field.bin && isNumericType(columnType(base, report, field.ref))) items.push({ label: 'New group (bins)...', icon: <Group size={14} />, onClick: () => setBinDlg({ ref: field.ref, name: `${parseRef(field.ref).column} (bins)`, size: '' }) });
                if (field.bin) {
                  items.push({ label: 'Edit group...', icon: <Pencil size={14} />, onClick: () => setBinDlg({ ...field.bin, size: String(field.bin.size), replacing: field.bin }) });
                  items.push({ label: 'Delete', icon: <Trash2 size={14} />, onClick: () => update((rp) => dropRefs(rp, `${parseRef(field.bin.ref).table}[${field.bin.name}]`, { bins: rp.bins.filter((b) => b !== field.bin) })) });
                }
                if (field.custom) {
                  items.push({ label: 'Edit measure...', icon: <Pencil size={14} />, onClick: () => setMeasureDlg({ ...field.custom, replacing: field.custom }) });
                  items.push({ label: 'Delete', icon: <Trash2 size={14} />, onClick: () => update((rp) => dropMeasure(rp, field.custom)) });
                }
                if (items.length) setMenu({ x: r.left, y: r.bottom + 4, items });
              }}
            />
          </div>
        )}
      </div>
      {menu && <PopupMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
      {measureDlg && (
        <MeasureDialog
          base={base}
          report={report}
          init={measureDlg}
          onClose={() => setMeasureDlg(null)}
          onSave={(m) => {
            update((r) => {
              if (!measureDlg.replacing) return { ...r, measures: [...r.measures, m] };
              const renamed = renameMeasure(r, measureDlg.replacing.name, m.name);
              return { ...renamed, measures: renamed.measures.map((x) => (x === measureDlg.replacing || x.name === measureDlg.replacing.name ? m : x)) };
            });
            setMeasureDlg(null);
            flash(`Đã ${measureDlg.replacing ? 'sửa' : 'tạo'} measure ${m.name}. Kéo nó từ khung Data vào visual.`, false);
          }}
        />
      )}
      {binDlg && (
        <BinDialog
          base={base}
          report={report}
          init={binDlg}
          onClose={() => setBinDlg(null)}
          onSave={(b) => {
            update((r) => ({ ...r, bins: binDlg.replacing ? r.bins.map((x) => (x === binDlg.replacing ? b : x)) : [...r.bins, b] }));
            setBinDlg(null);
            flash(`Đã tạo cột ${b.name} trong bảng ${parseRef(b.ref).table}.`, false);
          }}
        />
      )}
    </div>
  );
}

// remove every use of a column (deleted bin) from the visuals
function dropRefs(report, ref, patch) {
  const lc = ref.toLowerCase();
  return {
    ...report,
    ...patch,
    visuals: report.visuals.map((v) => ({ ...v, fields: Object.fromEntries(Object.entries(v.fields).map(([k, list]) => [k, list.filter((it) => (it.ref || '').toLowerCase() !== lc)])) })),
  };
}
function dropMeasure(report, m) {
  return {
    ...report,
    measures: report.measures.filter((x) => x !== m),
    visuals: report.visuals.map((v) => ({ ...v, fields: Object.fromEntries(Object.entries(v.fields).map(([k, list]) => [k, list.filter((it) => it.measure !== m.name)])) })),
  };
}
function renameMeasure(report, from, to) {
  if (from === to) return report;
  return { ...report, visuals: report.visuals.map((v) => ({ ...v, fields: Object.fromEntries(Object.entries(v.fields).map(([k, list]) => [k, list.map((it) => (it.measure === from ? { measure: to } : it))])) })) };
}

// ---------------------------------------------------------------- Visualizations pane
function VisualizationsPane({ base, report, selected, result, tab, setTab, changeType, addField, removeItem, setAgg, updateVisual }) {
  const [over, setOver] = useState(null);
  return (
    <section className="rl-pane" aria-label="Visualizations">
      <h3 className="rl-pane-title">Visualizations</h3>
      <div className="rl-types">
        {VISUAL_ORDER.map((t) => {
          const Icon = TYPE_ICON[t];
          return (
            <button key={t} type="button" title={VISUALS[t].label} aria-label={VISUALS[t].label} aria-pressed={selected?.type === t} className={selected?.type === t ? 'on' : ''} onClick={() => changeType(t)}>
              <Icon size={17} />
            </button>
          );
        })}
      </div>
      {!selected ? (
        <p className="rl-note">Bấm một loại visual để thêm vào trang. Chọn một visual trên trang để sửa field, định dạng và Analytics.</p>
      ) : (
        <>
          <div role="tablist" className="rl-tabs">
            {[
              ['build', 'Build'],
              ['format', 'Format'],
              ...(analyticsFor(selected.type).length ? [['analytics', 'Analytics']] : []),
            ].map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
          {tab === 'build' && (
            <div className="rl-wells">
              {VISUALS[selected.type].wells.map((w) => {
                const list = selected.fields[w.id] || [];
                return (
                  <div
                    key={w.id}
                    className={`rl-well ${over === w.id ? 'is-over' : ''}`}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes(MIME)) {
                        e.preventDefault();
                        setOver(w.id);
                      }
                    }}
                    onDragLeave={() => setOver(null)}
                    onDrop={(e) => {
                      const raw = e.dataTransfer.getData(MIME);
                      setOver(null);
                      if (!raw) return;
                      e.preventDefault();
                      addField(selected.id, w.id, JSON.parse(raw));
                    }}
                    data-well={w.id}
                  >
                    <p className="rl-well-label">{w.label}</p>
                    {list.length === 0 && <p className="rl-well-empty">Thả field vào đây</p>}
                    {list.map((it, i) => (
                      <div key={i} className="rl-chip">
                        <span className="rl-chip-name" title={itemLabel(it)}>{itemLabel(it)}</span>
                        {it.ref && w.accepts !== 'column' && (
                          <select aria-label={`Cách tổng hợp ${parseRef(it.ref).column}`} value={it.agg || ''} onChange={(e) => setAgg(selected.id, w.id, i, e.target.value)}>
                            {w.accepts === 'any' && <option value="">Don't summarize</option>}
                            {Object.entries(AGG)
                              .filter(([, a]) => !a.numeric || isNumericType(columnType(base, report, it.ref)))
                              .map(([k, a]) => <option key={k} value={k}>{a.label}</option>)}
                          </select>
                        )}
                        <button type="button" aria-label={`Bỏ ${itemLabel(it)}`} onClick={() => removeItem(selected.id, w.id, i)}><X size={12} /></button>
                      </div>
                    ))}
                  </div>
                );
              })}
              {['category', 'table'].includes(VISUALS[selected.type].family) && selected.type !== 'pie' && (
                <TopNEditor v={selected} onChange={(topN) => updateVisual(selected.id, { topN })} />
              )}
              {selected.type === 'pie' && <TopNEditor v={selected} onChange={(topN) => updateVisual(selected.id, { topN })} />}
            </div>
          )}
          {tab === 'format' && <FormatTab v={selected} result={result} updateVisual={updateVisual} />}
          {tab === 'analytics' && <AnalyticsTab v={selected} updateVisual={updateVisual} />}
        </>
      )}
    </section>
  );
}

function TopNEditor({ v, onChange }) {
  const on = !!v.topN?.n;
  return (
    <div className="rl-well">
      <p className="rl-well-label">Bộ lọc trên visual này</p>
      <label className="rl-check">
        <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked ? { n: 5, bottom: false } : undefined)} /> Top N (theo giá trị đầu tiên)
      </label>
      {on && (
        <div className="flex gap-1.5 mt-1.5">
          <select aria-label="Top hoặc Bottom" value={v.topN.bottom ? 'bottom' : 'top'} onChange={(e) => onChange({ ...v.topN, bottom: e.target.value === 'bottom' })} className="rl-input w-24">
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
          <input type="number" min="1" aria-label="Số mục" className="rl-input w-20" value={v.topN.n} onChange={(e) => onChange({ ...v.topN, n: Math.max(1, Number(e.target.value) || 1) })} />
        </div>
      )}
    </div>
  );
}

function FormatTab({ v, result, updateVisual }) {
  const modes = cfModesFor(v.type);
  const valueCols = result?.kind === 'table' ? result.columns.map((c, i) => ({ ...c, i })).filter((c) => c.value) : [];
  const [draft, setDraft] = useState({ mode: modes[0], col: valueCols[0]?.i ?? 0, op: '<', value: '', color: '#dc2626' });
  const addCf = () => {
    const rule = { mode: draft.mode, ...(v.type === 'table' ? { col: Number(draft.col) } : {}), ...(draft.mode === 'rule' ? { op: draft.op, value: Number(draft.value), color: draft.color } : {}) };
    updateVisual(v.id, (old) => ({ cf: [...(old.cf || []).filter((c) => !(c.mode === rule.mode && c.col === rule.col)), rule] }));
  };
  return (
    <div className="rl-format">
      <Field label="Title">
        <input className="rl-input" value={v.title ?? ''} placeholder={autoTitle(v) || 'Không có tiêu đề'} onChange={(e) => updateVisual(v.id, { title: e.target.value === '' ? undefined : e.target.value })} />
      </Field>
      <Field label="Alt text" hint="Mô tả visual cho người dùng trình đọc màn hình.">
        <textarea className="rl-input" rows={2} value={v.altText || ''} onChange={(e) => updateVisual(v.id, { altText: e.target.value })} />
      </Field>
      {VISUALS[v.type].family === 'category' && (
        <label className="rl-check">
          <input type="checkbox" checked={!!v.labels} onChange={(e) => updateVisual(v.id, { labels: e.target.checked })} /> Data labels
        </label>
      )}
      {v.type === 'table' && (
        <label className="rl-check">
          <input type="checkbox" checked={v.totals !== false} onChange={(e) => updateVisual(v.id, { totals: e.target.checked })} /> Totals
        </label>
      )}
      {modes.length > 0 && (
        <div className="rl-well">
          <p className="rl-well-label">Conditional formatting</p>
          {(v.cf || []).map((c, i) => (
            <div key={i} className="rl-chip">
              <span className="rl-chip-name">
                {CF_MODES[c.mode]}
                {c.col !== undefined && result?.kind === 'table' ? ` · ${result.columns[c.col]?.label}` : ''}
                {c.mode === 'rule' ? ` · ${c.op} ${c.value}` : ''}
              </span>
              <button type="button" aria-label="Bỏ định dạng" onClick={() => updateVisual(v.id, (old) => ({ cf: old.cf.filter((_, k) => k !== i) }))}><X size={12} /></button>
            </div>
          ))}
          <div className="grid gap-1.5 mt-1.5">
            <select aria-label="Kiểu định dạng" className="rl-input" value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value })}>
              {modes.map((m) => <option key={m} value={m}>{CF_MODES[m]}</option>)}
            </select>
            {v.type === 'table' && (
              <select aria-label="Cột" className="rl-input" value={draft.col} onChange={(e) => setDraft({ ...draft, col: e.target.value })}>
                {valueCols.length === 0 && <option value="">(chưa có cột giá trị)</option>}
                {valueCols.map((c) => <option key={c.i} value={c.i}>{c.label}</option>)}
              </select>
            )}
            {draft.mode === 'rule' && (
              <div className="flex gap-1.5">
                <span className="text-xs self-center">Nếu giá trị</span>
                <select aria-label="Phép so sánh" className="rl-input w-14" value={draft.op} onChange={(e) => setDraft({ ...draft, op: e.target.value })}>
                  <option value="<">&lt;</option>
                  <option value=">">&gt;</option>
                </select>
                <input type="number" aria-label="Ngưỡng" className="rl-input" value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} />
                <input type="color" aria-label="Màu" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="rl-color" />
              </div>
            )}
            <button type="button" className="rl-add" disabled={(v.type === 'table' && !valueCols.length) || (draft.mode === 'rule' && draft.value === '')} onClick={addCf}>
              <Plus size={13} /> Thêm định dạng
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsTab({ v, updateVisual }) {
  const lines = v.analytics || [];
  const set = (next) => updateVisual(v.id, { analytics: next });
  return (
    <div className="rl-format">
      <p className="rl-note">Các đường tính trên các điểm đang vẽ của giá trị đầu tiên.</p>
      {lines.map((l, i) => (
        <div key={i} className="rl-chip">
          <span className="rl-chip-name">{ANALYTICS[l.type].label}</span>
          {ANALYTICS[l.type].needs && (
            <input
              type="number"
              aria-label={l.type === 'percentile' ? 'Phần trăm' : 'Giá trị'}
              className="rl-input w-24"
              value={l.value ?? ''}
              min={l.type === 'percentile' ? 0 : undefined}
              max={l.type === 'percentile' ? 100 : undefined}
              onChange={(e) => set(lines.map((x, k) => (k === i ? { ...x, value: e.target.value === '' ? '' : Number(e.target.value) } : x)))}
            />
          )}
          <button type="button" aria-label={`Bỏ ${ANALYTICS[l.type].label}`} onClick={() => set(lines.filter((_, k) => k !== i))}><X size={12} /></button>
        </div>
      ))}
      <div className="rl-analytics-add">
        {analyticsFor(v.type).map((t) => (
          <button key={t} type="button" className="rl-add" onClick={() => set([...lines, { type: t, ...(t === 'percentile' ? { value: 90 } : t === 'constant' ? { value: 0 } : {}) }])}>
            <Plus size={13} /> {ANALYTICS[t].label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Data pane
function DataPane({ base, report, onClickField, onMenu }) {
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState(() => new Set(['Stock', 'Target']));
  const term = q.trim().toLowerCase();
  const tables = base.tables.filter((t) => t.name !== 'Staff');
  return (
    <section className="rl-pane rl-data" aria-label="Data">
      <h3 className="rl-pane-title">Data</h3>
      <label className="rl-search">
        <Search size={13} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Tìm field" />
      </label>
      <ul className="rl-tree">
        {tables.map((t) => {
          const measures = [...base.measures.filter((m) => m.table === t.name).map((m) => ({ name: m.name })), ...(t.name === 'Sales' ? report.measures.map((m) => ({ name: m.name, custom: m })) : [])];
          const bins = report.bins.filter((b) => parseRef(b.ref).table === t.name);
          const fields = [
            ...measures.map((m) => ({ key: `m:${m.name}`, label: m.name, field: { measure: m.name, custom: m.custom }, icon: Sigma })),
            ...t.columns.map((c) => ({ key: `c:${c.name}`, label: c.name, field: { ref: `${t.name}[${c.name}]` }, icon: COL_ICON[c.type] || Type })),
            ...bins.map((b) => ({ key: `b:${b.name}`, label: b.name, field: { ref: `${t.name}[${b.name}]`, bin: b }, icon: Group })),
          ].filter((f) => !term || f.label.toLowerCase().includes(term) || t.name.toLowerCase().includes(term));
          if (term && !fields.length) return null;
          const open = term || !closed.has(t.name);
          return (
            <li key={t.name}>
              <button
                type="button"
                className="rl-tree-table"
                aria-expanded={!!open}
                onClick={() =>
                  setClosed((s) => {
                    const n = new Set(s);
                    if (n.has(t.name)) n.delete(t.name);
                    else n.add(t.name);
                    return n;
                  })
                }
              >
                {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />} <Table2 size={13} /> {t.name}
              </button>
              {open && (
                <ul>
                  {fields.map((f) => {
                    const Icon = f.icon;
                    const plain = f.field.measure ? { measure: f.field.measure } : { ref: f.field.ref };
                    return (
                      <li key={f.key} className="rl-field" draggable onDragStart={(e) => {
                        e.dataTransfer.setData(MIME, JSON.stringify(plain));
                        e.dataTransfer.setData('text/plain', f.label);
                        e.dataTransfer.effectAllowed = 'copy';
                      }} data-field={f.field.measure ? `[${f.field.measure}]` : f.field.ref}>
                        <button type="button" className="rl-field-name" onClick={() => onClickField(plain)} title="Bấm để thêm vào visual đang chọn, hoặc kéo thả">
                          <Icon size={13} className={f.field.measure ? 'rl-measure-icon' : ''} /> {f.label}
                        </button>
                        {(f.field.custom || f.field.bin || (f.field.ref && isNumericType(columnType(base, report, f.field.ref)))) && (
                          <button type="button" className="rl-field-more" aria-label={`Tùy chọn cho ${f.label}`} onClick={(e) => onMenu(e, f.field)}><MoreHorizontal size={13} /></button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- dialogs
function MeasureDialog({ base, report, init, onClose, onSave }) {
  const [name, setName] = useState(init.name);
  const [expr, setExpr] = useState(init.expr);
  const error = useMemo(() => {
    if (!name.trim() || !expr.trim()) return null;
    try {
      checkMeasure(base, report, { name, expr, replacing: init.replacing });
      return null;
    } catch (e) {
      return e.message;
    }
  }, [base, report, name, expr, init.replacing]);
  return (
    <Dialog title={init.replacing ? 'Sửa measure' : 'New measure'} subtitle="Measure của báo cáo, nằm trong bảng Sales." onClose={onClose} onOk={() => onSave({ name: name.trim(), expr })} okDisabled={!name.trim() || !expr.trim() || !!error} wide>
      <Field label="Tên measure">
        <input className="pq-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="Ví dụ: Trung vị đơn hàng" />
      </Field>
      <div>
        <span className="block text-sm font-semibold text-text-primary mb-1">Biểu thức DAX</span>
        <SqlEditor value={expr} onChange={setExpr} minLines={4} label="Biểu thức measure" lang="dax" />
      </div>
      {error && <p className="text-sm" style={{ color: 'var(--bad)' }}>{error}</p>}
    </Dialog>
  );
}

function BinDialog({ base, report, init, onClose, onSave }) {
  const [name, setName] = useState(init.name);
  const [size, setSize] = useState(init.size);
  const { table, column } = parseRef(init.ref);
  const n = Number(size);
  const clash = base.tables.find((t) => t.name === table).columns.some((c) => c.name.toLowerCase() === name.trim().toLowerCase()) || report.bins.some((b) => b !== init.replacing && parseRef(b.ref).table === table && b.name.toLowerCase() === name.trim().toLowerCase());
  const bad = !name.trim() ? 'Cần tên nhóm.' : clash ? 'Bảng đã có cột tên này.' : !(n > 0) ? 'Kích thước bin phải lớn hơn 0.' : null;
  return (
    <Dialog title="Groups" subtitle={`Nhóm ${table}[${column}] thành các khoảng bằng nhau (Bin).`} onClose={onClose} onOk={() => onSave({ name: name.trim(), ref: init.ref, size: n })} okDisabled={!!bad}>
      <Field label="Name">
        <input className="pq-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      <Field label="Group type">
        <input className="pq-input" value="Bin" readOnly />
      </Field>
      <Field label="Bin size" hint={`Mỗi giá trị được làm tròn xuống bội số gần nhất của kích thước bin. Ví dụ bin 2: 1 → 0, 3 → 2.`}>
        <input className="pq-input" type="number" min="0" step="any" value={size} onChange={(e) => setSize(e.target.value)} />
      </Field>
      {bad && size !== '' && <p className="text-sm" style={{ color: 'var(--bad)' }}>{bad}</p>}
    </Dialog>
  );
}

