import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';

// Popup / context menu. items: [{ label, onClick, disabled, hint, items: [...] } | { separator: true }]
export function PopupMenu({ x, y, items, onClose, minWidth = 210 }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({
      left: Math.max(4, Math.min(x, window.innerWidth - r.width - 8)),
      top: Math.max(4, Math.min(y, window.innerHeight - r.height - 8)),
    });
  }, [x, y]);

  useEffect(() => {
    const down = (e) => {
      if (!e.target.closest?.('[data-pq-menu]')) onClose();
    };
    const key = (e) => e.key === 'Escape' && onClose();
    const t = setTimeout(() => window.addEventListener('mousedown', down), 0);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', onClose);
    return () => {
      clearTimeout(t);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  return createPortal(
    <div ref={ref} data-pq-menu style={{ position: 'fixed', left: pos.left, top: pos.top, minWidth, zIndex: 80 }}>
      <MenuList items={items} onClose={onClose} />
    </div>,
    document.body,
  );
}

function MenuList({ items, onClose }) {
  const [open, setOpen] = useState(-1);
  return (
    <ul role="menu" className="pq-menu">
      {items.map((it, i) =>
        it.separator ? (
          <li key={i} role="separator" className="pq-menu-sep" />
        ) : (
          <li key={i} role="none" className="relative" onMouseEnter={() => setOpen(it.items ? i : -1)}>
            <button
              type="button"
              role="menuitem"
              disabled={it.disabled}
              title={it.hint || undefined}
              className="pq-menu-item"
              onClick={() => {
                if (it.items) {
                  setOpen(open === i ? -1 : i);
                  return;
                }
                onClose();
                it.onClick?.();
              }}
            >
              {it.icon && <span className="pq-menu-icon">{it.icon}</span>}
              <span className="flex-1 text-left">{it.label}</span>
              {it.items && <ChevronRight size={14} className="opacity-70" />}
            </button>
            {it.items && open === i && (
              <div className="pq-submenu">
                <MenuList items={it.items} onClose={onClose} />
              </div>
            )}
          </li>
        ),
      )}
    </ul>
  );
}

// Modal dialog in the Power Query style.
export function Dialog({ title, subtitle, children, onClose, onOk, okLabel = 'OK', okDisabled = false, wide = false }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(
    <div className="pq-dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`pq-dialog ${wide ? 'pq-dialog-wide' : ''}`}>
        <div className="flex items-start gap-3 px-5 pt-4">
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-lg font-bold text-text-primary">{title}</h2>
            {subtitle && <p className="text-sm text-text-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="grid place-items-center w-8 h-8 rounded-lg text-text-secondary hover:text-accent" aria-label="Đóng">
            <X size={17} />
          </button>
        </div>
        <form
          className="px-5 pb-4 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!okDisabled) onOk?.();
          }}
        >
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">{children}</div>
          {onOk && (
            <div className="flex justify-end gap-2 mt-4">
              <button type="submit" disabled={okDisabled} className="pq-btn-primary">{okLabel}</button>
              <button type="button" onClick={onClose} className="pq-btn">Cancel</button>
            </div>
          )}
        </form>
      </div>
    </div>,
    document.body,
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-text-primary mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-text-secondary mt-1">{hint}</span>}
    </label>
  );
}
