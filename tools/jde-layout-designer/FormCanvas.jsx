import { COL, ROW, PADX, FONT, NAV_DEF, gridHeight, gridWidth } from './model.js';
import { THEMES } from './themes.js';

export const TB_H = 46;
export const TITLE_H = 46;
const dimsOf = (doc) => { const t = THEMES[doc.theme] || THEMES.modern; return { tb: t.tbH || TB_H, th: t.titleH || TITLE_H }; };
const ACCENT = '#0f766e'; // editing handles, not part of the form look

export function iconFor(label) {
  const l = String(label || '').toLowerCase();
  if (/^(ok|select|submit|accept|apply)/.test(l)) return 'check';
  if (/cancel|close|exit/.test(l)) return 'x';
  if (/find|search|query/.test(l)) return 'find';
  if (/^(add|new|create)/.test(l)) return 'plus';
  if (/delete|remove/.test(l)) return 'trash';
  if (/copy/.test(l)) return 'copy';
  if (/save/.test(l)) return 'save';
  if (/next/.test(l)) return 'next';
  if (/prev|back/.test(l)) return 'prev';
  if (/refresh|reload/.test(l)) return 'refresh';
  return 'box';
}

export function MiniIcon({ k, size = 22 }) {
  return <svg viewBox="0 0 25 25" width={size} height={size} aria-hidden="true"><Icon k={k} x={1} y={1} t={{}} s={1} /></svg>;
}

function Icon({ k, x, y, t, s = 1.15 }) {
  return <g transform={`translate(${x},${y}) scale(${s})`}><IconShape k={k} x={0} y={0} t={t} /></g>;
}

function IconShape({ k, x, y, t }) {
  const p = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const c = (colour) => colour;
  switch (k) {
    case 'check': return <path d={`M${x + 3} ${y + 12}l5 5 11-12`} stroke={c('#2e7d32')} {...p} />;
    case 'x': return <path d={`M${x + 4} ${y + 4}l14 14M${x + 18} ${y + 4}l-14 14`} stroke={c('#c62828')} {...p} />;
    case 'find': return <g stroke={c('#1976d2')} {...p}><circle cx={x + 9} cy={y + 9} r="6" /><path d={`M${x + 14} ${y + 14}l6 6`} /></g>;
    case 'plus': return <path d={`M${x + 11} ${y + 3}v16M${x + 3} ${y + 11}h16`} stroke={c('#2e7d32')} {...p} />;
    case 'trash': return <g stroke={c('#c62828')} {...p}><path d={`M${x + 3} ${y + 5}h16M${x + 8} ${y + 5}v-2h6v2`} /><rect x={x + 5} y={y + 7} width="12" height="12" rx="1" /></g>;
    case 'copy': return <g stroke={c('#546e7a')} {...p}><rect x={x + 3} y={y + 7} width="11" height="12" rx="1" /><path d={`M${x + 8} ${y + 4}h9v11`} /></g>;
    case 'save': return <g stroke={c('#1565c0')} {...p}><rect x={x + 3} y={y + 3} width="16" height="16" rx="2" /><rect x={x + 7} y={y + 3} width="8" height="5" /><rect x={x + 7} y={y + 12} width="8" height="7" /></g>;
    case 'gear': return <g stroke={c('#1565c0')} {...p}><circle cx={x + 11} cy={y + 11} r="3.2" /><path d={`M${x + 11} ${y + 2}v3M${x + 11} ${y + 17}v3M${x + 2} ${y + 11}h3M${x + 17} ${y + 11}h3M${x + 4.6} ${y + 4.6}l2.1 2.1M${x + 15.3} ${y + 15.3}l2.1 2.1M${x + 17.4} ${y + 4.6}l-2.1 2.1M${x + 6.7} ${y + 15.3}l-2.1 2.1`} /></g>;
    case 'exit': return <g stroke={c('#c62828')} {...p}><path d={`M${x + 3} ${y + 5}h16M${x + 3} ${y + 10}h10M${x + 3} ${y + 15}h6`} /><path d={`M${x + 12} ${y + 15}l4 4 4-4`} /></g>;
    case 'next': return <path d={`M${x + 7} ${y + 4}l9 7-9 7`} stroke={c('#546e7a')} {...p} />;
    case 'prev': return <path d={`M${x + 15} ${y + 4}l-9 7 9 7`} stroke={c('#546e7a')} {...p} />;
    case 'refresh': return <g stroke={c('#1565c0')} {...p}><path d={`M${x + 18} ${y + 11}a7 7 0 1 1-2-5`} /><path d={`M${x + 17} ${y + 2}v5h-5`} /></g>;
    default: return <rect x={x + 4} y={y + 4} width="14" height="14" rx="2" stroke={c('#607d8b')} {...p} />;
  }
}

const tbLabelW = (l) => 42;
const isPrimary = (label) => /^(ok|select|save|submit|find|add)$/i.test(String(label).trim());

