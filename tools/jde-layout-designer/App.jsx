import { useCallback, useEffect, useRef, useState } from 'react';
import ToolPage from '../_shared/ToolPage.jsx';
import { THEME_LIST, THEMES } from './themes.js';
import { ToolIcon, Dialog, ContextMenu } from './ui.jsx';
import FormCanvas, { formMetrics, iconFor, MiniIcon } from './FormCanvas.jsx';
import ReportCanvas, { reportMetrics } from './ReportCanvas.jsx';
import { svgToString, svgToPng, download, fileSafe, readDesign } from './io.js';
import {
  COL, ROW, PADX, ROWH, MARGIN, ELEMENT_TYPES, FORM_TYPES, FORM_TYPE_NAMES, TOOLBAR_PRESETS, GRID_TOOLS, REPORT_TEMPLATE_NAMES, SECTION_TYPES, SECTION_INFO, VARS,
  newForm, newReport, allElements, findEl, patchEl, removeEl, moveToSection, pageMetrics, gridHeight,
} from './model.js';

const STORE = 'jde-layout-designer-v1';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (s && s.form && s.report) return s;
  } catch (e) { /* ignore */ }
  return { mode: 'form', form: newForm('Find/Browse'), report: newReport('Columnar listing') };
}

/* ---------- small form pieces ---------- */
function Num({ id, label, value, min = 0, max = 200, onChange }) {
  const bump = (d) => onChange(clamp(value + d, min, max));
  return (
    <label className="dz-num">{label}
      <span className="dz-step">
        <button type="button" tabIndex={-1} aria-label={`Decrease ${label}`} onClick={() => bump(-1)} disabled={value <= min}>−</button>
        <input id={id} type="number" inputMode="numeric" min={min} max={max} value={value}
          onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) onChange(clamp(n, min, max)); }} />
        <button type="button" tabIndex={-1} aria-label={`Increase ${label}`} onClick={() => bump(1)} disabled={value >= max}>+</button>
      </span>
    </label>
  );
}
function Txt({ id, label, value, onChange, hint }) {
  return (
    <label>{label}
      <input id={id} value={value} autoComplete="off" spellCheck={false} onChange={(e) => onChange(e.target.value)} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Chk({ id, label, checked, onChange }) {
  return <label className="check dz-tg"><input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span className="dz-sw" aria-hidden="true" /><span>{label}</span></label>;
}
function PTabs({ id, label, tabs, value, onChange }) {
  return (
    <div className="dz-ptabs" role="tablist" aria-label={label}>
      {tabs.map(([k, n]) => (
        <button key={k} type="button" role="tab" id={`${id}-${k}`} aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 3h10l2 2v8H2z" fill="#f5e04b" stroke="#8a7a10"/><path d="M4 7h8M4 9.5h8" stroke="#8a7a10"/></svg>{n}
        </button>
      ))}
    </div>
  );
}
function Seg({ id, label, value, options, onChange }) {
  return (
    <div className="dz-seg" role="radiogroup" aria-label={label}>
      <span className="dz-seg-l">{label}</span>
      <div className="dz-seg-b">
        {options.map(([v, n]) => <button key={v} type="button" role="radio" id={`${id}-${v}`} aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{n}</button>)}
      </div>
    </div>
  );
}
function Card({ title, children }) {
  return <section className="dz-card"><h4>{title}</h4><div className="dz-card-b">{children}</div></section>;
}
function Pick({ id, label, value, onChange, options }) {
  return (
    <label>{label}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
      </select>
    </label>
  );
}

function ListEditor({ id, title, items, onChange, presets, sep }) {
  const set = (i, v) => onChange(items.map((x, j) => (j === i ? v : x)));
  const swap = (i, d) => { const j = i + d; if (j < 0 || j >= items.length) return; const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (
    <fieldset className="dz-list">
      <legend>{title}</legend>
      {items.length === 0 && <p className="dz-empty">None.</p>}
      {items.map((t, i) => (
        <div className="dz-li" key={i}>
          <input aria-label={`${title} ${i + 1}`} value={t} onChange={(e) => set(i, e.target.value)} />
          <button type="button" className="dz-mini" aria-label={`Move ${t} up`} onClick={() => swap(i, -1)} disabled={i === 0}>↑</button>
          <button type="button" className="dz-mini" aria-label={`Move ${t} down`} onClick={() => swap(i, 1)} disabled={i === items.length - 1}>↓</button>
          <button type="button" className="dz-mini" aria-label={`Remove ${t}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      <div className="dz-chips">
        {presets
          ? presets.filter((p) => !items.includes(p)).map((p) => <button key={p} type="button" className="dz-chip" onClick={() => onChange([...items, p])}>+ {p}</button>)
          : <button type="button" className="dz-chip" id={`${id}-add`} onClick={() => onChange([...items, 'New item'])}>+ Add item</button>}
        {sep && <button type="button" className="dz-chip" onClick={() => onChange([...items, '-'])}>+ Separator</button>}
      </div>
    </fieldset>
  );
}

const EX_TABS = [['toolbar', 'Toolbar', 'Buttons across the top of the form'], ['formExit', 'Form exits', 'Menu acting on the whole form'], ['rowExit', 'Row exits', 'Menu acting on the selected grid row']];

function ExitsEditor({ doc, setDoc, tabs = EX_TABS, fixed, noSep }) {
  const [tab, setTab] = useState(fixed || tabs[0][0]);
  const [draft, setDraft] = useState('');
  const [over, setOver] = useState(null);
  const dragI = useRef(null);
  const items = doc[tab] || [];
  const isTb = tab === 'toolbar';
  const put = (v) => setDoc({ [tab]: v });
  const move = (from, to) => { if (from == null || to == null || from === to || to < 0 || to >= items.length) return; const n = [...items]; const [m] = n.splice(from, 1); n.splice(to, 0, m); put(n); };
  const add = (t) => { const v = String(t).trim(); if (v) { put([...items, v]); setDraft(''); } };
  const info = tabs.find((x) => x[0] === tab);
  return (
    <div className="dz-ex">
      {!fixed && <div className="dz-ex-tabs" role="tablist" aria-label="What to edit">
        {tabs.map(([k, n]) => (
          <button key={k} type="button" role="tab" id={`dz-extab-${k}`} aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setDraft(''); }}>
            {n}<span className="dz-count">{(doc[k] || []).length}</span>
          </button>
        ))}
      </div>}
      <p className="dz-ex-sub">{info[2]}. Drag a row, or use the arrows, to reorder.</p>
      <ul className="dz-ex-list" aria-label={info[1]}>
        {items.length === 0 && <li className="dz-ex-empty">Nothing here yet. Add one below.</li>}
        {items.map((t, i) => (
          <li key={i} className={`dz-ex-row${over === i ? ' over' : ''}${t === '-' ? ' sepr' : ''}`} draggable
            onDragStart={() => { dragI.current = i; }} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); move(dragI.current, i); setOver(null); dragI.current = null; }} onDragEnd={() => setOver(null)}>
            <span className="dz-grip" aria-hidden="true">⠿</span>
            {isTb ? <span className="dz-ex-ic"><MiniIcon k={iconFor(t)} /></span> : <span className="dz-ex-ic dim">{t === '-' ? '—' : '•'}</span>}
            {t === '@form' ? <span className="dz-ex-sep">This form (shows the form title, highlighted)</span>
              : t === '-' && !isTb
              ? <span className="dz-ex-sep">Separator line</span>
              : <input aria-label={`${info[1]} ${i + 1}`} value={t} onChange={(e) => put(items.map((x, j) => (j === i ? e.target.value : x)))} />}
            <button type="button" className="dz-mini" aria-label={`Move ${t} up`} onClick={() => move(i, i - 1)} disabled={i === 0}>↑</button>
            <button type="button" className="dz-mini" aria-label={`Move ${t} down`} onClick={() => move(i, i + 1)} disabled={i === items.length - 1}>↓</button>
            <button type="button" className="dz-mini dz-del" aria-label={`Remove ${t}`} onClick={() => put(items.filter((_, j) => j !== i))}>×</button>
          </li>
        ))}
      </ul>
      {isTb ? (
        <div>
          <h4 className="dz-ex-h">Add a button</h4>
          <div className="dz-ex-tiles">
            {TOOLBAR_PRESETS.map((p) => (
              <button key={p} type="button" className="dz-ex-tile" onClick={() => add(p)} title={`Add ${p}`}><MiniIcon k={iconFor(p)} /><span>{p}</span></button>
            ))}
          </div>
        </div>
      ) : (
        <div className="dz-ex-add">
          <input id="dz-ex-new" aria-label="New menu item" placeholder="New menu item, then press Enter" value={draft} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add(draft); } }} />
          <button type="button" className="btn primary" onClick={() => add(draft)} disabled={!draft.trim()}>Add</button>
          {!noSep && <button type="button" className="btn ghost" onClick={() => add('-')}>Add separator</button>}
        </div>
      )}
    </div>
  );
}

const PAGE_TABS = [['account', 'User'], ['navFav', 'Favorites', 'Shortcuts in the Favorites panel'], ['navApps', 'Open applications', 'Applications in the Open Applications panel. The row marked "This form" shows this form'], ['navRep', 'Recent reports', 'Items in the Recent Reports panel']];

function PageEditor({ doc, setDoc }) {
  const [tab, setTab] = useState('account');
  return (
    <div className="dz-ex">
      <div className="dz-ex-tabs" role="tablist" aria-label="Banner and navigator">
        {PAGE_TABS.map(([k, n]) => (
          <button key={k} type="button" role="tab" id={`dz-pgtab-${k}`} aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {n}{k !== 'account' && <span className="dz-count">{(doc[k] || []).length}</span>}
          </button>
        ))}
      </div>
      {tab === 'account' ? (
        <div className="dz-pane">
          <Card title="Shown in the banner">
            <Txt id="pg-user" label="User name (12 characters show)" value={doc.userName || ''} onChange={(v) => setDoc({ userName: v })} />
            <Txt id="pg-env" label="Environment (16 characters show)" value={doc.env || ''} hint="For example [JPD920]. It appears under the user name." onChange={(v) => setDoc({ env: v })} />
          </Card>
        </div>
      ) : <ExitsEditor key={tab} doc={doc} setDoc={setDoc} tabs={PAGE_TABS.filter((x) => x[0] === tab)} fixed={tab} noSep />}
    </div>
  );
}

export default function App() {
  const init = useRef(null);
  if (!init.current) init.current = load();
  const [docs, setDocs] = useState({ form: init.current.form, report: init.current.report });
  const [mode, setMode] = useState(init.current.mode === 'report' ? 'report' : 'form');
  const docsRef = useRef(docs); docsRef.current = docs;
  const modeRef = useRef(mode); modeRef.current = mode;
  const hist = useRef({ past: [], future: [] });

  const [sel, setSel] = useState(null);
  const [selSec, setSelSec] = useState(null);
  const [selCol, setSelCol] = useState(0);
  const [dlg, setDlg] = useState(null);
  const [gridTab, setGridTab] = useState('cols');
  const [propTab, setPropTab] = useState('general');
  const [tool, setTool] = useState('select');
  const [menu, setMenu] = useState(null);
  const [tbPos, setTbPos] = useState(null);
  const [rtab, setRtab] = useState('design');
  const [clip, setClip] = useState(null);
  const [maxed, setMaxed] = useState(false);
  const snap = useRef(null);
  useEffect(() => {
    if (dlg) { if (!snap.current) snap.current = { docs: docsRef.current, past: hist.current.past.length }; } else snap.current = null;
  }, [dlg]);
  const cancelDlg = () => {
    const s = snap.current;
    if (s) { docsRef.current = s.docs; setDocs(s.docs); hist.current.past.length = Math.min(hist.current.past.length, s.past); hist.current.future = []; setSel(null); }
    setDlg(null);
  };
  const tbRef = useRef(null);
  const tbDown = (e) => {
    if (e.target.closest('button') || !tbRef.current) return;
    const r = tbRef.current.getBoundingClientRect();
    const dx = e.clientX - r.left; const dy = e.clientY - r.top;
    const mv = (ev) => { const w = tbRef.current ? tbRef.current.offsetWidth : 200; setTbPos({ left: Math.min(Math.max(0, ev.clientX - dx), window.innerWidth - 80), top: Math.min(Math.max(0, ev.clientY - dy), window.innerHeight - 48), width: tbPos ? undefined : Math.min(236, window.innerWidth - 16) }); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const [zoom, setZoom] = useState(null);
  const [sample, setSample] = useState(false);
  const [showSections, setShowSections] = useState(true);
  const [showRuler, setShowRuler] = useState(true);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrapW, setWrapW] = useState(900);
  const [wrapH, setWrapH] = useState(600);

  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const fileRef = useRef(null);

  const doc = docs[mode];
  const secs = doc.sections || [];

  /* ---- keep a copy in this browser only ---- */
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify({ mode, form: docs.form, report: docs.report })); } catch (e) { /* ignore */ }
  }, [docs, mode]);

  useEffect(() => {
    const el = wrapRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => { setWrapW(el.clientWidth); setWrapH(el.clientHeight); });
    ro.observe(el); setWrapW(el.clientWidth); setWrapH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  /* ---- changing the design, with undo ---- */
  const apply = useCallback((fn, push = true) => {
    const d = docsRef.current; const m = modeRef.current;
    const next = { ...d, [m]: fn(d[m]) };
    if (push) { hist.current.past.push(d); if (hist.current.past.length > 80) hist.current.past.shift(); hist.current.future = []; }
    docsRef.current = next; setDocs(next);
  }, []);
  const undo = () => { const h = hist.current; if (!h.past.length) return; h.future.push(docsRef.current); const p = h.past.pop(); docsRef.current = p; setDocs(p); setSel(null); };
  const redo = () => { const h = hist.current; if (!h.future.length) return; h.past.push(docsRef.current); const n = h.future.pop(); docsRef.current = n; setDocs(n); setSel(null); };

  const patch = (id, p) => apply((d) => patchEl(d, id, p));
  const setDoc = (p) => apply((d) => ({ ...d, ...p }));

  /* ---- selection ---- */
  const select = (id, secId) => {
    setSel(id);
    if (id) { if (mode === 'report') setSelSec(secId || (findEl(doc, id) || {}).section || null); }
    else if (mode === 'form') setSelCol(0);
  };
  const selectSec = (sid) => { setSelSec(sid); if (sid) setSel(null); };
  const pickCol = (i) => { setSel('grid'); setSelCol(i); };
  const switchMode = (m) => { setMode(m); setSel(null); setSelSec(null); setDlg(null); setTool('select'); setMenu(null); setZoom(null); setStatus(''); };
  const openProps = (id, secId) => {
    if (id) {
      setSel(id);
      if (id === 'grid') { setDlg('grid'); return; }
      if (id === 'page') { setDlg('page'); return; }
      if (modeRef.current === 'report') setSelSec((findEl(docsRef.current.report, id) || {}).section || null);
    } else if (secId) { setSel(null); setSelSec(secId); }
    setDlg('props');
  };
  const openMenu = (e, id, secId, col) => {
    e.preventDefault(); e.stopPropagation();
    setTool('select');
    if (id) { setSel(id); if (col != null) setSelCol(col); if (modeRef.current === 'report') setSelSec((findEl(docsRef.current.report, id) || {}).section || null); }
    else if (secId) { setSel(null); setSelSec(secId); }
    setMenu({ x: e.clientX, y: e.clientY, id, secId, col });
  };

  /* ---- dragging ---- */
  const dragRef = useRef(null);
  const moveRef = useRef(null);
  moveRef.current = (ev) => {
    const d = dragRef.current; if (!d) return;
    const du = Math.round((ev.clientX - d.sx) / d.scale / d.ux);
    const dv = Math.round((ev.clientY - d.sy) / d.scale / d.uy);
    const key = `${du},${dv}`;
    if (key === d.last) return;
    d.last = key;
    const o = d.orig;
    const first = !d.pushed; d.pushed = true;
    const m = modeRef.current;
    let p;
    if (d.kind === 'move') p = { x: Math.max(0, o.x + du), y: Math.max(0, o.y + dv) };
    else if (d.kind === 'resize') p = { w: Math.max(1, o.w + du) };
    else if (d.kind === 'resizeBoth') p = { w: Math.max(2, o.w + du), h: Math.max(1, (o.h || 1) + dv) };
    else if (d.kind === 'formh') {
      apply((x) => ({ ...x, minRows: clamp(o.rows + dv, 0, 80) }), first);
      return;
    } else if (d.kind === 'formw') {
      apply((x) => ({ ...x, cols: clamp(o.cols + du, 30, 120) }), first);
      return;
    } else if (d.kind === 'col') {
      apply((x) => ({ ...x, grid: { ...x.grid, columns: x.grid.columns.map((c, i) => (i === d.idx ? { ...c, w: Math.max(2, d.colW + du) } : c)) } }), first);
      return;
    }
    if (m === 'report') {
      const cur = findEl(docsRef.current.report, d.id);
      const sec = cur && docsRef.current.report.sections.find((s) => s.id === cur.section);
      if (sec && p.y !== undefined) p.y = Math.min(p.y, sec.rows - 1);
    }
    apply((x) => patchEl(x, d.id, p), first);
  };
  const startDrag = (e, kind, id, meta) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const svg = svgRef.current; if (!svg) return;
    const vb = svg.viewBox.baseVal;
    const scale = svg.getBoundingClientRect().width / vb.width;
    const cur = docsRef.current[modeRef.current];
    const orig = id === 'grid' ? cur.grid : id === 'form' ? { cols: cur.cols, rows: Math.max(6, Math.round((formMetrics(cur).Hf - 30 - formMetrics(cur).bodyY) / ROW)) } : findEl(cur, id);
    if (!orig) return;
    dragRef.current = { kind, id, ux: meta.ux, uy: meta.uy, idx: meta.idx, colW: kind === 'col' ? cur.grid.columns[meta.idx].w : 0, sx: e.clientX, sy: e.clientY, scale, orig: { ...orig }, pushed: false, last: '0,0' };
    const mv = (ev) => moveRef.current(ev);
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); dragRef.current = null; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    if (kind === 'move' && id !== 'grid') setSel(id);
    if (kind === 'formw') setStatus('Drag the green bar to change the form width.');
    if (kind === 'formh') setStatus('Drag the green bar to change the form height.');
  };

  const onKey = (e, id) => {
    const k = e.key;
    const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
    const dy = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
    if (dx || dy) {
      e.preventDefault();
      const cur = id === 'grid' ? doc.grid : findEl(doc, id);
      let ny = Math.max(0, cur.y + dy);
      if (mode === 'report') { const sec = secs.find((s) => s.id === cur.section); if (sec) ny = Math.min(ny, sec.rows - 1); }
      patch(id, { x: Math.max(0, cur.x + dx), y: ny });
      setSel(id);
    } else if ((k === 'Delete' || k === 'Backspace') && id !== 'grid') {
      e.preventDefault(); apply((d) => removeEl(d, id)); setSel(null); setStatus('Element removed. Use Undo to bring it back.');
    } else if (k === 'ContextMenu' || (k === 'F10' && e.shiftKey)) {
      const r = e.currentTarget.getBoundingClientRect();
      openMenu({ preventDefault() {}, stopPropagation() {}, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }, id);
    } else if (k === 'F2') { e.preventDefault(); openProps(id); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); select(id); }
    else if (k === 'Escape') setSel(null);
  };

  /* ---- adding things ---- */
  const nid = (d) => d.nid;
  const addFormEl = (type, at) => {
    apply((d) => {
      const base = { form: { edit: { label: 'New Field', w: 14 }, date: { label: 'New Date', w: 12, value: '01/15/2026' }, dropdown: { label: 'New List', w: 14, value: 'Choose' }, checkbox: { label: 'New Option', w: 20 }, radio: { label: 'New Choice', w: 20 }, static: { label: 'Text', w: 20 }, button: { label: 'Button', w: 10 }, group: { label: 'Group', w: 40, h: 4 } }[type] };
      const rows = d.elements.filter((e) => e.type !== 'group').map((e) => e.y + 1);
      let y = rows.length ? Math.max(...rows) : 0;
      if (type === 'group') y = d.elements.length ? Math.max(0, y) : 0;
      if (at) y = at.y;
      const e = { id: 'e' + nid(d), type, label: '', alias: '', x: at ? at.x : 0, y, lw: 14, w: 14, h: 4, req: false, ro: false, va: false, value: '', checked: false, bold: false, ...base.form || {} };
      setSel(e.id);
      const grid = !at && d.grid && d.grid.on && y >= d.grid.y ? { ...d.grid, y: y + 1 } : d.grid;
      return { ...d, nid: d.nid + 1, elements: [...d.elements, e], grid };
    });
  };
  const toggleGrid = (at) => apply((d) => {
    if (d.grid) return { ...d, grid: { ...d.grid, on: at ? true : !d.grid.on, ...(at ? { x: at.x, y: at.y } : {}) } };
    const rows = d.elements.filter((e) => e.type !== 'group').map((e) => e.y + 1);
    return { ...d, grid: { on: true, x: at ? at.x : 0, y: at ? at.y : (rows.length ? Math.max(...rows) + 1 : 0), rows: 5, qbe: false, rowHeaders: true, footer: false, tools: ['customize', 'export', 'import'], columns: [{ title: 'Column 1', w: 16, align: 'left', sample: 'Value #' }, { title: 'Column 2', w: 24, align: 'left', sample: 'Value #' }] } };
  });
  const setGrid = (p) => apply((d) => ({ ...d, grid: { ...d.grid, ...p } }));
  const setCol = (i, p) => apply((d) => ({ ...d, grid: { ...d.grid, columns: d.grid.columns.map((c, j) => (j === i ? { ...c, ...p } : c)) } }));
  const addCol = () => { apply((d) => ({ ...d, grid: { ...d.grid, columns: [...d.grid.columns, { title: `Column ${d.grid.columns.length + 1}`, w: 14, align: 'left', sample: 'Value #' }] } })); setSelCol(doc.grid.columns.length); };
  const delCol = (i) => { if (doc.grid.columns.length < 2) return; apply((d) => ({ ...d, grid: { ...d.grid, columns: d.grid.columns.filter((_, j) => j !== i) } })); setSelCol(0); };
  const moveCol = (i, dir) => {
    const j = i + dir; if (j < 0 || j >= doc.grid.columns.length) return;
    apply((d) => { const c = [...d.grid.columns]; [c[i], c[j]] = [c[j], c[i]]; return { ...d, grid: { ...d.grid, columns: c } }; }); setSelCol(j);
  };

  const [dragCol, setDragCol] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const dropCol = (to) => {
    const from = dragCol; setDragCol(null); setOverCol(null);
    if (from === null || from === to) return;
    apply((d) => { const c = [...d.grid.columns]; const [m] = c.splice(from, 1); c.splice(to, 0, m); return { ...d, grid: { ...d.grid, columns: c } }; });
    setSelCol(to);
  };

  const addReportEl = (type, secId, extra = {}) => {
    apply((d) => {
      const sid = secId || selSec || 'detail';
      const sec = d.sections.find((s) => s.id === sid);
      if (!sec || !sec.on) { setStatus('Turn that section on first (Sections tab).'); return d; }
      const used = sec.elements.filter((e) => e.type !== 'box').map((e) => e.y);
      const e = { id: 'r' + d.nid, type, label: type === 'text' ? 'Text' : '', alias: type === 'data' ? 'DATA' : '', x: 0, y: used.length ? Math.min(Math.max(...used), sec.rows - 1) : 0, w: type === 'line' ? 40 : 12, h: type === 'box' ? 2 : 1, align: 'left', bold: false, sample: type === 'data' ? 'Value #' : '', var: 'page', link: '', ...extra };
      setSel(e.id); setSelSec(sid);
      return { ...d, nid: d.nid + 1, sections: d.sections.map((s) => (s.id === sid ? { ...s, elements: [...s.elements, e] } : s)) };
    });
  };
  const addColumn = () => {
    apply((d) => {
      const det = d.sections.find((s) => s.id === 'detail');
      const ph = d.sections.find((s) => s.id === 'pageHeader');
      if (!det || !ph) return d;
      const cols = pageMetrics(d).cols;
      const dataEls = det.elements.filter((e) => e.type === 'data');
      let next = dataEls.length ? Math.max(...dataEls.map((e) => e.x + e.w)) + 2 : 0;
      let w = 14;
      if (next + 6 > cols) { w = 10; next = Math.max(0, cols - w); setStatus('The page is full, so the new column overlaps the last one. Narrow the other columns to make room.'); }
      else w = Math.min(14, cols - next);
      const link = 'c' + d.nid;
      const n = dataEls.length + 1;
      const head = { id: 'r' + d.nid, type: 'text', label: `Column ${n}`, alias: '', x: next, y: Math.max(0, ph.rows - 2), w, h: 1, align: 'left', bold: true, sample: '', var: 'page', link };
      const data = { id: 'r' + (d.nid + 1), type: 'data', label: '', alias: `COL${n}`, x: next, y: 0, w, h: 1, align: 'left', bold: false, sample: `Value #`, var: 'page', link };
      setSel(data.id); setSelSec('detail');
      return { ...d, nid: d.nid + 2, sections: d.sections.map((s) => (s.id === 'pageHeader' ? { ...s, on: true, elements: [...s.elements, head] } : s.id === 'detail' ? { ...s, on: true, elements: [...s.elements, data] } : s)) };
    });
  };
  const setSection = (sid, p) => apply((d) => ({ ...d, sections: d.sections.map((s) => (s.id === sid ? { ...s, ...p } : s)) }));

  const duplicate = () => {
    const cur = findEl(doc, sel); if (!cur) return;
    apply((d) => {
      const { section, ...rest } = cur;
      const copy = { ...rest, id: (d.kind === 'form' ? 'e' : 'r') + d.nid, x: rest.x + 2, y: rest.y + (d.kind === 'form' ? 1 : 0), link: '' };
      setSel(copy.id);
      if (d.kind === 'form') return { ...d, nid: d.nid + 1, elements: [...d.elements, copy] };
      return { ...d, nid: d.nid + 1, sections: d.sections.map((s) => (s.id === section ? { ...s, elements: [...s.elements, copy] } : s)) };
    });
  };
  const remove = () => { if (!sel || sel === 'grid') return; apply((d) => removeEl(d, sel)); setSel(null); setStatus('Element removed. Use Undo to bring it back.'); };

  /* ---- export / import ---- */
  const canvas = () => { const el = svgRef.current; if (!el) return null; return svgToString(el, doc); };
  const baseName = () => fileSafe(mode === 'form' ? (doc.formId || doc.title) : (doc.reportId || doc.title));
  const exportPng = async () => {
    setBusy(true); setStatus('Creating PNG…');
    try { const s = canvas(); const blob = await svgToPng(s.text, s.width, s.height, doc, 2); download(blob, `${baseName()}.png`); setStatus('PNG saved. It has your design inside, so you can import it later to keep editing.'); }
    catch (e) { setStatus(e.message || 'Could not create the PNG.'); }
    setBusy(false);
  };
  const exportSvg = () => { const s = canvas(); download(new Blob([s.text], { type: 'image/svg+xml' }), `${baseName()}.svg`); setStatus('SVG saved. It has your design inside too.'); };
  const exportJson = () => { download(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }), `${baseName()}.json`); setStatus('Design file saved.'); };
  const onImport = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const d = await readDesign(f);
      const m = d.kind;
      const cur = docsRef.current;
      hist.current.past.push(cur); hist.current.future = [];
      const next = { ...cur, [m]: d }; docsRef.current = next; setDocs(next);
      setMode(m); setSel(null); setSelSec(null); setDlg(null); setZoom(null);
      setStatus(`Imported "${d.title || f.name}" as a ${m} layout.`);
    } catch (err) { setStatus(err.message || 'Could not read that file.'); }
  };
  const resetAll = () => {
    if (!window.confirm('Start over with a fresh starter layout? You can use Undo to come back.')) return;
    apply((d) => (d.kind === 'form' ? newForm(d.formType) : newReport(d.template)));
    setSel(null); setSelSec(null);
  };

  /* ---- zoom ---- */
  const vb = mode === 'form' ? formMetrics(doc) : reportMetrics(doc, sample, showSections, showRuler);
  const fit = clamp((wrapW - 4) / vb.W, 0.25, 1.5);
  const fitMax = Math.max(0.25, Math.min((wrapW - 4) / vb.W, (wrapH - 4) / vb.H, 4));
  const scale = zoom || (maxed ? fitMax : Math.min(1, fit));
  const step = (d) => setZoom(clamp(Math.round((scale + d) * 100) / 100, 0.25, 2.5));

  /* ---- selected things ---- */
  const cur = sel && sel !== 'grid' ? findEl(doc, sel) : null;
  const list = allElements(doc);
  const label = (e) => `${e.type}: ${e.label || e.alias || e.value || (e.type === 'var' ? e.var : '') || '(no text)'}`;

  /* ---------- panels ---------- */
  const formSetup = (
    <div className="dz-pane">
      <Pick id="dz-type" label="Form type" value={doc.formType} options={FORM_TYPE_NAMES}
        onChange={(v) => { apply((d) => newForm(v, { formId: d.formId, appId: d.appId, showId: d.showId, showMenus: d.showMenus, shell: d.shell, theme: d.theme })); setSel(null); setStatus(`Switched to ${v}. Use Undo to go back.`); }} />
      <p className="dz-note">{(FORM_TYPES[doc.formType] || {}).desc} Choosing a type loads its starter layout.</p>
      <Txt id="dz-title" label="Form title" value={doc.title} onChange={(v) => setDoc({ title: v })} />
      <div className="dz-two">
        <Txt id="dz-app" label="Application" value={doc.appId} onChange={(v) => setDoc({ appId: v })} />
        <Txt id="dz-form" label="Form" value={doc.formId} onChange={(v) => setDoc({ formId: v })} />
      </div>
      <Num id="dz-cols" label="Form width (columns)" value={doc.cols} min={30} max={120} onChange={(v) => setDoc({ cols: v })} />
      <Num id="dz-minrows" label="Minimum form height (rows)" value={doc.minRows || 0} min={0} max={80} onChange={(v) => setDoc({ minRows: v })} />
      <Chk id="dz-showid" label="Show application and form ID" checked={doc.showId} onChange={(v) => setDoc({ showId: v })} />
      <Chk id="dz-shell" label="Show the whole EnterpriseOne screen around the form" checked={doc.shell !== false} onChange={(v) => setDoc({ shell: v })} />
      <Chk id="dz-showmenus" label="Show Form and Row exit menus beside the form" checked={doc.showMenus} onChange={(v) => setDoc({ showMenus: v })} />
    </div>
  );
  const formExits = <ExitsEditor doc={doc} setDoc={setDoc} />;
  const pageEdit = <PageEditor doc={doc} setDoc={setDoc} />;
  const formGrid = doc.grid && doc.grid.on ? (
    <div className="dz-pane">
      <PTabs id="dz-gtab" label="Grid settings" value={gridTab} onChange={setGridTab} tabs={[['cols', 'Columns'], ['size', 'Size/Pos'], ['opts', 'Options']]} />
      {gridTab === 'size' && (
          <Card title="Position and size">
            <div className="dz-two">
              <Num id="g-x" label="Column" value={doc.grid.x} onChange={(v) => setGrid({ x: v })} />
              <Num id="g-y" label="Row" value={doc.grid.y} onChange={(v) => setGrid({ y: v })} />
            </div>
            <Num id="g-rows" label="Sample rows shown" value={doc.grid.rows} min={1} max={30} onChange={(v) => setGrid({ rows: v })} />
          </Card>)}
      {gridTab === 'opts' && (<>
          <Card title="Grid features">
            <Chk id="g-qbe" label="Query by example row" checked={doc.grid.qbe} onChange={(v) => setGrid({ qbe: v })} />
            <Chk id="g-rh" label="Row selector check boxes" checked={doc.grid.rowHeaders} onChange={(v) => setGrid({ rowHeaders: v })} />
            <Chk id="g-foot" label="Record count footer" checked={doc.grid.footer} onChange={(v) => setGrid({ footer: v })} />
          </Card>
          <Card title="Grid toolbar icons">
            {GRID_TOOLS.map(([k, n]) => <Chk key={k} id={`g-tool-${k}`} label={n} checked={(doc.grid.tools || []).includes(k)}
              onChange={(v) => setGrid({ tools: GRID_TOOLS.map((x) => x[0]).filter((x) => (x === k ? v : (doc.grid.tools || []).includes(x))) })} />)}
          </Card></>)}
      {gridTab === 'cols' && (
        <>
          <div className="dz-tbl" role="table" aria-label="Grid columns">
            <div className="dz-tr dz-th" role="row">
              <span role="columnheader">Drag</span><span role="columnheader">Column name</span><span role="columnheader">Width</span><span role="columnheader">Align</span><span role="columnheader">Sample</span><span role="columnheader" className="dz-ta">Delete</span>
            </div>
            {doc.grid.columns.map((c, i) => (
              <div className={`dz-tr${dragCol === i ? ' drag' : ''}${overCol === i && dragCol !== null && dragCol !== i ? ' over' : ''}`} role="row" key={i}
                onDragOver={(e) => { if (dragCol !== null) { e.preventDefault(); setOverCol(i); } }} onDrop={(e) => { e.preventDefault(); dropCol(i); }}>
                <span className="dz-grip" draggable title="Drag to change the column order" aria-label={`Drag column ${i + 1} to reorder`}
                  onDragStart={(e) => { setDragCol(i); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(i)); } catch (x) { /* ignore */ } const r = e.currentTarget.closest('.dz-tr'); if (r && e.dataTransfer.setDragImage) e.dataTransfer.setDragImage(r, 10, 10); }}
                  onDragEnd={() => { setDragCol(null); setOverCol(null); }}>⋮⋮</span>
                <input id={`c-title-${i}`} aria-label={`Column ${i + 1} name`} value={c.title} onChange={(e) => setCol(i, { title: e.target.value })} />
                <input id={`c-w-${i}`} type="number" aria-label={`Column ${i + 1} width`} min={2} max={80} value={c.w} onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setCol(i, { w: clamp(n, 2, 80) }); }} />
                <select id={`c-align-${i}`} aria-label={`Column ${i + 1} alignment`} value={c.align} onChange={(e) => setCol(i, { align: e.target.value })}>
                  <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                </select>
                <input id={`c-sample-${i}`} aria-label={`Column ${i + 1} sample value`} title="Use # to count rows, for example ITEM-10#" value={c.sample} onChange={(e) => setCol(i, { sample: e.target.value })} />
                <span className="dz-ta">
                  <button type="button" className="dz-mini dz-del" aria-label={`Remove column ${c.title}`} onClick={() => delCol(i)} disabled={doc.grid.columns.length < 2}>×</button>
                </span>
              </div>
            ))}
          </div>
          <p className="dz-note">Drag the ⋮⋮ handle to reorder columns. In Sample, use # to count rows, for example ITEM-10#.</p>
          <button type="button" className="btn primary" id="c-add" onClick={addCol}>+ Add a column</button>
        </>)}
      <div className="dz-danger"><button type="button" className="btn ghost" onClick={() => toggleGrid()}>Remove the grid from this form</button></div>
    </div>
  ) : (
    <div className="dz-pane"><p className="dz-note">This form has no grid.</p><button type="button" className="btn primary" onClick={() => toggleGrid()}>Add a grid</button></div>
  );

  const elPicker = (
    <label>Choose an element
      <select id="dz-pick" value={sel && sel !== 'grid' ? sel : ''} onChange={(e) => { const id = e.target.value; if (!id) { setSel(null); return; } const f = findEl(doc, id); setSel(id); if (mode === 'report') setSelSec(f.section); }}>
        <option value="">None selected</option>
        {list.map((e) => <option key={e.id} value={e.id}>{label(e)}</option>)}
      </select>
    </label>
  );

  const fieldType = (c) => ['edit', 'date', 'dropdown'].includes(c.type);
  const typeName = (c) => (ELEMENT_TYPES.find((t) => t[0] === c.type) || [])[1];
  const selHead = (c, name) => (
    <div className="dz-selhead">
      <span className="dz-ex-ic"><ToolIcon name={c.type === 'static' || c.type === 'text' ? 'static' : c.type === 'data' ? 'edit' : c.type} /></span>
      <div><strong>{name}</strong><small>{c.label || c.alias || ''}</small></div>
    </div>
  );
  const optsOnFor = (c) => c && (fieldType(c) || c.type === 'checkbox' || c.type === 'radio' || c.type === 'static');
  const optsOn = optsOnFor(cur);
  const ptabs = [['general', 'General'], ['size', 'Size/Pos'], ...(optsOn ? [['opts', 'Options']] : [])];
  const pt = ptabs.some((x) => x[0] === propTab) ? propTab : 'general';
  const formSel = (
    <div className="dz-pane">
      {elPicker}
      {cur ? (
        <>
          {selHead(cur, typeName(cur))}
          <PTabs id="dz-ptab" label="Property pages" value={pt} onChange={setPropTab} tabs={ptabs} />
          {pt === 'general' && <Card title="Content">
            <Txt id="s-label" label={cur.type === 'static' ? 'Text' : 'Label'} value={cur.label} onChange={(v) => patch(cur.id, { label: v })} />
            {fieldType(cur) && <Txt id="s-value" label="Sample value" value={cur.value} onChange={(v) => patch(cur.id, { value: v })} />}
            {fieldType(cur) && <Txt id="s-alias" label="Data dictionary item" value={cur.alias} hint="For your own notes, such as AN8. It is saved with the design but not drawn." onChange={(v) => patch(cur.id, { alias: v.toUpperCase() })} />}
 </Card>}
          {pt === 'size' && <Card title="Position and size">
            <div className="dz-two">
              <Num id="s-x" label="Column" value={cur.x} onChange={(v) => patch(cur.id, { x: v })} />
              <Num id="s-y" label="Row" value={cur.y} onChange={(v) => patch(cur.id, { y: v })} />
            </div>
            <div className="dz-two">
              <Num id="s-w" label={fieldType(cur) ? 'Field width' : 'Width'} value={cur.w} min={1} max={120} onChange={(v) => patch(cur.id, { w: v })} />
              {fieldType(cur) && <Num id="s-lw" label="Label width" value={cur.lw} min={0} max={60} onChange={(v) => patch(cur.id, { lw: v })} />}
              {cur.type === 'group' && <Num id="s-h" label="Height (rows)" value={cur.h} min={1} max={60} onChange={(v) => patch(cur.id, { h: v })} />}
            </div>
          </Card>}
          {pt === 'opts' && optsOn && (
            <Card title="Options">
              {fieldType(cur) && <Chk id="s-req" label="Required (red asterisk)" checked={cur.req} onChange={(v) => patch(cur.id, { req: v })} />}
              {fieldType(cur) && <Chk id="s-ro" label="Read-only (grey field)" checked={cur.ro} onChange={(v) => patch(cur.id, { ro: v })} />}
              {cur.type === 'edit' && <Chk id="s-va" label="Visual assist button" checked={cur.va} onChange={(v) => patch(cur.id, { va: v })} />}
              {(cur.type === 'checkbox' || cur.type === 'radio') && <Chk id="s-checked" label="Selected in the preview" checked={cur.checked} onChange={(v) => patch(cur.id, { checked: v })} />}
              {cur.type === 'static' && <Chk id="s-bold" label="Bold" checked={cur.bold} onChange={(v) => patch(cur.id, { bold: v })} />}
            </Card>
          )}
          <div className="actions"><button type="button" className="btn ghost" id="s-dup" onClick={duplicate}>Duplicate</button><button type="button" className="btn ghost dz-dangerbtn" id="s-del" onClick={remove}>Remove</button></div>
        </>
      ) : <p className="dz-note">Select a control on the form, or choose one above. {doc.grid && doc.grid.on ? 'Select the grid to edit its columns.' : ''}</p>}
    </div>
  );

  /* ----- report panels ----- */
  const secsOn = doc.kind === 'report' ? doc.sections : [];
  const reportSetup = (
    <div className="dz-pane">
      <Pick id="dz-tpl" label="Starter layout" value={doc.template} options={REPORT_TEMPLATE_NAMES}
        onChange={(v) => { apply((d) => newReport(v, { paper: d.paper, orient: d.orient, cpi: d.cpi, sampleRows: d.sampleRows })); setSel(null); setSelSec(null); setStatus(`Loaded the "${v}" starter. Use Undo to go back.`); }} />
      <Txt id="dz-rtitle" label="Report title" value={doc.title} onChange={(v) => setDoc({ title: v })} />
      <div className="dz-two">
        <Txt id="dz-rid" label="Report" value={doc.reportId} onChange={(v) => setDoc({ reportId: v })} />
        <Txt id="dz-rver" label="Version" value={doc.version} onChange={(v) => setDoc({ version: v })} />
      </div>
      <div className="dz-two">
        <Pick id="dz-paper" label="Paper" value={doc.paper} options={[['letter', 'Letter'], ['a4', 'A4'], ['legal', 'Legal']]} onChange={(v) => setDoc({ paper: v })} />
        <Pick id="dz-orient" label="Orientation" value={doc.orient} options={[['portrait', 'Portrait'], ['landscape', 'Landscape']]} onChange={(v) => setDoc({ orient: v })} />
      </div>
      <Pick id="dz-cpi" label="Characters per inch" value={String(doc.cpi)} options={[['10', '10 (large)'], ['12', '12 (standard)'], ['15', '15 (compact)']]} onChange={(v) => setDoc({ cpi: Number(v) })} />
      <p className="dz-note">{`The page is ${pageMetrics(doc).cols} characters wide at ${doc.cpi} per inch. Positions and widths are counted in characters.`}</p>
      <Num id="dz-srows" label="Detail rows in the sample preview" value={doc.sampleRows} min={1} max={20} onChange={(v) => setDoc({ sampleRows: v })} />
    </div>
  );
  const reportSections = (
    <div className="dz-pane">
      <p className="dz-note">Turn sections on or off and set how many lines tall each one is. Click a section in the picture to select it.</p>
      <ul className="dz-secs">
        {SECTION_TYPES.map(([id, name]) => {
          const s = secs.find((x) => x.id === id) || { on: false, rows: 1 };
          return (
            <li key={id} className={selSec === id ? 'on' : ''}>
              <label className="check"><input type="checkbox" id={`sec-on-${id}`} checked={s.on} onChange={(e) => setSection(id, { on: e.target.checked })} /><span className="dz-dot" style={{ background: SECTION_INFO[id].fg }} />{name}</label>
              <label className="dz-rowsin">Rows<input type="number" id={`sec-rows-${id}`} min={1} max={40} value={s.rows} onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) setSection(id, { rows: clamp(n, 1, 40) }); }} /></label>
            </li>
          );
        })}
      </ul>
      {vb.over && <p className="dz-warn" role="status">The sections are taller than one page. The page has been stretched in the picture.</p>}
    </div>
  );
  const secSel = selSec ? secs.find((s) => s.id === selSec) : null;
  const reportSel = (
    <div className="dz-pane">
      {elPicker}
      {cur ? (
        <>
          {selHead(cur, `${{ text: 'Text', data: 'Data item', var: 'Variable', line: 'Line', box: 'Box' }[cur.type]}${cur.link ? ' (linked to a column)' : ''}`)}
          <Card title="Content">
          {cur.type === 'text' && <Txt id="s-label" label="Text" value={cur.label} onChange={(v) => patch(cur.id, { label: v })} />}
          {cur.type === 'data' && <Txt id="s-alias" label="Data dictionary item" value={cur.alias} hint="For example DOCO or AN8" onChange={(v) => patch(cur.id, { alias: v.toUpperCase() })} />}
          {cur.type === 'data' && <Txt id="s-sample" label="Sample value" value={cur.sample} hint="Use # to count rows" onChange={(v) => patch(cur.id, { sample: v })} />}
          {cur.type === 'var' && <Pick id="s-var" label="Variable" value={cur.var} options={VARS} onChange={(v) => patch(cur.id, { var: v })} />}
          </Card>
          <Card title="Position and size">
          <Pick id="s-sec" label="Section" value={cur.section} options={SECTION_TYPES.filter(([id]) => (secs.find((s) => s.id === id) || {}).on || id === cur.section).map(([id, n]) => [id, n])}
            onChange={(v) => { apply((d) => moveToSection(d, cur.id, v)); setSelSec(v); }} />
          <div className="dz-two">
            <Num id="s-x" label="Column" value={cur.x} max={300} onChange={(v) => patch(cur.id, { x: v })} />
            <Num id="s-y" label="Row in section" value={cur.y} max={39} onChange={(v) => patch(cur.id, { y: v })} />
          </div>
          <div className="dz-two">
            <Num id="s-w" label="Width (characters)" value={cur.w} min={1} max={300} onChange={(v) => patch(cur.id, { w: v })} />
            {cur.type === 'box' && <Num id="s-h" label="Height (rows)" value={cur.h} min={1} max={40} onChange={(v) => patch(cur.id, { h: v })} />}
          </div>
          </Card>
          {['text', 'data', 'var'].includes(cur.type) && (
            <Card title="Text style">
              <Seg id="s-align" label="Alignment" value={cur.align} options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]} onChange={(v) => patch(cur.id, { align: v })} />
              <Chk id="s-bold" label="Bold" checked={cur.bold} onChange={(v) => patch(cur.id, { bold: v })} />
            </Card>
          )}
          <div className="actions"><button type="button" className="btn ghost" id="s-dup" onClick={duplicate}>Duplicate</button><button type="button" className="btn ghost" id="s-del" onClick={remove}>Remove</button></div>
        </>
      ) : secSel ? (
        <>
          <h3>{SECTION_INFO[secSel.id].name}</h3>
          <Chk id="sec-on" label="Section is on" checked={secSel.on} onChange={(v) => setSection(secSel.id, { on: v })} />
          <Num id="sec-rows" label="Rows tall" value={secSel.rows} min={1} max={40} onChange={(v) => setSection(secSel.id, { rows: v })} />
          <p className="dz-note">{secSel.elements.length} element{secSel.elements.length === 1 ? '' : 's'} in this section.</p>
        </>
      ) : <p className="dz-note">Select an element or a section in the picture, or choose one above.</p>}
    </div>
  );

  /* ---- placing with the toolbox ---- */
  const place = (e) => {
    if (tool === 'select') return false;
    const svg = svgRef.current; if (!svg) return false;
    const r = svg.getBoundingClientRect(); const v = svg.viewBox.baseVal; const k = r.width / v.width;
    const px = (e.clientX - r.left) / k; const py = (e.clientY - r.top) / k;
    if (mode === 'form') {
      const fm = formMetrics(doc);
      const at = { x: Math.max(0, Math.round((px - fm.ox - 1 - PADX) / COL)), y: Math.max(0, Math.floor((py - fm.oy - 1 - fm.bodyY) / ROW)) };
      if (tool === 'grid') { if (doc.grid && doc.grid.on) setStatus('This form already has a grid. Drag it to move it.'); else toggleGrid(at); }
      else addFormEl(tool, at);
    } else {
      const rm = reportMetrics(doc, sample, showSections, showRuler);
      const ry = py - rm.top;
      const band = rm.bands.find((b) => ry >= b.y && ry < b.y + b.h);
      if (!band) { setStatus('Click inside one of the sections to place the item.'); return true; }
      const at = { x: Math.max(0, Math.round((px - rm.gutter - MARGIN) / rm.cell)), y: Math.max(0, Math.floor((ry - band.y) / ROWH)) };
      if (tool.startsWith('var:')) addReportEl('var', band.sec.id, { var: tool.slice(4), w: tool === 'var:title' ? 40 : 14, ...at });
      else addReportEl(tool, band.sec.id, at);
    }
    setTool('select');
    setStatus('Placed. Right-click it for properties, or double-click it.');
    return true;
  };
  const pickTool = (name, e) => {
    if (e.detail === 0) { // keyboard: add straight away instead of waiting for a click on the picture
      if (mode === 'form') { if (name === 'grid') toggleGrid(); else addFormEl(name); }
      else if (name.startsWith('var:')) addReportEl('var', null, { var: name.slice(4), w: name === 'var:title' ? 40 : 14 });
      else addReportEl(name);
      setStatus('Added. Use the arrow keys to move it, or press F2 for its properties.');
      return;
    }
    setTool(tool === name ? 'select' : name);
    setStatus(tool === name ? '' : 'Click on the picture to place it. Press Escape to cancel.');
  };

  const g = doc.grid;
  const menuItems = () => {
    if (!menu) return [];
    const { id, secId, col } = menu;
    if (id === 'grid' && g) {
      return [
        { label: 'Grid properties…', onClick: () => setDlg('grid') },
        { label: 'Add a column', onClick: addCol },
        ...(col != null && g.columns[col] ? [{ label: `Remove column "${g.columns[col].title}"`, onClick: () => delCol(col), disabled: g.columns.length < 2 }] : []),
        { sep: true },
        { label: 'Query by example row', checked: !!g.qbe, onClick: () => setGrid({ qbe: !g.qbe }) },
        { label: 'Record count footer', checked: !!g.footer, onClick: () => setGrid({ footer: !g.footer }) },
        { label: 'Row selector check boxes', checked: !!g.rowHeaders, onClick: () => setGrid({ rowHeaders: !g.rowHeaders }) },
        { sep: true },
        { label: 'Remove the grid', danger: true, onClick: () => toggleGrid() },
      ];
    }
    if (id) {
      const c = findEl(doc, id); if (!c) return [];
      const items = [{ label: 'Properties…', onClick: () => setDlg('props') }, { sep: true }];
      if (mode === 'form') {
        if (['edit', 'date', 'dropdown'].includes(c.type)) items.push({ label: 'Required', checked: !!c.req, onClick: () => patch(id, { req: !c.req }) }, { label: 'Read-only', checked: !!c.ro, onClick: () => patch(id, { ro: !c.ro }) });
        if (c.type === 'edit') items.push({ label: 'Visual assist button', checked: !!c.va, onClick: () => patch(id, { va: !c.va }) });
        if (c.type === 'checkbox' || c.type === 'radio') items.push({ label: 'Selected', checked: !!c.checked, onClick: () => patch(id, { checked: !c.checked }) });
        if (c.type === 'static') items.push({ label: 'Bold', checked: !!c.bold, onClick: () => patch(id, { bold: !c.bold }) });
      } else if (['text', 'data', 'var'].includes(c.type)) {
        items.push({ label: 'Bold', checked: !!c.bold, onClick: () => patch(id, { bold: !c.bold }) });
        ['left', 'center', 'right'].forEach((al) => items.push({ label: `Align ${al}`, checked: c.align === al, onClick: () => patch(id, { align: al }) }));
      }
      if (items.length > 2) items.push({ sep: true });
      items.push({ label: 'Duplicate', onClick: duplicate }, { label: 'Delete', danger: true, onClick: remove });
      return items;
    }
    if (mode === 'report' && secId) {
      const s = secs.find((x) => x.id === secId);
      return [{ label: `${SECTION_INFO[secId].name} properties…`, onClick: () => setDlg('props') }, { label: 'Report properties…', onClick: () => setDlg('setup') }, { sep: true }, { label: 'Section is on', checked: !!(s && s.on), onClick: () => setSection(secId, { on: !(s && s.on) }) }];
    }
    return mode === 'form'
      ? [{ label: 'Form properties…', onClick: () => setDlg('setup') }, { label: 'Buttons and exits…', onClick: () => setDlg('exits') }, { label: g && g.on ? 'Grid properties…' : 'Add a grid', onClick: () => (g && g.on ? setDlg('grid') : toggleGrid()) }]
      : [{ label: 'Report properties…', onClick: () => setDlg('setup') }, { label: 'Sections…', onClick: () => setDlg('sections') }];
  };

  const dlgTitle = { setup: mode === 'form' ? 'Form properties' : 'Report properties', exits: 'Buttons and exits', page: 'User and navigator', grid: 'Grid Properties', sections: 'Report sections', props: 'Edit Properties' }[dlg];
  const dlgPane = dlg && { setup: mode === 'form' ? formSetup : reportSetup, exits: formExits, page: pageEdit, grid: formGrid, sections: reportSections, props: mode === 'form' ? formSel : reportSel }[dlg];

  const formTools = [...ELEMENT_TYPES.map(([t, n]) => [t, n]), ['grid', 'Grid']];
  const reportTools = [['text', 'Text'], ['data', 'Data item'], ['line', 'Line'], ['box', 'Box']];
  const tools = mode === 'form' ? formTools : reportTools;
  const dbtn = (id, icon, text, name) => (
    <button type="button" id={id} className="dz-tool big" data-tip={text} aria-label={text} aria-pressed={dlg === name} onClick={() => setDlg(dlg === name ? null : name)}><ToolIcon name={icon} /><span>{text}</span></button>
  );

  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && tool !== 'select') { setTool('select'); setStatus(''); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [tool]);

  /* ---- Office-style ribbon: file, edit, view ---- */
  const newDoc = (kind) => {
    modeRef.current = kind;
    setMode(kind); setSel(null); setSelSec(null); setDlg(null); setTool('select'); setMenu(null); setZoom(null);
    apply((d) => (kind === 'form' ? newForm('Find/Browse', { theme: docsRef.current.form.theme }) : newReport('Columnar listing')));
    setStatus(`Started a new ${kind} layout. Use Undo to go back.`);
  };
  const copyEl = () => {
    const c = sel && sel !== 'grid' ? findEl(doc, sel) : null;
    if (!c) { setStatus('Select a control first, then copy it.'); return false; }
    setClip({ kind: mode, el: { ...c } }); setStatus('Copied. Use Paste to add a copy.'); return true;
  };
  const cutEl = () => { if (copyEl()) { remove(); setStatus('Cut. Use Paste to put it back.'); } };
  const pasteEl = () => {
    if (!clip || clip.kind !== mode) { setStatus(clip ? `The copied item is from the ${clip.kind} layout.` : 'Nothing copied yet.'); return; }
    apply((d) => {
      const { section, ...rest } = clip.el;
      const copy = { ...rest, id: (d.kind === 'form' ? 'e' : 'r') + d.nid, x: rest.x + 2, y: rest.y + (d.kind === 'form' ? 1 : 0), link: '' };
      setSel(copy.id);
      if (d.kind === 'form') return { ...d, nid: d.nid + 1, elements: [...d.elements, copy] };
      const sid = d.sections.find((s) => s.id === section && s.on) ? section : 'detail';
      const sec = d.sections.find((s) => s.id === sid);
      copy.y = Math.min(copy.y, sec.rows - 1);
      return { ...d, nid: d.nid + 1, sections: d.sections.map((s) => (s.id === sid ? { ...s, elements: [...s.elements, copy] } : s)) };
    });
  };
  const isField = cur && ['edit', 'date', 'dropdown'].includes(cur.type);
  const canBold = !!cur && (mode === 'form' ? cur.type === 'static' : ['text', 'data', 'var'].includes(cur.type));
  const canAlign = mode === 'report' && !!cur && ['text', 'data', 'var'].includes(cur.type);

  useEffect(() => {
    const k = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      const key = e.key.toLowerCase();
      if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (key === 'y') { e.preventDefault(); redo(); }
      else if (key === 'c' && cur) { e.preventDefault(); copyEl(); }
      else if (key === 'x' && cur) { e.preventDefault(); cutEl(); }
      else if (key === 'v' && clip) { e.preventDefault(); pasteEl(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  useEffect(() => {
    if (!maxed) return undefined;
    const root = document.documentElement; const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    const k = (e) => { if (e.key === 'Escape' && !document.querySelector('.dz-dlg,.dz-menu')) setMaxed(false); };
    window.addEventListener('keydown', k);
    return () => { root.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [maxed]);

  const rb = (id, icon, text, onClick, o = {}) => (
    <button type="button" id={id} className="dz-tool big" data-tip={text} aria-label={text} aria-pressed={o.pressed} disabled={o.disabled} onClick={onClick}>
      <ToolIcon name={icon} /><span>{text}</span>
    </button>
  );
  const grp = (name, kids) => (<div className="dz-tgroup"><h4 className="dz-th">{name}</h4><div className="dz-tgrid">{kids}</div></div>);

  return (
    <ToolPage wide title="JDE Form & Report Layout Designer"
      intro="Draw JD Edwards forms and reports, then export a picture.">
      <p className="small-screen-note">This designer works best on a larger screen, such as a laptop or desktop.</p>
      <section className={`card dz-window${maxed ? ' dz-max' : ''}`} aria-labelledby="h-dz">
        <h2 id="h-dz" className="dz-sr">Designer</h2>

        <div className="dz-layout">
          <aside className={`dz-tools${tbPos ? ' float' : ''}`} aria-label="Designer ribbon" ref={tbRef} style={tbPos || undefined}>
            <div className="dz-th dz-grab" onPointerDown={tbDown}>
              <span className="dz-tabs" role="tablist" aria-label="Designer menu">
                <b className="dz-rtab grip" aria-hidden="true">⠿</b>
                {[['file', 'File'], ['edit', 'Edit'], ['view', 'View'], ['design', 'Design']].map(([id, n]) => (
                  <button key={id} type="button" role="tab" id={`dz-rtab-${id}`} aria-selected={rtab === id} className={`dz-rtab${rtab === id ? ' on' : ''}`} onClick={() => setRtab(id)}>{n}</button>
                ))}
              </span>
              <span className="dz-modewrap">
                <span className="dz-caption" role="group" aria-label="Window buttons">
                  <button type="button" className="dz-cap" id="dz-max" title={maxed ? 'Restore down' : 'Maximize'} aria-label={maxed ? 'Restore down' : 'Maximize the designer'} onClick={() => setMaxed(!maxed)}>
                    {maxed
                      ? <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M2.5 2.5V0.5h7v7h-2" /><rect x="0.5" y="2.5" width="7" height="7" /></svg>
                      : <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><rect x="0.5" y="0.5" width="9" height="9" /></svg>}
                  </button>
                  {maxed && (
                    <button type="button" className="dz-cap close" id="dz-close" title="Close" aria-label="Close full screen" onClick={() => setMaxed(false)}>
                      <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true"><path d="M0.5 0.5l9 9M9.5 0.5l-9 9" /></svg>
                    </button>
                  )}
                </span>
                {tbPos && <button type="button" className="dz-mini dz-dock" id="dz-dock" onClick={() => setTbPos(null)}>Dock</button>}
              </span>
            </div>

            {rtab === 'file' && (
              <>
                {grp('New', <>
                  {rb('dz-new-form', 'newform', 'New form layout', () => newDoc('form'))}
                  {rb('dz-new-report', 'newreport', 'New report layout', () => newDoc('report'))}
                </>)}
                {grp('Save', <>
                  {rb('dz-png', 'png', 'Export PNG', exportPng, { disabled: busy })}
                  {rb('dz-svg', 'svg', 'Export SVG', exportSvg)}
                  {rb('dz-json', 'json', 'Save design file', exportJson)}
                </>)}
                {grp('Open', <>
                  {rb('dz-import', 'import', 'Import', () => fileRef.current && fileRef.current.click())}
                  <input ref={fileRef} id="dz-file" type="file" accept=".png,.svg,.json,image/png,image/svg+xml,application/json" onChange={onImport} hidden />
                </>)}
                {grp('Reset', rb('dz-reset', 'reset', 'Start over', resetAll))}
              </>
            )}

            {rtab === 'edit' && (
              <>
                {grp('History', <>
                  {rb('dz-undo', 'undo', 'Undo', undo, { disabled: !hist.current.past.length })}
                  {rb('dz-redo', 'redo', 'Redo', redo, { disabled: !hist.current.future.length })}
                </>)}
                {grp('Clipboard', <>
                  {rb('dz-cut', 'cut', 'Cut', cutEl, { disabled: !cur })}
                  {rb('dz-copy', 'copy', 'Copy', copyEl, { disabled: !cur })}
                  {rb('dz-paste', 'paste', 'Paste', pasteEl, { disabled: !clip || clip.kind !== mode })}
                </>)}
                {grp('Format', <>
                  {rb('dz-bold', 'bold', 'Bold', () => patch(cur.id, { bold: !cur.bold }), { disabled: !canBold, pressed: canBold ? !!cur.bold : undefined })}
                  {mode === 'report' && ['left', 'center', 'right'].map((al) => rb(`dz-align-${al}`, { left: 'alignl', center: 'alignc', right: 'alignr' }[al], `Align ${al}`, () => patch(cur.id, { align: al }), { disabled: !canAlign, pressed: canAlign ? cur.align === al : undefined }))}
                  {mode === 'form' && rb('dz-req', 'required', 'Required', () => patch(cur.id, { req: !cur.req }), { disabled: !isField, pressed: isField ? !!cur.req : undefined })}
                  {mode === 'form' && rb('dz-ro', 'readonly', 'Read-only', () => patch(cur.id, { ro: !cur.ro }), { disabled: !isField, pressed: isField ? !!cur.ro : undefined })}
                </>)}
              </>
            )}

            {rtab === 'view' && (
              <>
                {grp('Zoom', <>
                  {rb('dz-zout', 'zoomout', 'Zoom out', () => step(-0.1))}
                  {rb('dz-zfit', 'fit', 'Fit to window', () => setZoom(null))}
                  {rb('dz-zin', 'zoomin', 'Zoom in', () => step(0.1))}
                  <span className="dz-zoomval" aria-live="polite">{Math.round(scale * 100)}%</span>
                </>)}
                {mode === 'form' && grp('Screen', rb('dz-shell2', 'screen', 'EnterpriseOne screen', () => setDoc({ shell: doc.shell === false }), { pressed: doc.shell !== false }))}
                {grp('Window', rb('dz-max2', maxed ? 'restore' : 'maximize', maxed ? 'Exit full screen' : 'Maximize', () => setMaxed(!maxed)))}
                {mode === 'report' && grp('Show', <>
                  {rb('dz-sample', 'sample', 'Sample data', () => setSample(!sample), { pressed: sample })}
                  {rb('dz-labels', 'labels', 'Section labels', () => setShowSections(!showSections), { pressed: showSections })}
                  {rb('dz-ruler', 'ruler', 'Ruler', () => setShowRuler(!showRuler), { pressed: showRuler })}
                </>)}
              </>
            )}

            {rtab === 'design' && (
              <>
                <div className="dz-tgroup dz-ctl">
                  <h4 className="dz-th">Controls</h4>
                  <div className="dz-tgrid" role="group" aria-label="Tools">
                    <button type="button" id="tool-select" className="dz-tool" data-tip="Select" aria-label="Select" aria-pressed={tool === 'select'} onClick={() => { setTool('select'); setStatus(''); }}><ToolIcon name="select" /><span>Select</span></button>
                    {tools.map(([t, n]) => (
                      <button key={t} type="button" id={`add-${t}`} className="dz-tool" data-tip={n} aria-label={n} aria-pressed={tool === t} onClick={(e) => pickTool(t, e)}><ToolIcon name={t} /><span>{n}</span></button>
                    ))}
                  </div>
                </div>
                {mode === 'report' && (
                  <div className="dz-tgroup">
                    <h4 className="dz-th">Standard variables</h4>
                    <div className="dz-tgrid" role="group" aria-label="Standard variables">
                      {VARS.map(([v, n]) => <button key={v} type="button" id={`tool-var-${v}`} className="dz-tool" data-tip={n} aria-label={n} aria-pressed={tool === `var:${v}`} onClick={(e) => pickTool(`var:${v}`, e)}><ToolIcon name="var" /><span>{n}</span></button>)}
                    </div>
                  </div>
                )}
                {mode === 'form' && grp('Screen', dbtn('dz-open-page', 'screen', 'User & navigator', 'page'))}
                {mode === 'form' && grp('Look', THEME_LIST.map(([tid, tn], i) => rb(`dz-look-${tid}`, `look${i + 1}`, tn, () => setDoc({ theme: tid }), { pressed: (doc.theme || 'modern') === tid })))}
                <div className="dz-tgroup">
                  <h4 className="dz-th">{mode === 'form' ? 'Form' : 'Report'}</h4>
                  <div className="dz-tgrid">
                    {mode === 'report' && <button type="button" className="dz-tool big" data-tip="Add a column" aria-label="Add a column" id="dz-addcol" onClick={addColumn}><ToolIcon name="column" /><span>Add a column</span></button>}
                    {dbtn('dz-open-setup', 'props', mode === 'form' ? 'Form' : 'Report', 'setup')}
                    {mode === 'form' ? dbtn('dz-open-exits', 'exits', 'Buttons & exits', 'exits') : dbtn('dz-open-sections', 'sections', 'Sections', 'sections')}
                    {mode === 'form' && dbtn('dz-open-grid', 'grid', 'Grid', 'grid')}
                    {dbtn('dz-open-props', 'edit', 'Selected', 'props')}
                  </div>
                </div>
              </>
            )}
          </aside>

          <div className="dz-stage">
            <div className={`dz-canvas${tool !== 'select' ? ' placing' : ''}`} ref={wrapRef} tabIndex={0} aria-label="Layout preview, scrollable" style={mode === 'form' ? { background: (THEMES[doc.theme] || THEMES.modern).body } : undefined}>
              {mode === 'form'
                ? <FormCanvas doc={doc} sel={sel} selCol={selCol} drag={startDrag} onSelect={select} onKey={onKey} pickCol={pickCol} svgRef={svgRef} scale={scale} place={place} onMenu={openMenu} onOpen={openProps} />
                : <ReportCanvas doc={doc} sample={sample} showSections={showSections} showRuler={showRuler} sel={sel} selSec={selSec} drag={startDrag} onSelect={select} onSelectSec={selectSec} onKey={onKey} svgRef={svgRef} scale={scale} place={place} onMenu={openMenu} onOpen={openProps} />}
            </div>
            <p className="dz-status" role="status" id="dz-status">{status}</p>
            <p className="dz-hint">Design tab: pick a tool, then click the picture to place it. Right-click any control for its properties, or double-click it. Drag to move, drag the green handle to resize, arrow keys nudge, Delete removes. Ctrl+Z, Ctrl+C, Ctrl+X and Ctrl+V work too.</p>
          </div>
        </div>

        {dlg && <Dialog title={dlgTitle} modal classic={dlg === 'props' || dlg === 'grid'} wide={dlg === 'grid'} onOk={() => setDlg(null)} onCancel={cancelDlg}>{dlgPane}</Dialog>}
        {menu && <ContextMenu x={menu.x} y={menu.y} items={menuItems()} onClose={() => setMenu(null)} />}

        <p className="dz-foot">Looks are modelled on the EnterpriseOne web client, drawn by this tool. They are a close guide for planning and discussion, not a pixel copy of your release. Your design is kept only in this browser and is never uploaded. A PNG or SVG exported here has the design inside it for re-import; if another program re-saves the image, that data is lost, so keep the design file too.</p>
      </section>
    </ToolPage>
  );
}
