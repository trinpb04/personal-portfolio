import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownAZ, ArrowUpAZ, Eraser, ChevronRight } from 'lucide-react';
import { MErrorValue, displayValue, compareValues, valueEquals } from '../../lib/pq/values';
import { CONDITION_LABELS, TEXT_CONDITIONS, NUMBER_CONDITIONS } from '../../lib/pq/ops';

// Dropdown under a column header: sort, remove empty, text/number filters and the value checklist.
export default function FilterPanel({ table, column, rect, onSort, onRemoveEmpty, onFilterValues, onCondition, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: rect.left, top: rect.bottom + 4 });
  const [search, setSearch] = useState('');
  const [showOps, setShowOps] = useState(false);
  const i = table.col(column);
  const type = table.columns[i]?.type;
  const values = useMemo(() => {
    const out = [];
    for (const r of table.rows) {
      const v = r[i];
      if (v instanceof MErrorValue) continue;
      if (!out.some((x) => valueEquals(x, v))) out.push(v);
      if (out.length >= 1000) break;
    }
    return out.sort(compareValues);
  }, [table, i]);
  const [checked, setChecked] = useState(() => values.map(() => true));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ left: Math.max(4, Math.min(rect.left, window.innerWidth - r.width - 8)), top: Math.min(rect.bottom + 4, window.innerHeight - r.height - 8) });
  }, [rect]);

  useEffect(() => {
    const down = (e) => {
      if (!e.target.closest?.('[data-pq-filter]') && !e.target.closest?.('[data-pq-menu]')) onClose();
    };
    const key = (e) => e.key === 'Escape' && onClose();
    const t = setTimeout(() => window.addEventListener('mousedown', down), 0);
    window.addEventListener('keydown', key);
    return () => {
      clearTimeout(t);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const label = (v) => (v === null ? '(null)' : v === '' ? '(trống)' : displayValue(v));
  const shown = values.map((v, k) => ({ v, k })).filter(({ v }) => label(v).toLowerCase().includes(search.toLowerCase()));
  const allChecked = checked.every(Boolean);
  const ops = ['number', 'int64', 'currency', 'percentage', 'date'].includes(type) ? NUMBER_CONDITIONS : TEXT_CONDITIONS;
  const opsTitle = type === 'date' ? 'Date Filters' : ['number', 'int64', 'currency', 'percentage'].includes(type) ? 'Number Filters' : 'Text Filters';

  const ok = () => {
    if (allChecked) return onClose();
    const keep = values.filter((_, k) => checked[k]);
    const exclude = values.filter((_, k) => !checked[k]);
    if (!keep.length) return onClose();
    onFilterValues({ keep, exclude, useExclude: exclude.length < keep.length });
  };

  return createPortal(
    <div ref={ref} data-pq-filter className="pq-filter" style={{ left: pos.left, top: pos.top }}>
      <button type="button" className="pq-menu-item" onClick={() => onSort(false)}><ArrowDownAZ size={15} /> Sort Ascending</button>
      <button type="button" className="pq-menu-item" onClick={() => onSort(true)}><ArrowUpAZ size={15} /> Sort Descending</button>
      <div className="pq-menu-sep" />
      <button type="button" className="pq-menu-item" onClick={onRemoveEmpty}><Eraser size={15} /> Remove Empty</button>
      <div className="relative">
        <button type="button" className="pq-menu-item" onClick={() => setShowOps((v) => !v)} aria-expanded={showOps}>
          <span className="w-[15px]" /> <span className="flex-1 text-left">{opsTitle}</span> <ChevronRight size={14} />
        </button>
        {showOps && (
          <ul className="pq-menu ml-4 my-1">
            {ops.map((o) => (
              <li key={o}>
                <button type="button" className="pq-menu-item" onClick={() => onCondition(o)}>{CONDITION_LABELS[o].replace(/^is /, '').replace(/^\w/, (c) => c.toUpperCase())}...</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="pq-menu-sep" />
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" className="pq-input mx-2 my-1" style={{ width: 'calc(100% - 1rem)' }} aria-label="Tìm giá trị" />
      <div className="max-h-56 overflow-y-auto px-2">
        <label className="pq-check font-semibold">
          <input type="checkbox" checked={allChecked} onChange={() => setChecked(values.map(() => !allChecked))} /> (Select All)
        </label>
        {shown.map(({ v, k }) => (
          <label key={k} className="pq-check">
            <input type="checkbox" checked={checked[k]} onChange={() => setChecked(checked.map((c, j) => (j === k ? !c : c)))} />
            <span className={v === null || v === '' ? 'italic text-text-secondary' : ''}>{label(v)}</span>
          </label>
        ))}
        {values.length >= 1000 && <p className="text-xs text-text-secondary py-1">List may be incomplete.</p>}
      </div>
      <div className="flex justify-end gap-2 p-2 border-t border-card-border mt-1">
        <button type="button" className="pq-btn-primary" onClick={ok}>OK</button>
        <button type="button" className="pq-btn" onClick={onClose}>Cancel</button>
      </div>
    </div>,
    document.body,
  );
}
