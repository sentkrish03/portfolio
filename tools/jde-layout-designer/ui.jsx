import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const PATHS = {
  select: 'M5 3l11 7-5 1.5-2.5 5z',
  edit: 'M2 6h16v8H2z M6 8.5v3',
  date: 'M3 5h14v12H3z M3 9h14 M7 3v3 M13 3v3',
  dropdown: 'M2 6h16v8H2z M12 9.5l2 2 2-2',
  checkbox: 'M4 4h12v12H4z M7 10l2 2 4-4',
  radio: 'M10 3a7 7 0 100 14 7 7 0 000-14z M10 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  static: 'M4 5h12 M10 5v11',
  text: 'M4 5h12 M10 5v11',
  button: 'M3 6h14v8H3z M7 10h6',
  group: 'M3 5h4 M11 5h6 M3 5v11h14V5',
  grid: 'M3 4h14v12H3z M3 8h14 M3 12h14 M9 4v12',
  data: 'M3 6h14v8H3z M6 10h8',
  line: 'M3 10h14',
  box: 'M4 5h12v10H4z',
  var: 'M7 4c-2 0-2 2-2 4s-1 2-2 2c1 0 2 0 2 2s0 4 2 4 M13 4c2 0 2 2 2 4s1 2 2 2c-1 0-2 0-2 2s0 4-2 4',
  column: 'M4 4h4v12H4z M12 4h4v12h-4z',
  props: 'M4 6h12 M4 10h12 M4 14h12 M7 4v4 M13 8v4 M9 12v4',
  exits: 'M4 5h8 M4 10h8 M4 15h8 M14 8l3 2-3 2',
  sections: 'M3 4h14v3H3z M3 9h14v3H3z M3 14h14v3H3z',
  newform: 'M5 3h7l3 3v11H5z M12 3v3h3 M8 10h4 M8 13h4',
  newreport: 'M5 3h10v14H5z M8 7h4 M8 10h4 M8 13h2',
  png: 'M3 4h14v12H3z M3 13l4-4 3 3 3-3 4 4',
  svg: 'M7 6l-4 4 4 4 M13 6l4 4-4 4 M11 4l-2 12',
  json: 'M4 3h10l2 2v12H4z M7 3v4h6V3 M7 17v-5h6v5',
  import: 'M10 3v9 M6.5 8.5l3.5 3.5 3.5-3.5 M4 14v3h12v-3',
  reset: 'M4 10a6 6 0 106-6 M4 4v4h4',
  undo: 'M7 5L3 9l4 4 M3 9h9a4 4 0 010 8H8',
  redo: 'M13 5l4 4-4 4 M17 9H8a4 4 0 000 8h4',
  cut: 'M6 4l8 12 M14 4L6 16 M4.5 16a1.5 1.5 0 103 0 1.5 1.5 0 00-3 0 M12.5 16a1.5 1.5 0 103 0 1.5 1.5 0 00-3 0',
  copy: 'M7 7h9v10H7z M4 13V3h9',
  paste: 'M5 4h10v13H5z M8 2h4v4H8z M8 10h4 M8 13h4',
  bold: 'M6 4h5a3 3 0 010 6H6z M6 10h6a3 3 0 010 6H6z',
  alignl: 'M3 5h14 M3 9h9 M3 13h14 M3 17h9',
  alignc: 'M3 5h14 M5.5 9h9 M3 13h14 M5.5 17h9',
  alignr: 'M3 5h14 M8 9h9 M3 13h14 M8 17h9',
  required: 'M10 3v14 M4 6l12 8 M16 6L4 14',
  readonly: 'M5 9h10v8H5z M7 9V6a3 3 0 016 0v3',
  zoomin: 'M9 3a6 6 0 100 12 6 6 0 000-12z M13.5 13.5L17 17 M9 6v6 M6 9h6',
  zoomout: 'M9 3a6 6 0 100 12 6 6 0 000-12z M13.5 13.5L17 17 M6 9h6',
  fit: 'M3 7V3h4 M13 3h4v4 M17 13v4h-4 M7 17H3v-4',
  sample: 'M4 5h12 M4 9h12 M4 13h8 M4 17h5',
  labels: 'M3 6h6v8H3z M12 7h5 M12 10h5 M12 13h5',
  ruler: 'M2 7h16v6H2z M5 7v3 M8 7v2 M11 7v3 M14 7v2',
  look1: 'M3 4h14v12H3z M3 8h14',
  look2: 'M10 17c-4-3-6-6-6-9a6 6 0 0112 0c0 3-2 6-6 9z',
  look3: 'M3 4h14v12H3z M6 7h8 M6 10h8 M6 13h5',
  screen: 'M2 4h16v12H2z M2 7h16 M5 10h3v4H5z',
  maximize: 'M3 3h5 M3 3v5 M3 3l5 5 M17 17h-5 M17 17v-5 M17 17l-5-5',
  restore: 'M8 3v5H3 M12 17v-5h5 M8 8L3 3 M12 12l5 5',
};