const SH_RAIL = 200; // left navigator of the EnterpriseOne page
const SH_TOP = 70; // banner (44) plus the thin strip under it (26)
const SH_PADR = 14;
const NAV_MIN = 392;
const SHELLS = {
  modern: { bar: '#1f4e79', nav: '#1f4e79', bg: '#f4f5f6', accent: '#1f6fb2' },
  redwood: { bar: '#312d2a', nav: '#3d3835', bg: '#f1eeeb', accent: '#c74634' },
  classic: { bar: '#1d4568', nav: '#25557d', bg: '#e6ecf2', accent: '#2a6fb0' },
};

const clip = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

export function navLists(doc) {
  return { fav: doc.navFav || NAV_DEF.fav, apps: doc.navApps || NAV_DEF.apps, rep: doc.navRep || NAV_DEF.rep };
}
const navHeight = (doc) => { const l = navLists(doc); return [l.fav, l.apps, l.rep].reduce((a, r) => a + 30 + r.length * 32, 4); };

function Shell({ doc, m, sh, onOpen }) {
  const { W, H } = m;
  const ic = { fill: 'none', stroke: '#ffffff', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const top = [
    ['Home', 'M3 11.5L12 4l9 7.5M5.5 10v9.5H10v-5.5h4v5.5h4.5V10'],
    ['Recent', 'M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 7.5v5l3.4 2.1'],
    ['Dashboard', 'M3.5 4.5h17v15h-17zM8 16v-4M12 16V9M16 16v-6.5'],
    ['Edit', 'M3.5 7h9M3.5 11.5h5.5M3.5 16h4M11 19.5l1-3.8 7-7 2.8 2.8-7 7z'],
    ['Favorites', 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z'],
    ['Flag', 'M6 21V4M6 5h11.5l-2.7 4 2.7 4H6'],
    ['Notifications', 'M6.5 16.5V11a5.5 5.5 0 0111 0v5.5l1.7 2H4.8zM10 21h4'],
  ];
  const wide = W > 900;
  const title = String(doc.title || 'Form').slice(0, 30);
  const lists = navLists(doc);
  const panels = [
    { name: 'Favorites', rows: lists.fav.map((l) => [/favorite/i.test(l) ? 'star' : 'folder', l]) },
    { name: 'Open Applications', rows: lists.apps.map((l) => (l === '@form' ? ['app', title, true] : [/^home$/i.test(l) ? 'home' : 'app', l])) },
    { name: 'Recent Reports', rows: lists.rep.map((l) => [/status|monitor/i.test(l) ? 'chart' : 'report', l]) },
  ];
  let py = SH_TOP + 4;
  return (
    <g data-shell="1" fontFamily="Arial, Helvetica, sans-serif" onDoubleClick={(e) => { e.stopPropagation(); onOpen('page'); }}>
      <rect x="0" y="0" width={W} height={H} fill={sh.bg} />
      <rect x="0" y="0" width={W} height="44" fill={sh.bar} />
      <text x="14" y="28" fontSize="16" fill="#ffffff"><tspan fontWeight="700">JD Edwards</tspan> EnterpriseOne</text>
      {W > 700 && top.map(([n, d], i) => <g key={n} {...ic} strokeWidth="1.8" transform={`translate(${224 + i * 38},10)`}><title>{n}</title><path d={d} /></g>)}
      {wide && (
        <g>
          <rect x={W - 330} y="8" width="190" height="26" rx="1" fill="#ffffff" />
          <text x={W - 322} y="26" fontSize="13" fill="#777777">Search</text>
          <rect x={W - 166} y="9" width="25" height="24" fill="#e4edf6" />
          <g stroke="#1f6fb2" strokeWidth="1.8" fill="none" strokeLinecap="round"><circle cx={W - 156} cy="20" r="4.5" /><path d={`M${W - 152.5} 23.5l4 4`} /></g>
          <text x={W - 34} textAnchor="end" y="22" fontSize="12.5" fontWeight="700" fill="#ffffff">{clip(doc.userName || 'JDE', 12)}</text>
          <text x={W - 34} textAnchor="end" y="35" fontSize="9.5" fill="#dbe7f3">{clip(doc.env ?? '[PD920]', 16)}</text>
          <path d={`M${W - 26} 20h10l-5 6z`} fill="#ffffff" />
        </g>
      )}
      <rect x="0" y="44" width={W} height="26" fill="#e9ecef" />
      <path d={`M0 70H${W}`} stroke="#c9ced3" />
      <path d="M12 54h8l-4 5z" fill="#222222" />
      <rect x="0" y="70" width={SH_RAIL} height={H - 70} fill={sh.nav} />
      {panels.map((p) => {
        const y0 = py; const h = 26 + p.rows.length * 32;
        py += h + 4;
        return (
          <g key={p.name}>
            <path d={`M10 ${y0 + 10}h9l-4.5 6z`} fill="#ffffff" />
            <text x="30" y={y0 + 17} fontSize="12" fontWeight="700" fill="#ffffff">{p.name}</text>
            <rect x="5" y={y0 + 26} width="188" height={p.rows.length * 32} fill="#e9eef3" />
            {p.rows.map(([k, label, on], i) => {
              const ry = y0 + 26 + i * 32;
              const col = { star: '#f2b705', folder: '#5c6bc0', home: '#455a64', app: '#3f8fd2', chart: '#455a64', report: '#2e9e5b' }[k];
              return (
                <g key={i}>
                  {on && <rect x="5" y={ry} width="188" height="32" fill="#ffffff" />}
                  <rect x="12" y={ry + 8} width="16" height="16" rx="3" fill={col} fillOpacity={on ? 1 : 0.85} />
                  <text x="37" y={ry + 20} fontSize="11.5" fill="#222222">{label.length > 24 ? `${label.slice(0, 23)}…` : label}</text>
                </g>
              );
            })}
          </g>
        );
      })}
      <rect x="196" y="480" width="8" height="22" fill="#cfd8e3" opacity="0" />
      <rect x={m.ox} y={m.oy} width={m.Wf} height={m.Hf} fill={sh.bg} />
    </g>
  );
}

export function formMetrics(doc) {
  let W0 = doc.cols * COL + 2 * PADX;
  if (doc.grid && doc.grid.on) W0 = Math.max(W0, PADX + doc.grid.x * COL + gridWidth(doc.grid) + PADX);
  const hasMenus = doc.showMenus && (doc.formExit.length > 0 || doc.rowExit.length > 0);
  const panelW = 216;
  const { tb, th } = dimsOf(doc);
  const bodyY = tb + th + 16;
  let bottom = Math.max(6, doc.minRows || 0) * ROW;
  doc.elements.forEach((e) => { bottom = Math.max(bottom, (e.y + (e.type === 'group' ? e.h : 1)) * ROW); });
  if (doc.grid && doc.grid.on) bottom = Math.max(bottom, doc.grid.y * ROW + gridHeight(doc.grid));
  let H = bodyY + bottom + 28;
  let panelH = 0;
  if (hasMenus) {
    [doc.formExit, doc.rowExit].forEach((l) => { if (l.length) panelH += 34 + l.length * 26 + 14; });
    H = Math.max(H, th + 12 + panelH + 12);
  }
  const Wf = W0 + (hasMenus ? 16 + panelW : 0) + 2;
  const shell = doc.shell !== false;
  const ox = shell ? SH_RAIL : 0;
  const oy = shell ? SH_TOP : 0;
  const Hf = Math.max(H + 2, shell ? navHeight(doc) + 4 : 0);
  return { W0, Wf, Hf, W: Wf + ox + (shell ? SH_PADR : 0), H: Hf + oy + (shell ? 12 : 0), bodyY, hasMenus, panelW, panelH, shell, ox, oy, tb, th };
}

function geom(el, bodyY) {
  const x = PADX + el.x * COL;
  const y = bodyY + el.y * ROW;
  if (['edit', 'date', 'dropdown'].includes(el.type)) {
    const inner = el.lw * COL + el.w * COL;
    return { x, y, w: inner + (el.va ? 28 : 0), h: ROW, hx: x + inner, hy: y + ROW / 2, both: false };
  }
  if (el.type === 'group') return { x, y, w: el.w * COL, h: el.h * ROW, hx: x + el.w * COL, hy: y + el.h * ROW, both: true };
  return { x, y, w: el.w * COL, h: ROW, hx: x + el.w * COL, hy: y + ROW / 2, both: false };
}

function Control({ el, bodyY, t, primaryDone }) {
  const x = PADX + el.x * COL;
  const y = bodyY + el.y * ROW;
  const id = el.id;
  if (['edit', 'date', 'dropdown'].includes(el.type)) {
    const lw = el.lw * COL;
    const iw = el.w * COL;
    const ix = x + lw;
    const reserve = el.type === 'edit' ? 10 : 26;
    const fh = t.fieldR >= 6 ? 26 : 24;
    const fy = y + (ROW - fh) / 2;
    return (
      <g>
        <clipPath id={`l-${id}`}><rect x={x} y={y} width={Math.max(lw - 14, 0)} height={ROW} /></clipPath>
        <clipPath id={`v-${id}`}><rect x={ix + 6} y={y} width={Math.max(iw - reserve - 2, 0)} height={ROW} /></clipPath>
        {lw > 0 && <text x={x} y={y + 20} fontSize="13" fill={t.muted} clipPath={`url(#l-${id})`}>{el.label}</text>}
        {el.req && lw > 0 && <text x={ix - 11} y={y + 19} fontSize="14" fontWeight="700" fill={t.req}>*</text>}
        <rect x={ix} y={fy} width={iw} height={fh} rx={t.fieldR} fill={el.ro ? t.roBg : t.fieldBg} stroke={t.fieldBorder} />
        <text x={ix + 8} y={y + 20} fontSize="13" fill={t.ink} clipPath={`url(#v-${id})`}>{el.value}</text>
        {el.type === 'dropdown' && <g><path d={`M${ix + iw - 22} ${fy + 4}v${fh - 8}`} stroke={t.rowLine} /><path d={`M${ix + iw - 16} ${y + 13}h8l-4 5z`} fill={t.muted} /></g>}
        {el.type === 'date' && <g stroke={t.muted} strokeWidth="1.5" fill="none"><rect x={ix + iw - 20} y={y + 8} width="13" height="12" rx="1.5" /><path d={`M${ix + iw - 20} ${y + 12}h13M${ix + iw - 16} ${y + 6}v3M${ix + iw - 11} ${y + 6}v3`} /></g>}
        {el.va && (
          <g>
            <rect x={ix + iw + 4} y={fy} width="24" height={fh} rx={Math.min(t.fieldR + 1, 8)} fill={t.btnBg} stroke={t.fieldBorder} />
            <g stroke={t.mono ? t.ico : '#1565c0'} strokeWidth="1.8" fill="none" strokeLinecap="round"><circle cx={ix + iw + 14} cy={y + 13} r="4.5" /><path d={`M${ix + iw + 18} ${y + 17}l4 4`} /></g>
          </g>
        )}
      </g>
    );
  }
  if (el.type === 'checkbox' || el.type === 'radio') {
    return (
      <g>
        <clipPath id={`l-${id}`}><rect x={x} y={y} width={el.w * COL} height={ROW} /></clipPath>
        {el.type === 'checkbox'
          ? <rect x={x + 1} y={y + 8} width="14" height="14" rx={t.fieldR > 3 ? 4 : 2} fill={el.checked && t.mono ? t.check : t.fieldBg} stroke={el.checked && t.mono ? t.check : t.fieldBorder} />
          : <circle cx={x + 8} cy={y + 15} r="7" fill={t.fieldBg} stroke={el.checked && t.mono ? t.check : t.fieldBorder} />}
        {el.checked && (el.type === 'checkbox'
          ? <path d={`M${x + 4} ${y + 15}l3.5 3.5 6-8`} stroke={t.mono ? '#ffffff' : t.check} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          : <circle cx={x + 8} cy={y + 15} r="3.5" fill={t.check} />)}
        <text x={x + 24} y={y + 20} fontSize="13" fill={t.ink} clipPath={`url(#l-${id})`}>{el.label}</text>
      </g>
    );
  }
  if (el.type === 'static') {
    return (
      <g>
        <clipPath id={`l-${id}`}><rect x={x} y={y} width={el.w * COL} height={ROW} /></clipPath>
        <text x={x} y={y + 20} fontSize="13" fontWeight={el.bold ? 700 : 400} fill={t.ink} clipPath={`url(#l-${id})`}>{el.label}</text>
      </g>
    );
  }
  if (el.type === 'button') {
    const prim = t.primary && primaryDone === el.id;
    return (
      <g>
        <rect x={x} y={y + 2} width={el.w * COL} height="26" rx={t.btnR} fill={prim ? t.primary : t.btnBg} stroke={prim ? t.primary : t.btnLine} />
        <text x={x + (el.w * COL) / 2} y={y + 20} fontSize="13" fontWeight="600" fill={prim ? t.primaryFg : t.btnFg} textAnchor="middle">{el.label}</text>
      </g>
    );
  }
  const w = el.w * COL;
  const h = el.h * ROW;
  const lbl = el.label ? Math.min(el.label.length * 7.4 + 14, w - 16) : 0;
  return (
    <g>
      <rect x={x} y={y + 9} width={w} height={Math.max(h - 12, 10)} rx={Math.min(t.frameR, 8)} fill="none" stroke={t.group} />
      {lbl > 0 && <rect x={x + 10} y={y} width={lbl} height="18" fill={t.body} />}
      <text x={x + 16} y={y + 14} fontSize="12.5" fontWeight="700" fill={t.groupFg}>{el.label}</text>
      <rect x={x} y={y} width={Math.max(lbl + 20, 24)} height="20" fill="transparent" />
    </g>
  );
}

function Grid({ g, bodyY, selected, selCol, drag, pickCol, onMenu, t }) {
  const gx = PADX + g.x * COL;
  const tools = g.tools || [];
  const top = tools.length ? (t.flat ? 26 : 28) : 0;
  const gy0 = bodyY + g.y * ROW;
  const gy = gy0 + top;
  const gw = gridWidth(g);
  const lead = g.rowHeaders ? 30 : 0;
  const hdr = 30;
  const qbe = g.qbe ? 30 : 0;
  const h = gridHeight(g) - top;
  let cx = gx + lead;
  const colX = g.columns.map((c) => { const x = cx; cx += c.w * COL; return x; });
  const rowsTop = gy + hdr + qbe;
  const bodyBottom = rowsTop + g.rows * 28;
  const cellText = (c, r) => (c.sample.includes('#') ? c.sample.replace(/#/g, String(r + 1)) : c.sample);
  const box = t.fieldR > 3 ? 4 : 2;
  const toolLabel = { customize: 'Customize Grid', export: 'Export', import: 'Import' };
  const toolIcon = (k, x, y) => {
    const s = { fill: 'none', stroke: t.mono ? t.ico : '#37526d', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
    if (k === 'customize') return <g {...s}><rect x={x + 3} y={y + 4} width="14" height="12" rx="1.5" /><path d={`M${x + 3} ${y + 8}h14M${x + 3} ${y + 12}h14M${x + 8} ${y + 4}v12`} /></g>;
    if (k === 'export') return <g {...s}><path d={`M${x + 4} ${y + 11}v5h12v-5`} /><path d={`M${x + 10} ${y + 13}v-9M${x + 6.5} ${y + 7.5}l3.5-3.5 3.5 3.5`} /></g>;
    return <g {...s}><path d={`M${x + 4} ${y + 11}v5h12v-5`} /><path d={`M${x + 10} ${y + 3}v9M${x + 6.5} ${y + 8.5}l3.5 3.5 3.5-3.5`} /></g>;
  };
  return (
    <g>
      {tools.length > 0 && t.flat && (
        <g>
          <rect x={gx} y={gy0} width={gw} height="26" fill={t.hdrBg} stroke={t.gridBorder} />
          <text x={gx + 8} y={gy0 + 17} fontSize="11.5" fill="#222222">{`Records 1 - ${g.rows}`}</text>
          {tools.map((k, i) => {
            const x = gx + gw - 26 * (tools.length - i);
            return <g key={k}><title>{toolLabel[k]}</title>{toolIcon(k, x, gy0 + 2)}</g>;
          })}
        </g>
      )}
      {tools.length > 0 && !t.flat && (
        <g>
          {tools.map((k, i) => {
            const x = gx + gw - 26 * (tools.length - i);
            return (
              <g key={k}>
                <title>{toolLabel[k]}</title>
                <rect x={x} y={gy0 + 2} width="24" height="24" rx={Math.min(t.fieldR + 1, 8)} fill={t.btnBg} stroke={t.menuLine} />
                {toolIcon(k, x + 2, gy0 + 4)}
              </g>
            );
          })}
        </g>
      )}
      <rect x={gx} y={gy} width={gw} height={h - (g.footer ? 26 : 0)} fill={t.body === '#ffffff' ? '#ffffff' : '#ffffff'} stroke={t.gridBorder} rx={t.mono ? Math.min(t.frameR, 6) : 0} />
      <rect x={gx} y={gy} width={gw} height={hdr} fill={t.hdrBg} stroke={t.gridBorder} />
      {t.hdrAccent && <path d={`M${gx} ${gy + hdr - 1}H${gx + gw}`} stroke={t.hdrAccent} strokeWidth="2" />}
      {g.rowHeaders && <rect x={gx + 9} y={gy + 8} width="13" height="13" rx={box} fill={t.fieldBg} stroke={t.fieldBorder} />}
      {g.columns.map((c, i) => {
        const w = c.w * COL;
        const sel = selected && selCol === i;
        const anchor = c.align === 'right' ? 'end' : c.align === 'center' ? 'middle' : 'start';
        const tx = c.align === 'right' ? colX[i] + w - 8 : c.align === 'center' ? colX[i] + w / 2 : colX[i] + 8;
        return (
          <g key={i} onClick={(e) => { e.stopPropagation(); pickCol(i); }} onContextMenu={(e) => onMenu(e, 'grid', null, i)}>
            <clipPath id={`gc-${i}`}><rect x={colX[i]} y={gy} width={w} height={hdr + qbe + 600} /></clipPath>
            <rect x={colX[i]} y={gy} width={w} height={hdr - (t.hdrAccent ? 2 : 0)} fill={sel ? t.selCol : t.hdrBg} stroke={t.hdrLine} />
            <text x={tx} y={gy + 20} fontSize="12" fontWeight="700" fill={t.hdrFg} textAnchor={anchor} clipPath={`url(#gc-${i})`}>{c.title}</text>
            {sel && <rect data-ui="1" x={colX[i] + w - 4} y={gy + 4} width="8" height="22" rx="2" fill={ACCENT} style={{ cursor: 'ew-resize', touchAction: 'none' }}
              onPointerDown={(e) => { e.stopPropagation(); drag(e, 'col', 'grid', { ux: COL, uy: ROW, idx: i }); }} />}
          </g>
        );
      })}
      {g.qbe && (
        <g>
          <rect x={gx} y={gy + hdr} width={gw} height={qbe} fill={t.qbeBg} stroke={t.hdrLine} />
          {g.columns.map((c, i) => <rect key={i} x={colX[i] + 3} y={gy + hdr + 4} width={Math.max(c.w * COL - 6, 4)} height="22" rx={t.fieldR} fill={t.fieldBg} stroke={t.fieldBorder} strokeOpacity="0.7" />)}
        </g>
      )}
      {Array.from({ length: g.rows }).map((_, r) => {
        const ry = rowsTop + r * 28;
        return (
          <g key={r}>
            <rect x={gx} y={ry} width={gw} height="28" fill={r % 2 ? t.alt : '#ffffff'} stroke={t.rowLine} />
            {g.rowHeaders && <rect x={gx + 9} y={ry + 7} width="13" height="13" rx={box} fill={t.fieldBg} stroke={t.fieldBorder} strokeOpacity="0.8" />}
            {g.columns.map((c, i) => {
              const w = c.w * COL;
              const anchor = c.align === 'right' ? 'end' : c.align === 'center' ? 'middle' : 'start';
              const tx = c.align === 'right' ? colX[i] + w - 8 : c.align === 'center' ? colX[i] + w / 2 : colX[i] + 8;
              return <text key={i} x={tx} y={ry + 19} fontSize="12.5" fill={t.ink} textAnchor={anchor} clipPath={`url(#gc-${i})`}>{cellText(c, r)}</text>;
            })}
          </g>
        );
      })}
      {!t.mono && g.columns.slice(1).map((c, i) => <path key={i} d={`M${colX[i + 1]} ${gy + hdr}V${bodyBottom}`} stroke={t.rowLine} />)}
      {g.footer && (
        <g>
          <rect x={gx} y={gy + h - 26} width={gw} height="26" fill={t.footBg} stroke={t.gridBorder} />
          <text x={gx + gw - 12} y={gy + h - 9} fontSize="11.5" fill={t.muted} textAnchor="end">{`Records 1 - ${g.rows}`}</text>
          <path d={`M${gx + 14} ${gy + h - 19}l-5 5 5 5M${gx + 28} ${gy + h - 19}l5 5-5 5`} stroke={t.muted} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

export default function FormCanvas({ doc, sel, selCol, drag, onSelect, onKey, pickCol, svgRef, scale, place, onMenu, onOpen }) {
  const t = THEMES[doc.theme] || THEMES.modern;
  const m = formMetrics(doc);
  const { W0, W, H, bodyY, Hf, tb: TBH, th: THH } = m;
  const flat = !!t.flat;
  const sh = SHELLS[doc.theme] || SHELLS.modern;
  const tbButtons = [];
  let bx = 10;
  doc.toolbar.forEach((label) => { const w = flat ? 30 : 40; tbButtons.push({ label, x: bx, w }); bx += w + 2; });
  const menus = [];
  const hasF = doc.formExit.length > 0;
  const hasR = doc.rowExit.length > 0;
  let mx = bx + (tbButtons.length ? 14 : 0);
  [hasF && 'Form', hasR && 'Row', 'Tools'].filter(Boolean).forEach((label) => { const w = flat ? label.length * 6.6 + 40 : label.length * 7.4 + 44; menus.push({ label, x: mx, w }); mx += w + 4; });
  const els = doc.elements;
  const ordered = [...els.filter((e) => e.type === 'group'), ...els.filter((e) => e.type !== 'group')];
  const primaryBtn = (els.find((e) => e.type === 'button' && isPrimary(e.label)) || {}).id;
  const bar = t.title === 'bar';
  const ty = 0; // title block top (the title sits above the toolbar, as in the real screen)

  const wrap = (id, label, g, content) => (
    <g key={id} data-el={id} tabIndex={0} role="button" aria-label={`${label}${sel === id ? ', selected' : ''}`}
      style={{ cursor: 'move', touchAction: 'none', outline: 'none' }}
      onPointerDown={(e) => { e.stopPropagation(); drag(e, 'move', id, { ux: COL, uy: ROW }); }}
      onClick={(e) => { e.stopPropagation(); if (!place(e)) onSelect(id); }}
      onContextMenu={(e) => onMenu(e, id)}
      onDoubleClick={(e) => { e.stopPropagation(); onOpen(id); }}
      onKeyDown={(e) => onKey(e, id)}>
      {content}
      <rect x={g.x - 3} y={g.y - 1} width={g.w + 6} height={g.h + 2} fill="transparent" />
      {sel === id && (
        <g data-ui="1">
          <rect x={g.x - 3} y={g.y - 1} width={g.w + 6} height={g.h + 2} rx="3" fill="none" stroke={ACCENT} strokeWidth="2" strokeDasharray="5 3" pointerEvents="none" />
          <rect x={g.hx - 5} y={g.hy - 5} width="10" height="10" rx="2" fill={ACCENT} stroke="#fff"
            style={{ cursor: g.both ? 'nwse-resize' : 'ew-resize', touchAction: 'none' }}
            onPointerDown={(e) => { e.stopPropagation(); drag(e, g.both ? 'resizeBoth' : 'resize', id, { ux: COL, uy: ROW }); }} />
        </g>
      )}
    </g>
  );

  return (
    <svg ref={svgRef} role="group" aria-label="Form layout canvas" viewBox={`0 0 ${W} ${H}`} width={W * scale} height={H * scale}
      style={{ display: 'block', maxWidth: 'none', fontFamily: t.font || FONT }} onClick={(e) => { if (!place(e)) onSelect(null); }} onContextMenu={(e) => onMenu(e, null)}>
      <defs>
        <clipPath id="frame-clip"><rect x="0" y="0" width={W0} height={Hf - 2} rx={t.frameR} /></clipPath>
      </defs>
      {m.shell && <Shell doc={doc} m={m} sh={sh} onOpen={onOpen} />}
      <g transform={`translate(${m.ox + 1},${m.oy + 1})`}>
        <g clipPath="url(#frame-clip)">
          <rect x="0" y="0" width={W0} height={Hf - 2} fill={t.body} />
          {t.card && (() => {
            const nonGrid = doc.elements.filter((x) => x.type !== 'group');
            const bot = Math.max(0, ...nonGrid.map((x) => (x.y + 1) * ROW));
            return nonGrid.length ? <rect x="8" y={bodyY - 8} width={W0 - 16} height={bot + 14} rx="6" fill="#ffffff" stroke="#e1e5e8" /> : null;
          })()}
          <g transform={`translate(0,${THH})`}>
          <rect x="0" y="0" width={W0} height={TBH} fill={t.tbBg} />
          <path d={`M0 ${TBH}H${W0}`} stroke={t.tbLine} />
          {tbButtons.map((b, i) => {
            const prim = t.primary && isPrimary(b.label) && i === 0;
            const isz = flat ? 0.82 : 1.15;
            const box = flat ? 21 : 25;
            return (
              <g key={i}>
                <title>{b.label}</title>
                {prim && t.mono && <rect x={b.x + 2} y={5} width={b.w - 4} height={TBH - 10} rx={Math.min(t.btnR, 10)} fill={t.primary} fillOpacity="0.1" />}
                <Icon k={iconFor(b.label)} x={b.x + b.w / 2 - box / 2} y={(TBH - box) / 2} t={t} s={isz} />
              </g>
            );
          })}
          {menus.map((b, i) => (
            <g key={i}>
              <title>{b.label}</title>
              <Icon k={b.label === 'Tools' ? 'gear' : 'exit'} x={b.x + 2} y={(TBH - (flat ? 21 : 25)) / 2} t={t} s={flat ? 0.82 : 1.15} />
              <text x={b.x + (flat ? 25 : 34)} y={TBH / 2 + 4} fontSize={flat ? 12 : 13} fill={t.ink} textDecoration="underline">{b.label}</text>
            </g>
          ))}
          </g>

          <rect x="0" y={ty} width={W0} height={THH} fill={t.titleBg} />
          {t.accentBar && <rect x="0" y={ty} width="5" height={THH} fill={t.accentBar} />}
          <path d={`M0 ${ty + THH}H${W0}`} stroke={t.titleLine} />
          {flat ? (
            <g>
              <text x="8" y={ty + 20} fontSize="14" fontWeight="700" fill={t.titleFg}>{doc.title}</text>
              {doc.showId && doc.formId && W0 > 1100 && <text x={16 + String(doc.title || '').length * 8.2} y={ty + 20} fontSize="11" fill={t.titleSub}>{`${doc.appId ? doc.appId + ' - ' : ''}${doc.formId}`}</text>}
              {(() => {
                const rx = W0 - 12;
                const titleEnd = 8 + String(doc.title || '').length * 8.4 + 14;
                const showIcons = rx - 148 > titleEnd;
                const sel3 = [['Personal Form:', '(No Personalization)', 150], ['Layout:', '(No Layout)', 92], ['Query:', 'All Records', 92]];
                let x = rx - 150;
                const sk = { fill: 'none', stroke: '#4a5b69', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
                const ix = rx - 148;
                const out = [
                  showIcons && <g key="ic">
                    <g {...sk} transform={`translate(${ix},${ty + 5})`}><title>Filter</title><path d="M3 3.5h14l-5.3 6.3V16l-3.4-1.7V9.8z" /></g>
                    <g {...sk} transform={`translate(${ix + 28},${ty + 5})`}><title>Edit</title><path d="M3.5 16.5l.8-3.6L13.4 3.8l2.8 2.8-9.1 9.1z" /><path d="M11.6 5.6l2.8 2.8" /></g>
                    <g {...sk} transform={`translate(${ix + 56},${ty + 5})`}><title>Notes</title><rect x="3" y="3" width="14" height="14" rx="1.8" /><path d="M6.2 7.5h7.6M6.2 10.5h7.6M6.2 13.5h4.4" /></g>
                    <g {...sk} transform={`translate(${ix + 84},${ty + 5})`}><title>Help</title><path d="M6.6 7.4a3.4 3.4 0 116.1 2c-.9 1.2-2.7 1.6-2.7 3.4" strokeWidth="1.9" /><circle cx="10" cy="16.2" r="1" fill="#4a5b69" stroke="none" /></g>
                    <g {...sk} transform={`translate(${ix + 114},${ty + 5})`}><title>Close</title><path d="M4.5 4.5l11 11M15.5 4.5l-11 11" strokeWidth="2.3" /></g>
                  </g>,
                ];
                const widths = [150, 92, 92];
                let cx = rx - 150 - 6;
                if (!showIcons) cx = rx - 6;
                let stop = false;
                [...sel3].reverse().forEach(([lab, val, w], k) => {
                  if (stop) return;
                  if (cx - w - 10 - lab.length * 6.2 < titleEnd) { stop = true; return; }
                  cx -= w;
                  out.push(<g key={lab}><rect x={cx} y={ty + 6} width={w} height="18" fill="#ffffff" stroke="#9aa3ab" /><text x={cx + 4} y={ty + 19} fontSize="10.5" fill="#222222">{val}</text><path d={`M${cx + w - 13} ${ty + 12}h7l-3.5 4.5z`} fill="#222222" /><text x={cx - 4} y={ty + 19} fontSize="11.5" fill="#222222" textAnchor="end">{lab}</text></g>);
                  cx -= 10 + lab.length * 6.2;
                });
                return out;
              })()}
            </g>
          ) : (
            <g>
              <text x={PADX} y={ty + 30} fontSize={t.title === 'plain' && t.mono ? 20 : 19} fontWeight="600" fill={t.titleFg}>{doc.title}</text>
              {doc.showId && doc.formId && <text x={W0 - PADX} y={ty + 29} fontSize="11.5" fill={t.titleSub} textAnchor="end">{`${doc.appId ? doc.appId + ' - ' : ''}${doc.formId}`}</text>}
            </g>
          )}
          {bar && <path d={`M0 ${ty + THH - 1}H${W0}`} stroke="#2f4152" />}

          {ordered.map((el) => {
            const g = geom(el, bodyY);
            const label = `${el.type} ${el.label || el.value || ''}`.trim();
            return wrap(el.id, label, g, <Control el={el} bodyY={bodyY} t={t} primaryDone={primaryBtn} />);
          })}

          {doc.grid && doc.grid.on && (() => {
            const g = doc.grid;
            const gg = { x: PADX + g.x * COL, y: bodyY + g.y * ROW, w: gridWidth(g), h: gridHeight(g) };
            return (
              <g key="grid" data-el="grid" tabIndex={0} role="button" aria-label={`Grid with ${g.columns.length} columns${sel === 'grid' ? ', selected' : ''}`}
                style={{ cursor: 'move', touchAction: 'none', outline: 'none' }}
                onPointerDown={(e) => { e.stopPropagation(); drag(e, 'move', 'grid', { ux: COL, uy: ROW }); }}
                onClick={(e) => { e.stopPropagation(); if (!place(e)) onSelect('grid'); }}
                onContextMenu={(e) => onMenu(e, 'grid')}
                onDoubleClick={(e) => { e.stopPropagation(); onOpen('grid'); }}
                onKeyDown={(e) => onKey(e, 'grid')}>
                <Grid g={g} bodyY={bodyY} selected={sel === 'grid'} selCol={selCol} drag={drag} pickCol={pickCol} onMenu={onMenu} t={t} />
                {sel === 'grid' && <rect data-ui="1" x={gg.x - 3} y={gg.y - 3} width={gg.w + 6} height={gg.h + 6} rx="3" fill="none" stroke={ACCENT} strokeWidth="2" strokeDasharray="5 3" pointerEvents="none" />}
              </g>
            );
          })()}
        </g>
        <g data-ui="1">
          <title>Drag to change the form height</title>
          <rect x={W0 / 2 - 28} y={Hf - 11} width="56" height="9" rx="4" fill={ACCENT} stroke="#fff" style={{ cursor: 'ns-resize', touchAction: 'none' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => { e.stopPropagation(); drag(e, 'formh', 'form', { ux: COL, uy: ROW }); }} />
          <path d={`M${W0 / 2 - 8} ${Hf - 8.5}h16M${W0 / 2 - 8} ${Hf - 5.5}h16`} stroke="#fff" strokeWidth="1" pointerEvents="none" />
        </g>
        <g data-ui="1">
          <title>Drag to change the form width</title>
          <rect x={W0 - 7} y={Hf / 2 - 28} width="9" height="56" rx="4" fill={ACCENT} stroke="#fff" style={{ cursor: 'ew-resize', touchAction: 'none' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => { e.stopPropagation(); drag(e, 'formw', 'form', { ux: COL, uy: ROW }); }} />
          <path d={`M${W0 - 4.5} ${Hf / 2 - 8}v16M${W0 - 1.5} ${Hf / 2 - 8}v16`} stroke="#fff" strokeWidth="1" pointerEvents="none" />
        </g>
        <rect data-frame="1" x="0.5" y="0.5" width={W0 - 1} height={Hf - 3} rx={t.frameR} fill="none" stroke={t.frame} />

        {m.hasMenus && (() => {
          let y = THH + 12;
          const px = W0 + 16;
          const card = (title, items) => {
            const h = 34 + items.length * 26 + 14;
            const out = (
              <g key={title}>
                <rect x={px} y={y} width={m.panelW} height={h - 8} rx={Math.min(t.frameR, 8)} fill={t.body === '#ffffff' ? '#ffffff' : '#ffffff'} stroke={t.frame} />
                <path d={`M${px + 0.5} ${y + 28}H${px + m.panelW - 0.5}`} stroke={t.menuLine} />
                <text x={px + 12} y={y + 19} fontSize="12" fontWeight="700" fill={t.hdrFg}>{title}</text>
                {items.map((tx, i) => tx === '-'
                  ? <path key={i} d={`M${px + 8} ${y + 44 + i * 26}H${px + m.panelW - 8}`} stroke={t.menuLine} />
                  : <text key={i} x={px + 14} y={y + 49 + i * 26} fontSize="12.5" fill={t.ink}>{tx}</text>)}
              </g>
            );
            y += h;
            return out;
          };
          return <g>{doc.formExit.length > 0 && card('Form', doc.formExit)}{doc.rowExit.length > 0 && card('Row', doc.rowExit)}</g>;
        })()}
      </g>
    </svg>
  );
}
