import { useState } from 'react';
import { MVC, FLOW } from './arch.js';

// Positions on an 900 x 330 canvas.
const N = {
  user: { label: 'You (browser)', x: 110, y: 40, w: 170, role: null },
  view: { label: 'View', x: 110, y: 170, w: 170, role: 'View' },
  ctrl: { label: 'Controller', x: 450, y: 170, w: 170, role: 'Controller' },
  model: { label: 'Model', x: 790, y: 170, w: 170, role: 'Model' },
  db: { label: 'Database', x: 790, y: 295, w: 170, role: null },
};
const H = 46;
// from, to, label, kind (reuses the map's line styles), y offset for two-way pairs
const E = [
  ['user', 'view', 'Click OK', 'web', 0],
  ['view', 'user', 'Refreshed screen', 'web', 0, 1],
  ['view', 'ctrl', 'User action', 'logic', -11],
  ['ctrl', 'view', 'Update grid and messages', 'logic', 11],
  ['ctrl', 'model', 'Call business function', 'logic', -11],
  ['model', 'ctrl', 'Result or error', 'logic', 11],
  ['model', 'db', 'SQL through data access', 'data', 0],
  ['db', 'model', 'Rows or status', 'data', 0, 1],
];
// Which nodes and edges light up at each FLOW step (indices into E).
const STEP = [
  { nodes: ['user', 'view'], edges: [0] },
  { nodes: ['view', 'ctrl'], edges: [2] },
  { nodes: ['ctrl', 'model'], edges: [4] },
  { nodes: ['model'], edges: [] },
  { nodes: ['model', 'db'], edges: [6] },
  { nodes: ['db', 'model'], edges: [7] },
  { nodes: ['model', 'ctrl', 'view', 'user'], edges: [5, 3, 1] },
];

function geom(e) {
  const a = N[e[0]];
  const b = N[e[1]];
  const off = e[4];
  const horiz = a.y === b.y;
  if (horiz) {
    const dir = b.x > a.x ? 1 : -1;
    return { x1: a.x + dir * (a.w / 2), y1: a.y + off, x2: b.x - dir * (b.w / 2 + 4), y2: b.y + off };
  }
  const dir = b.y > a.y ? 1 : -1;
  const sx = e[5] ? 14 : -14;
  return { x1: a.x + sx, y1: a.y + dir * (H / 2), x2: b.x + sx, y2: b.y - dir * (H / 2 + 4) };
}

export default function Mvc() {
  const [role, setRole] = useState('Controller');
  const [step, setStep] = useState(null);
  const active = step === null ? null : STEP[step];
  const cur = MVC.find((m) => m.role === role);
  const pickRole = (r) => { setStep(null); setRole(r); };
  return (
    <div className="stack">
      <section className="card" aria-labelledby="h-mvc">
        <h2 id="h-mvc">MVC architecture in JDE</h2>
        <p className="note">Interactive applications follow the Model, View, Controller pattern on top of the server layers. Select a part to see what it is in JDE, or step through what happens when a user clicks OK. Batch programs skip the view and run on the logic server.</p>
        <div className="seg" role="group" aria-label="Walk through a click on OK">
          <button type="button" id="mvc-start" aria-pressed={step !== null} onClick={() => setStep(step === null ? 0 : null)}>{step === null ? 'Step through a click on OK' : 'Stop walkthrough'}</button>
          <button type="button" id="mvc-prev" disabled={step === null || step === 0} onClick={() => setStep((s) => s - 1)}>Previous</button>
          <button type="button" id="mvc-next" disabled={step === null || step === FLOW.length - 1} onClick={() => setStep((s) => s + 1)}>Next</button>
        </div>
        <div className="arch-scroll arch-map-wrap" tabIndex={0} role="region" aria-label="MVC diagram, scrolls sideways on small screens">
          <svg className="arch-map mvc-svg" viewBox="0 0 900 335" role="group" aria-label="Model, view and controller and how a request moves between them">
            <defs>
              {['web', 'logic', 'data'].map((k) => (
                <marker key={k} id={'mv-' + k} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" className={'arch-head k-' + k} />
                </marker>
              ))}
            </defs>
            <rect x="10" y="120" width="880" height="100" rx="14" className="mvc-zone" />
            <text x="22" y="138" className="mvc-zonetext">Application: model, view and controller</text>
            {E.map((e, i) => {
              const g = geom(e);
              const hot = active ? active.edges.includes(i) : false;
              const mx = (g.x1 + g.x2) / 2;
              const my = (g.y1 + g.y2) / 2;
              const vertical = N[e[0]].y !== N[e[1]].y;
              return (
                <g key={i} className={'arch-edge' + (hot ? ' hot' : active ? ' dim' : '')}>
                  <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} className={'arch-line k-' + e[3]} markerEnd={`url(#mv-${e[3]})`} />
                  <text x={vertical ? mx + (e[5] ? 20 : -20) : mx} y={vertical ? my : my + (e[4] < 0 ? -9 : e[4] > 0 ? 14 : -9)} textAnchor={vertical ? (e[5] ? 'start' : 'end') : 'middle'} className="arch-elabel mvc-elabel">{e[2]}</text>
                </g>
              );
            })}
            {Object.entries(N).map(([id, n]) => {
              const sel = !active && n.role === role;
              const on = active ? active.nodes.includes(id) : true;
              const clickable = !!n.role;
              return (
                <g key={id} className={'arch-node' + (n.role ? ' need-core' : ' need-ext') + (sel || (active && on && n.role) ? ' sel' : '') + (active && !on ? ' dim' : '')}
                  tabIndex={clickable ? 0 : -1} role={clickable ? 'button' : 'img'} aria-label={n.label}
                  aria-pressed={clickable ? sel : undefined}
                  style={clickable ? undefined : { cursor: 'default' }}
                  onClick={() => clickable && pickRole(n.role)}
                  onKeyDown={(ev) => { if (clickable && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pickRole(n.role); } }}>
                  <rect x={n.x - n.w / 2} y={n.y - H / 2} width={n.w} height={H} rx="9" />
                  <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central">{n.label}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {active ? (
        <section className="card" aria-labelledby="h-mvcstep" aria-live="polite">
          <p className="eyebrow">Step {step + 1} of {FLOW.length}</p>
          <h2 id="h-mvcstep">{FLOW[step].who}</h2>
          <p>{FLOW[step].what}</p>
        </section>
      ) : (
        <section className="card arch-detail" aria-labelledby="h-mvcrole" aria-live="polite">
          <p className="eyebrow">{cur.jde}</p>
          <h2 id="h-mvcrole">{cur.role}</h2>
          <p>{cur.does}</p>
        </section>
      )}

      <section className="card" aria-labelledby="h-mvcsteps">
        <h2 id="h-mvcsteps">What happens when you click OK</h2>
        <ol className="arch-flow">
          {FLOW.map((s, i) => (
            <li key={i} className={step === i ? 'cur' : ''}>
              <span className="arch-step" aria-hidden="true">{i + 1}</span>
              <div><strong>{s.who}</strong><br />{s.what}</div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
