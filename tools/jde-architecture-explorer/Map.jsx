import { useState, useEffect, useRef } from 'react';
import { COMPONENTS } from './components.js';
import { KINDS, NODES, EDGES, SCENARIOS } from './map.js';

const W = 150;
const H = 46;
const byId = Object.fromEntries(NODES.map((n) => [n[0], { id: n[0], label: n[1], x: n[2], y: n[3], comp: n[4] }]));
const kindLabel = Object.fromEntries(KINDS);
const edgeKey = (a, b) => [a, b].sort().join('|');
const NEED = { core: 'Core', optional: 'Optional', info: 'Overview' };

// Point on the border of a node's box, on the line towards another point.
function border(n, tx, ty, pad = 3) {
  const dx = tx - n.x;
  const dy = ty - n.y;
  const t = Math.min((W / 2 + pad) / Math.abs(dx || 1e-6), (H / 2 + pad) / Math.abs(dy || 1e-6));
  return [n.x + dx * t, n.y + dy * t];
}

function edgeGeom(e) {
  const a = byId[e[0]];
  const b = byId[e[1]];
  const [x1, y1] = border(a, b.x, b.y);
  const [x2, y2] = border(b, a.x, a.y, 5);
  return { x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}

export function connectionsOf(id) {
  return EDGES.filter((e) => e[0] === id || e[1] === id).map((e) => {
    const out = e[0] === id;
    return { other: out ? e[1] : e[0], out, kind: e[2], label: e[3], why: e[4] };
  });
}

export function MapView({ onOpenGuide }) {
  const [sel, setSel] = useState(null);
  const [scn, setScn] = useState(null);
  const [step, setStep] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [off, setOff] = useState([]);
  const [showOpt, setShowOpt] = useState(false);
  const [zoom, setZoom] = useState(0.75);
  const [sidePct, setSidePct] = useState(30);
  const layoutRef = useRef(null);
  const wrapRef = useRef(null);
  const [mapH, setMapH] = useState(null);
  const clampH = (v) => Math.max(200, Math.min(1400, Math.round(v)));
  const hMove = (ev) => {
    if (ev.buttons !== 1 || !wrapRef.current) return;
    setMapH(clampH(ev.clientY - wrapRef.current.getBoundingClientRect().top));
  };
  const hKey = (ev) => {
    const cur = mapH ?? (wrapRef.current ? wrapRef.current.getBoundingClientRect().height : 400);
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setMapH(clampH(cur + 40)); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setMapH(clampH(cur - 40)); }
    else if (ev.key === 'Home') { ev.preventDefault(); setMapH(null); }
  };
  const clampPct = (v) => Math.max(20, Math.min(60, Math.round(v)));
  const dragMove = (ev) => {
    if (ev.buttons !== 1 || !layoutRef.current) return;
    const r = layoutRef.current.getBoundingClientRect();
    setSidePct(clampPct(((r.right - ev.clientX) / r.width) * 100));
  };
  const dragKey = (ev) => {
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); setSidePct((v) => clampPct(v + 2)); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); setSidePct((v) => clampPct(v - 2)); }
    else if (ev.key === 'Home') { ev.preventDefault(); setSidePct(30); }
  };
  const zin = () => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)));
  const zout = () => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
  const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scenario = SCENARIOS.find((s) => s.id === scn);

  // Auto-advance while playing.
  useEffect(() => {
    if (!playing || !scenario) return undefined;
    const t = setTimeout(() => {
      if (step === null) setStep(0);
      else if (step < scenario.steps.length - 1) setStep(step + 1);
      else setPlaying(false);
    }, 2600);
    return () => clearTimeout(t);
  }, [playing, step, scenario]);

  const isCore = (id) => { const c = byId[id].comp; return !!c && COMPONENTS.find((x) => x.id === c).need === 'core'; };
  const extra = new Set();
  if (scenario) scenario.steps.forEach(([a, b]) => { extra.add(a); extra.add(b); });
  else if (sel) { extra.add(sel); connectionsOf(sel).forEach((c) => extra.add(c.other)); }
  const nodeShown = (id) => showOpt || isCore(id) || extra.has(id);
  const edgeShown = (e) => !off.includes(e[2]) && nodeShown(e[0]) && nodeShown(e[1]);
  const shownCount = NODES.filter((n) => nodeShown(n[0])).length;

  let hot = new Set();
  let nodesHot = new Set();
  if (scenario) {
    const steps = step === null ? scenario.steps : [scenario.steps[step]];
    steps.forEach(([a, b]) => { hot.add(edgeKey(a, b)); nodesHot.add(a); nodesHot.add(b); });
  } else if (sel) {
    EDGES.forEach((e) => { if (e[0] === sel || e[1] === sel) { hot.add(edgeKey(e[0], e[1])); nodesHot.add(e[0]); nodesHot.add(e[1]); } });
  }
  const focusing = hot.size > 0;

  const pick = (id) => { setScn(null); setStep(null); setPlaying(false); setSel(id === sel && !scn ? null : id); };
  const chooseScn = (id) => { setStep(null); setPlaying(false); setScn(id || null); };
  const toggleKind = (k) => setOff((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const play = () => { if (playing) { setPlaying(false); return; } if (step === null || step === scenario.steps.length - 1) setStep(0); setPlaying(true); };

  const comp = sel && byId[sel].comp ? COMPONENTS.find((c) => c.id === byId[sel].comp) : null;
  const conns = sel ? connectionsOf(sel) : [];

  // Path of the moving dot for the current step.
  let dotPath = null;
  let dotEnd = null;
  if (scenario && step !== null) {
    const [a, b] = scenario.steps[step];
    const A = byId[a];
    const B = byId[b];
    const [x1, y1] = border(A, B.x, B.y, 0);
    const [x2, y2] = border(B, A.x, A.y, 0);
    dotPath = `M${x1},${y1} L${x2},${y2}`;
    dotEnd = [x2, y2];
  }

  return (
    <section className="card" aria-labelledby="h-map">
      <h2 id="h-map" className="sr-only">Interactive connection map</h2>
      <p className="note">Select a component to see its connections, or pick a scenario to follow a request.</p>

      <div className="map-layout" ref={layoutRef} style={{ '--side': sidePct }}>
        <div className="map-main">
          <div className="map-key">
            <div role="group" aria-label="Connection types to show">
              <ul className="arch-legend">
                {KINDS.map(([k, l]) => (
                  <li key={k}>
                    <button type="button" id={'kind-' + k} className={'arch-kind k-' + k} aria-pressed={!off.includes(k)} onClick={() => toggleKind(k)} title={(off.includes(k) ? 'Show ' : 'Hide ') + l + ' lines'}>
                      <svg width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" className={'arch-line k-' + k} /></svg>
                      {l}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="map-tools">
              <label className="map-check">
                <input type="checkbox" id="opt-toggle" checked={showOpt} onChange={(e) => setShowOpt(e.target.checked)} />
                Optional components
              </label>
              <div className="seg arch-zoom" role="group" aria-label="Map size">
                <button type="button" id="zoom-out" onClick={zout} disabled={zoom <= 0.5} aria-label="Zoom out">−</button>
                <button type="button" id="zoom-fit" onClick={() => setZoom(1)} aria-pressed={zoom === 1}>Fit</button>
                <button type="button" id="zoom-in" onClick={zin} disabled={zoom >= 2.5} aria-label="Zoom in">+</button>
                <span className="muted" role="status" aria-live="polite">{Math.round(zoom * 100)}% · {shownCount} of {NODES.length} shown</span>
              </div>
            </div>
          </div>
          <div className="arch-scroll arch-map-wrap" ref={wrapRef} style={mapH ? { height: mapH } : undefined} tabIndex={0} role="region" aria-label="Connection map, scrolls when zoomed in">
            <svg className={'arch-map' + (zoom === 1 ? ' fit' : '')} style={{ width: zoom * 100 + '%' }} viewBox="0 0 1000 590" role="group" aria-label="Map of JD Edwards EnterpriseOne components and how they connect">
              <defs>
                {KINDS.map(([k]) => (
                  <marker key={k} id={'ah-' + k} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0,0 L10,5 L0,10 z" className={'arch-head k-' + k} />
                  </marker>
                ))}
              </defs>
              {EDGES.filter(edgeShown).map((e) => {
                const g = edgeGeom(e);
                const isHot = hot.has(edgeKey(e[0], e[1]));
                return (
                  <g key={e[0] + e[1]} className={'arch-edge' + (isHot ? ' hot' : focusing ? ' dim' : '')}>
                    <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} className={'arch-line k-' + e[2]} markerEnd={`url(#ah-${e[2]})`} />
                    {isHot && !scenario && (
                      <text x={g.mx} y={g.my} className="arch-elabel" textAnchor="middle" dominantBaseline="middle">{e[3]}</text>
                    )}
                  </g>
                );
              })}
              {NODES.filter((n) => nodeShown(n[0])).map((n) => {
                const o = byId[n[0]];
                const comp2 = o.comp ? COMPONENTS.find((c) => c.id === o.comp) : null;
                const cls = 'arch-node' + (comp2 ? ' need-' + comp2.need : ' need-ext') + (sel === o.id && !scn ? ' sel' : '') + (focusing && !nodesHot.has(o.id) ? ' dim' : '');
                return (
                  <g key={o.id} className={cls} tabIndex={0} role="button" aria-pressed={sel === o.id && !scn}
                    aria-label={o.label + (comp2 ? ', ' + NEED[comp2.need] : '')}
                    id={'node-' + o.id}
                    onClick={() => pick(o.id)}
                    onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(o.id); } }}>
                    <rect x={o.x - W / 2} y={o.y - H / 2} width={W} height={H} rx="9" />
                    <text x={o.x} y={o.y} textAnchor="middle" dominantBaseline="central">{o.label}</text>
                  </g>
                );
              })}
              {scenario && (() => {
                const list = (step === null ? scenario.steps.map((st, i) => [st, i]) : [[scenario.steps[step], step]]);
                const groups = {};
                list.forEach(([st, i]) => { (groups[edgeKey(st[0], st[1])] ||= []).push([st, i]); });
                return Object.values(groups).flatMap((g) => g.map(([st, i], j) => {
                  const [p, q] = [st[0], st[1]].sort();
                  const A = byId[p];
                  const B = byId[q];
                  const t = 0.5 + (j - (g.length - 1) / 2) * 0.2;
                  const x = A.x + (B.x - A.x) * t;
                  const y = A.y + (B.y - A.y) * t;
                  return (
                    <g key={'d' + i} className="arch-stepdot" aria-hidden="true">
                      <circle cx={x} cy={y} r="12" />
                      <text x={x} y={y} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
                    </g>
                  );
                }));
              })()}
              {dotPath && reduced && <circle cx={dotEnd[0]} cy={dotEnd[1]} r="7" className="arch-traveler" aria-hidden="true" />}
              {dotPath && !reduced && (
                <circle key={scn + step} r="7" className="arch-traveler" aria-hidden="true">
                  <animateMotion dur="1.8s" repeatCount="indefinite" path={dotPath} />
                </circle>
              )}
            </svg>
          </div>
          <div className="map-vsplit" role="separator" aria-orientation="horizontal" tabIndex={0} id="map-vsplit"
            aria-label="Resize map height. Use the up and down arrow keys, Home to reset."
            aria-valuemin={200} aria-valuemax={1400} aria-valuenow={mapH ?? 0} aria-valuetext={mapH ? mapH + ' pixels tall' : 'automatic height'}
            onPointerDown={(ev) => ev.currentTarget.setPointerCapture(ev.pointerId)}
            onPointerMove={hMove} onKeyDown={hKey} onDoubleClick={() => setMapH(null)} title="Drag to resize the map height. Double-click to reset." />
        </div>

        <div className="map-split" role="separator" aria-orientation="vertical" tabIndex={0} id="map-split"
          aria-label="Resize map and details panel. Use the left and right arrow keys, Home to reset."
          aria-valuemin={20} aria-valuemax={60} aria-valuenow={sidePct} aria-valuetext={sidePct + '% for details'}
          onPointerDown={(ev) => ev.currentTarget.setPointerCapture(ev.pointerId)}
          onPointerMove={dragMove} onKeyDown={dragKey} onDoubleClick={() => setSidePct(30)} title="Drag to resize. Double-click to reset." />
        <aside className="map-side" aria-label="Details" aria-live="polite">
          {sel && !scenario ? (
            <>
              <button type="button" className="linkbtn scn-back" onClick={() => setSel(null)}>‹ All scenarios</button>
              <p className="eyebrow">{comp ? NEED[comp.need] + ' · ' + comp.group : 'Outside EnterpriseOne'}</p>
              <h3 id="h-node">{byId[sel].label}</h3>
              {comp ? <p>{comp.summary[0]}</p> : <p>Other applications, mobile apps, devices and partners. They reach EnterpriseOne through the integration components and receive events from it.</p>}
              <h4>Connected to</h4>
              <ul className="arch-conns">
                {conns.map((c) => (
                  <li key={c.other + c.label}>
                    <button type="button" onClick={() => pick(c.other)}>
                      <span className={'arch-kindtag k-' + c.kind}>{kindLabel[c.kind]}</span>
                      <span>{c.out ? 'To' : 'From'} <strong>{byId[c.other].label}</strong> · {c.label}</span>
                    </button>
                    <p className="muted">{c.why}</p>
                  </li>
                ))}
              </ul>
              {comp && <button type="button" id="open-guide" onClick={() => onOpenGuide(comp.id)}>Read the full write-up</button>}
            </>
          ) : (
            <>
              <h3 id="h-scn">Follow a request</h3>
              <p className="note">Open a scenario to trace it step by step, or select a component on the map.</p>
              <ul className="scn-list">
                {SCENARIOS.map((s) => (
                  <li key={s.id} className={scn === s.id ? 'open' : ''}>
                    <button type="button" id={'scn-' + s.id} className="scn-head" aria-expanded={scn === s.id} onClick={() => chooseScn(scn === s.id ? '' : s.id)}>
                      <span>{s.title}</span><small>{s.steps.length} steps</small>
                    </button>
                    {scn === s.id && (
                      <div className="scn-body">
                  <div className="seg">
                    <button type="button" id="scn-play" onClick={play}>{playing ? 'Pause' : 'Play'}</button>
                    <button type="button" id="scn-prev" disabled={step === null || step === 0} onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }}>Previous</button>
                    <button type="button" id="scn-next" disabled={step === scenario.steps.length - 1} onClick={() => { setPlaying(false); setStep((s) => (s === null ? 0 : s + 1)); }}>Next</button>
                    <button type="button" id="scn-all" aria-pressed={step === null} onClick={() => { setPlaying(false); setStep(null); }}>All steps</button>
                  </div>
                  <ol className="arch-flow">
                    {scenario.steps.map(([a, b, t], i) => (
                      <li key={i} className={step === i ? 'cur' : ''}>
                        <span className="arch-step" aria-hidden="true">{i + 1}</span>
                        <div><strong>{byId[a].label} → {byId[b].label}</strong><br />{t}</div>
                      </li>
                    ))}
                  </ol>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
        <p className="arch-key note">
          <span className="arch-swatch need-core" aria-hidden="true" /> Core
          <span className="arch-swatch need-optional" aria-hidden="true" /> Optional
          <span className="arch-swatch need-ext" aria-hidden="true" /> Outside EnterpriseOne.
          Core and Optional are my own labels.
        </p>
    </section>
  );
}

// Small hub-and-spoke picture for one component: inbound on the left, outbound on the right.
export function MiniMap({ compId, onOpen }) {
  const nodeId = NODES.find((n) => n[4] === compId)?.[0];
  if (!nodeId) return null;
  const conns = connectionsOf(nodeId);
  if (!conns.length) return null;
  const left = conns.filter((c) => !c.out);
  const right = conns.filter((c) => c.out);
  const rows = Math.max(left.length, right.length, 1);
  const rh = 50;
  const h = rows * rh + 10;
  const cy = h / 2;
  const slot = (i, n) => cy + (i - (n - 1) / 2) * rh;
  const me = byId[nodeId];
  const box = (c, side, i, n) => {
    const y = slot(i, n);
    const o = byId[c.other];
    const x = side === 'l' ? 4 : 476;
    const targetable = o.comp;
    return (
      <g key={c.other + c.label} className={'arch-node mini' + (targetable ? '' : ' need-ext')} tabIndex={targetable ? 0 : -1} role={targetable ? 'button' : 'img'}
        aria-label={`${side === 'l' ? 'From' : 'To'} ${o.label}, ${c.label}`}
        onClick={() => targetable && onOpen(o.comp)}
        onKeyDown={(ev) => { if (targetable && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); onOpen(o.comp); } }}>
        <rect x={x} y={y - 19} width="160" height="38" rx="8" />
        <text x={x + 80} y={y - 5} textAnchor="middle" className="t1">{o.label}</text>
        <text x={x + 80} y={y + 10} textAnchor="middle" className="t2">{c.label}</text>
      </g>
    );
  };
  return (
    <svg className="arch-mini" viewBox={`0 0 640 ${h}`} role="group" aria-label={`How ${me.label} connects to other components`}>
      <defs>
        {KINDS.map(([k]) => (
          <marker key={k} id={`mh-${compId}-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className={'arch-head k-' + k} />
          </marker>
        ))}
      </defs>
      {left.map((c, i) => <line key={'l' + i} x1="164" y1={slot(i, left.length)} x2="244" y2={cy} className={'arch-line k-' + c.kind} markerEnd={`url(#mh-${compId}-${c.kind})`} />)}
      {right.map((c, i) => <line key={'r' + i} x1="396" y1={cy} x2="472" y2={slot(i, right.length)} className={'arch-line k-' + c.kind} markerEnd={`url(#mh-${compId}-${c.kind})`} />)}
      <g className="arch-node sel mini">
        <rect x="245" y={cy - 23} width="150" height="46" rx="9" />
        <text x="320" y={cy} textAnchor="middle" dominantBaseline="central">{me.label}</text>
      </g>
      {left.map((c, i) => box(c, 'l', i, left.length))}
      {right.map((c, i) => box(c, 'r', i, right.length))}
    </svg>
  );
}