const COLORS = {
  select: '#78909c', edit: '#1e88e5', date: '#e53935', dropdown: '#8e24aa', checkbox: '#43a047', radio: '#00897b',
  static: '#a1887f', text: '#a1887f', button: '#fb8c00', group: '#5e35b1', grid: '#3949ab',
  data: '#1e88e5', line: '#78909c', box: '#d81b60', var: '#00acc1', column: '#43a047',
  props: '#1e88e5', exits: '#fb8c00', sections: '#8e24aa',
  newform: '#1e88e5', newreport: '#8e24aa', png: '#43a047', svg: '#fb8c00', json: '#3949ab', import: '#00897b', reset: '#e53935',
  undo: '#1e88e5', redo: '#1e88e5', cut: '#e53935', copy: '#3949ab', paste: '#fb8c00', bold: '#b0bec5',
  alignl: '#00acc1', alignc: '#00acc1', alignr: '#00acc1', required: '#e53935', readonly: '#8e24aa',
  zoomin: '#43a047', zoomout: '#e53935', fit: '#1e88e5', sample: '#fb8c00', labels: '#8e24aa', ruler: '#00897b', screen: '#00897b', look1: '#1e88e5', look2: '#e5533d', look3: '#8e24aa', maximize: '#1e88e5', restore: '#1e88e5',
};

export function ToolIcon({ name }) {
  const c = COLORS[name] || '#1e88e5';
  return (
    <svg viewBox="0 0 20 20" width="22" height="22" fill={c} fillOpacity="0.16" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ color: c }}>
      <path d={PATHS[name] || PATHS.box} />
    </svg>
  );
}

/* A property sheet. Floating (stays open while you edit) or modal with OK and Cancel, like Form Design Aid. */
export function Dialog({ title, onClose, modal, classic, wide, onOk, onCancel, children }) {
  const [pos, setPos] = useState(() => {
    const w = Math.min(400, window.innerWidth - 24), h = Math.min(430, window.innerHeight - 40);
    return { width: w, left: Math.max(12, (window.innerWidth - w) / 2), top: Math.max(12, (window.innerHeight - h) / 2) };
  });
  const ref = useRef(null);
  const drag = useRef(null);
  const close = modal ? onCancel : onClose;

  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (ref.current && !ref.current.contains(document.activeElement)) ref.current.focus();
    const k = (e) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const down = (e) => {
    if (modal || e.target.closest('button')) return;
    const r = ref.current.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    const mv = (ev) => {
      if (!drag.current) return;
      const w = ref.current.offsetWidth;
      setPos((p) => ({ ...p, left: Math.min(Math.max(0, ev.clientX - drag.current.dx), window.innerWidth - Math.min(w, 120)), top: Math.min(Math.max(0, ev.clientY - drag.current.dy), window.innerHeight - 48) }));
    };
    const up = () => { drag.current = null; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  const keyOk = (e) => { if (modal && e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); onOk(); } };

  const box = (
    <div className={`dz-dlg${modal ? ' modal' : ''}${classic ? ' sheet' : ''}${wide ? ' wide' : ''}`} role="dialog" aria-modal={modal ? 'true' : undefined} aria-label={title} tabIndex={-1} ref={ref} style={modal ? undefined : pos} onKeyDown={keyOk}>
      <div className="dz-dlg-head" onPointerDown={down}>
        <span>{title}</span>
        <button type="button" className="dz-mini" aria-label={`Close ${title}`} onClick={close}>×</button>
      </div>
      <div className="dz-dlg-body">{children}</div>
      {modal && (
        <div className="dz-dlg-foot">
          <button type="button" className="btn primary" id="dz-ok" onClick={onOk}>OK</button>
          <button type="button" className="btn ghost" id="dz-cancel" onClick={onCancel}>Cancel</button>
        </div>
      )}
    </div>
  );
  return modal ? <div className="dz-modal-back">{box}</div> : box;
}

/* Right-click menu. items: { label, onClick, checked, danger, disabled } or { sep: true }. */
export function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    setPos({ left: Math.max(4, Math.min(x, window.innerWidth - el.offsetWidth - 4)), top: Math.max(4, Math.min(y, window.innerHeight - el.offsetHeight - 4)) });
    const first = el.querySelector('button:not([disabled])'); if (first) first.focus();
  }, [x, y]);

  useEffect(() => {
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    window.addEventListener('pointerdown', away, true);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => { window.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', key); window.removeEventListener('resize', onClose); window.removeEventListener('scroll', onClose, true); };
  }, [onClose]);

  const nav = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const b = [...ref.current.querySelectorAll('button:not([disabled])')];
    const i = b.indexOf(document.activeElement);
    b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus();
  };

  return (
    <div className="dz-menu" role="menu" ref={ref} style={pos} onKeyDown={nav} onContextMenu={(e) => e.preventDefault()}>
      {items.map((it, i) => (it.sep
        ? <hr key={i} />
        : (
          <button key={i} type="button" role={it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'} aria-checked={it.checked} disabled={it.disabled}
            className={it.danger ? 'danger' : ''} onClick={() => { onClose(); it.onClick(); }}>
            <span className="dz-tick" aria-hidden="true">{it.checked ? '✓' : ''}</span>{it.label}
          </button>
        )))}
    </div>
  );
}
