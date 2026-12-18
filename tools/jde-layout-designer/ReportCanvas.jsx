import { SECTION_INFO, ROWH, MARGIN, pageMetrics } from './model.js';

const ACCENT = '#0f766e';
const MONO = '"Courier New", Courier, monospace';
export const GUTTER = 124;
const RULER = 22;

export function varText(v, doc) {
  switch (v) {
    case 'page': return 'Page 1';
    case 'pagexofy': return 'Page 1 of 3';
    case 'date': return new Date().toLocaleDateString('en-US');
    case 'time': return '09:30:00';
    case 'user': return 'JDEUSER';
    case 'title': return doc.title || '';
    default: return '';
  }
}

function sampleText(el, rep) {
  const s = el.sample || el.alias || el.label || '';
  return s.includes('#') ? s.replace(/#/g, String(rep + 1)) : s;
}

export function reportMetrics(doc, sample, showSections, showRuler) {
  const pm = pageMetrics(doc);
  const order = ['reportHeader', 'pageHeader', 'groupHeader', 'detail', 'groupFooter', 'reportFooter'];
  const bands = [];
  let y = MARGIN;
  order.forEach((type) => {
    const s = doc.sections.find((x) => x.id === type);
    if (!s || !s.on) return;
    const reps = type === 'detail' && sample ? doc.sampleRows : 1;
    for (let k = 0; k < reps; k++) { bands.push({ sec: s, y, rep: k, h: s.rows * ROWH }); y += s.rows * ROWH; }
  });
  const foot = doc.sections.find((x) => x.id === 'pageFooter');
  if (foot && foot.on) {
    const fh = foot.rows * ROWH;
    const fy = Math.max(y, pm.pageH - MARGIN - fh);
    bands.push({ sec: foot, y: fy, rep: 0, h: fh });
    y = fy + fh;
  }
  const bottom = y + MARGIN;
  const pageH = Math.max(pm.pageH, bottom);
  const gutter = showSections ? GUTTER : 0;
  const top = showRuler ? RULER + 6 : 8;
  return { ...pm, bands, pageH, over: bottom > pm.pageH, gutter, top, W: gutter + pm.pageW + 16, H: top + pageH + 16 };
}

export default function ReportCanvas({ doc, sample, showSections, showRuler, sel, selSec, drag, onSelect, onSelectSec, onKey, svgRef, scale, place, onMenu, onOpen }) {
  const m = reportMetrics(doc, sample, showSections, showRuler);
  const { cell, pageW, pageH } = m;
  const fs = Math.min(cell / 0.6, 14);

  const rulerTicks = [];
  if (showRuler) for (let i = 0; i <= m.cols; i += 10) rulerTicks.push(i);

  const elShape = (el, band) => {
    const x0 = MARGIN + el.x * cell;
    const y0 = band.y + el.y * ROWH;
    const w = el.w * cell;
    const h = (el.type === 'box' ? el.h : 1) * ROWH;
    const cid = `rc-${el.id}-${band.sec.id}-${band.rep}`;
    const anchor = el.align === 'right' ? 'end' : el.align === 'center' ? 'middle' : 'start';
    const tx = el.align === 'right' ? x0 + w : el.align === 'center' ? x0 + w / 2 : x0;
    let body = null;
    if (el.type === 'line') body = <path d={`M${x0} ${y0 + ROWH / 2}H${x0 + w}`} stroke="#1c2b39" strokeWidth="1.2" />;
    else if (el.type === 'box') body = <rect x={x0} y={y0 + 1} width={w} height={h - 2} fill="none" stroke="#1c2b39" strokeWidth="1.2" />;
    else {
      let text = '';
      if (el.type === 'text') text = el.label;
      else if (el.type === 'var') text = varText(el.var, doc);
      else text = sample ? sampleText(el, band.rep) : `[${el.alias || el.label || 'DATA'}]`;
      body = (
        <g>
          <clipPath id={cid}><rect x={x0} y={y0} width={w} height={ROWH} /></clipPath>
          {el.type === 'data' && !sample && <rect x={x0} y={y0 + 1} width={w} height={ROWH - 2} fill="#ffffff" fillOpacity="0.7" stroke="#90a4ae" strokeDasharray="2 2" />}
          <text x={tx} y={y0 + ROWH - 4} fontSize={fs} fontFamily={MONO} fontWeight={el.bold ? 700 : 400} fill={el.type === 'data' && !sample ? '#37474f' : '#111'} textAnchor={anchor} clipPath={`url(#${cid})`} style={{ whiteSpace: 'pre' }} xmlSpace="preserve">{text}</text>
        </g>
      );
    }
    const first = band.rep === 0;
    const selected = sel === el.id && first;
    return (
      <g key={`${el.id}-${band.rep}`} data-el={el.id} tabIndex={first ? 0 : -1} role="button"
        aria-label={`${el.type} ${el.label || el.alias || el.var || ''} in ${band.sec.id}${selected ? ', selected' : ''}`}
        style={{ cursor: 'move', touchAction: 'none', outline: 'none' }}
        onPointerDown={(e) => { e.stopPropagation(); drag(e, 'move', el.id, { ux: cell, uy: ROWH }); }}
        onClick={(e) => { e.stopPropagation(); if (!place(e)) onSelect(el.id, band.sec.id); }}
        onContextMenu={(e) => onMenu(e, el.id)}
        onDoubleClick={(e) => { e.stopPropagation(); onOpen(el.id); }}
        onKeyDown={(e) => onKey(e, el.id)}>
        {body}
        <rect x={x0} y={y0} width={w} height={h} fill="transparent" />
        {selected && (
          <g data-ui="1">
            <rect x={x0 - 2} y={y0 - 1} width={w + 4} height={h + 2} fill="none" stroke={ACCENT} strokeWidth="2" strokeDasharray="4 2" pointerEvents="none" />
            <rect x={x0 + w - 4} y={el.type === 'box' ? y0 + h - 5 : y0 + ROWH / 2 - 5} width="9" height="9" rx="2" fill={ACCENT} stroke="#fff"
              style={{ cursor: el.type === 'box' ? 'nwse-resize' : 'ew-resize', touchAction: 'none' }}
              onPointerDown={(e) => { e.stopPropagation(); drag(e, el.type === 'box' ? 'resizeBoth' : 'resize', el.id, { ux: cell, uy: ROWH }); }} />
          </g>
        )}
      </g>
    );
  };

  return (
    <svg ref={svgRef} role="group" aria-label="Report layout canvas" viewBox={`0 0 ${m.W} ${m.H}`} width={m.W * scale} height={m.H * scale}
      style={{ display: 'block', maxWidth: 'none' }} onClick={(e) => { if (!place(e)) { onSelect(null); onSelectSec(null); } }} onContextMenu={(e) => onMenu(e, null)}>
      <rect x="0" y="0" width={m.W} height={m.H} fill="#eceff1" />
      <g transform={`translate(${m.gutter},${m.top})`}>
        {showRuler && (
          <g data-ui="1" fontFamily="Arial, sans-serif" fontSize="9" fill="#546e7a">
            <path d={`M${MARGIN} -4H${MARGIN + m.cols * cell}`} stroke="#90a4ae" />
            {rulerTicks.map((i) => (
              <g key={i}><path d={`M${MARGIN + i * cell} -9v10`} stroke="#90a4ae" /><text x={MARGIN + i * cell + 2} y="-11">{i}</text></g>
            ))}
          </g>
        )}
        <rect x="3" y="3" width={pageW} height={pageH} fill="#b0bec5" fillOpacity="0.5" />
        <rect x="0" y="0" width={pageW} height={pageH} fill="#ffffff" stroke="#b0bec5" />
        <rect data-ui="1" x={MARGIN} y={MARGIN} width={pageW - 2 * MARGIN} height={pageH - 2 * MARGIN} fill="none" stroke="#cfd8dc" strokeDasharray="3 4" pointerEvents="none" />

        {m.bands.map((b, i) => {
          const info = SECTION_INFO[b.sec.id];
          const selected = selSec === b.sec.id && b.rep === 0;
          return (
            <g key={i}>
              <rect x={MARGIN - 6} y={b.y} width={pageW - 2 * MARGIN + 12} height={b.h} fill={info.bg} fillOpacity="0.75" stroke={info.fg} strokeOpacity="0.45" strokeDasharray="4 3"
                style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); if (!place(e)) { onSelect(null); onSelectSec(b.sec.id); } }} onContextMenu={(e) => onMenu(e, null, b.sec.id)} onDoubleClick={(e) => { e.stopPropagation(); onOpen(null, b.sec.id); }} />
              {showSections && b.rep === 0 && (
                <g style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); if (!place(e)) { onSelect(null); onSelectSec(b.sec.id); } }} onContextMenu={(e) => onMenu(e, null, b.sec.id)} onDoubleClick={(e) => { e.stopPropagation(); onOpen(null, b.sec.id); }}>
                  <rect x={-m.gutter + 6} y={b.y} width={m.gutter - 14} height={b.h} rx="4" fill={info.fg} />
                  <text x={-m.gutter + 14} y={b.y + 15} fontSize="11.5" fontWeight="700" fill="#fff" fontFamily="Arial, Helvetica, sans-serif">{info.name}</text>
                  {b.h >= 34 && <text x={-m.gutter + 14} y={b.y + 29} fontSize="10" fill="#fff" fillOpacity="0.9" fontFamily="Arial, Helvetica, sans-serif">{`${b.sec.rows} rows`}</text>}
                </g>
              )}
              {selected && <rect data-ui="1" x={MARGIN - 8} y={b.y - 1} width={pageW - 2 * MARGIN + 16} height={b.h + 2} fill="none" stroke={ACCENT} strokeWidth="2" pointerEvents="none" />}
            </g>
          );
        })}
        {m.bands.map((b) => b.sec.elements.filter((e) => e.y < b.sec.rows).map((e) => elShape(e, b)))}
      </g>
    </svg>
  );
}
