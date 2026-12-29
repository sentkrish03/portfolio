import { useEffect, useRef, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { LAYERS, MVC, FLOW, SERVERS, BIG, SIDES } from './arch.js';
import { COMPONENTS, GROUP_ORDER, INTRO, OS } from './components.js';
import { MapView, MiniMap } from './Map.jsx';
import Mvc from './Mvc.jsx';

const VIEWS = [['map', 'Connection map'], ['big', 'Big picture'], ['layers', 'Layers'], ['flow', 'MVC architecture'], ['servers', 'Servers'], ['guide', 'Full guide'], ['matrix', 'Platforms']];

function Layers() {
  const [sel, setSel] = useState('logic');
  const cur = LAYERS.find((l) => l.id === sel);
  const text = LAYERS.map((l) => `${l.name} (${l.tag}): ${l.what}`).join('\n');
  return (
    <div className="arch-grid">
      <section className="card" aria-labelledby="h-layers">
        <h2 id="h-layers">Layers, top to bottom</h2>
        <p className="note">Choose a layer to see what lives there. Arrows show the direction a request normally travels.</p>
        <ol className="arch-stack">
          {LAYERS.map((l, i) => (
            <li key={l.id}>
              <button type="button" id={'layer-' + l.id} aria-pressed={sel === l.id} className="arch-layer" data-l={l.id} onClick={() => setSel(l.id)}>
                <span className="arch-name">{l.name}</span>
                <span className="arch-tag">{l.tag}</span>
              </button>
              {i < LAYERS.length - 1 && <span className="arch-arrow" aria-hidden="true">↕</span>}
            </li>
          ))}
        </ol>
        <CopyBtn text={text} label="Copy outline" />
      </section>
      <section className="card arch-detail" aria-labelledby="h-detail" aria-live="polite">
        <p className="eyebrow">{cur.tag}</p>
        <h2 id="h-detail">{cur.name}</h2>
        <p>{cur.what}</p>
        <h3>What runs here</h3>
        <ul>{cur.runs.map((r) => <li key={r}>{r}</li>)}</ul>
        <h3>Talks to</h3>
        <p>{cur.talksTo}</p>
        <h3>Good to know</h3>
        <ul>{cur.notes.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>
    </div>
  );
}

function Flow() {
  const name = (id) => LAYERS.find((l) => l.id === id).name;
  return (
    <div className="stack">
      <section className="card" aria-labelledby="h-mvc">
        <h2 id="h-mvc">Model, view and controller in JDE</h2>
        <p className="note">Interactive applications follow the MVC pattern on top of the layers. Batch programs skip the view and run on the logic server.</p>
        <div className="arch-mvc">
          {MVC.map((m) => (
            <article key={m.role} className="rec">
              <h3>{m.role}</h3>
              <p className="eyebrow">{m.jde}</p>
              <p>{m.does}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="card" aria-labelledby="h-flow">
        <h2 id="h-flow">What happens when you click OK</h2>
        <ol className="arch-flow">
          {FLOW.map((s, i) => (
            <li key={i}>
              <span className="arch-step" aria-hidden="true">{i + 1}</span>
              <div><strong>{s.who}</strong> <span className="muted">· {name(s.layer)} layer</span><br />{s.what}</div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const ITEM = {
  'Financials': 'General ledger, payables, receivables, fixed assets and the other money-related modules.',
  'Manufacturing': 'Planning, shop floor, product data and costing for companies that make things.',
  'Asset management': 'Equipment, maintenance work orders and the life of physical assets.',
  'Supply management': 'Purchasing, inventory, warehousing, sales orders and transportation.',
  'Project management': 'Project costing, billing and resource tracking.',
  'CRM': 'Customer and sales information, service and support.',
  'Health and safety': 'Incident, compliance and environmental tracking.',
  'HCM': 'Human capital management: employees, payroll, benefits and time.',
  'One-click installation': 'Tooling that installs and updates the servers and clients with little manual work.',
  'Integrations and orchestrations': 'Orchestrator, AIS and the business services that connect JDE to other systems.',
  'Extensibility frameworks': 'Ways to extend JDE without changing the delivered code, such as custom forms and personalisation.',
  'User experience and reporting': 'The web interface, One View Reporting and BI Publisher output.',
  'Development tools and lifecycle management': 'The development client, Object Management Workbench and the packaging and deployment tools.',
  'EnterpriseOne servers (database, enterprise, web tier, clients)': 'The logical servers described in the other views: database, enterprise, HTML and the rest.',
  'Operating system': 'Linux, Windows, UNIX variants or IBM i, depending on the component.',
  'Virtualization and containers': 'Virtual machines and containers can host any of the logical servers.',
  'Hardware': 'Physical or cloud-provided compute, storage and network.',
  'On premises or cloud': 'The architecture is the same in your own data centre or in a cloud.',
  'Generic middleware': 'Connects EnterpriseOne with other platforms and standards.',
  'Other enterprise and third-party applications': 'Outside systems that exchange data with JDE through the integration layer.',
};

function Big() {
  const [sel, setSel] = useState({ band: 'EnterpriseOne Tools', item: null });
  const pickBand = (band) => setSel({ band, item: null });
  const pickItem = (band, item) => setSel({ band, item });
  const pickSide = (t) => setSel({ band: null, item: t });
  const band = BIG.find((b) => b.band === sel.band);
  const side = SIDES.find(([t]) => t === sel.item);
  const toolsOn = sel.band === 'EnterpriseOne Tools' || sel.item === SIDES[0][0] || sel.item === SIDES[1][0];
  return (
    <section className="card" aria-labelledby="h-big">
      <h2 id="h-big">The big picture</h2>
      <p className="note">Tools sits between the applications and the platforms. That is how the same application runs on different databases, operating systems and hosting choices. Select a layer or any item in it for an explanation.</p>
      <div className="big-map">
        <div className="big-stack">
          {BIG.map((b, i) => (
            <div key={b.band} className="big-wrap">
              <div className={'big-band bb-' + i + (sel.band === b.band ? ' sel' : '')}>
                <button type="button" className="big-title" aria-pressed={sel.band === b.band && !sel.item} onClick={() => pickBand(b.band)}>{b.band}</button>
                <ul className="big-items">
                  {b.items.map((it) => (
                    <li key={it}><button type="button" aria-pressed={sel.band === b.band && sel.item === it} onClick={() => pickItem(b.band, it)}>{it}</button></li>
                  ))}
                </ul>
              </div>
              {i < BIG.length - 1 && <div className="big-link" aria-hidden="true">{i === 0 ? '▲ built on Tools ▼' : '▲ Tools runs on ▼'}</div>}
            </div>
          ))}
        </div>
        <div className={'big-side' + (toolsOn ? ' on' : '')}>
          {SIDES.map(([t]) => (
            <div key={t} className="big-sidewrap">
              <button type="button" className={'big-sidebtn' + (sel.item === t ? ' sel' : '')} aria-pressed={sel.item === t} onClick={() => pickSide(t)}>{t}</button>
              <span className="big-sidelink" aria-hidden="true">◀ ▶ integrates with Tools</span>
            </div>
          ))}
        </div>
      </div>
      <div className="arch-detail" aria-live="polite" id="big-detail">
        {side ? (
          <><p className="eyebrow">Outside the layers</p><h3>{side[0]}</h3><p>{side[1]}</p></>
        ) : band ? (
          <><p className="eyebrow">{sel.item ? band.band : 'Layer'}</p><h3>{sel.item || band.band}</h3><p>{sel.item ? ITEM[sel.item] : band.note}</p>
            {sel.item && <p className="muted">{band.note}</p>}</>
        ) : null}
      </div>
      <p className="note">The servers you see in diagrams are logical components. Several can share one machine, or each can run in its own virtual machine or container.</p>
    </section>
  );
}

const GUIDE_URL = 'https://docs.oracle.com/en/applications/jd-edwards/cross-product/9.2/eoihs/index.html';
const NEED = { core: 'Core', optional: 'Optional', info: 'Overview' };

function Guide({ focus, onFocus }) {
  const [q, setQ] = useState('');
  const [openAll, setOpenAll] = useState(false);
  useEffect(() => {
    if (!focus) return;
    const el = document.getElementById('c-' + focus);
    if (el) { el.open = true; el.scrollIntoView({ block: 'start' }); const sm = el.querySelector('summary'); if (sm) sm.focus({ preventScroll: true }); }
  }, [focus]);
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = (c) => [c.name, c.group, ...c.summary, ...c.points, c.arch, c.platNote || '', ...c.refs].join(' ').toLowerCase();
  const shown = COMPONENTS.filter((c) => terms.every((t) => hay(c).includes(t)));
  return (
    <div className="stack">
      <section className="card" aria-labelledby="h-guide">
        <h2 id="h-guide">Full guide, component by component</h2>
        {INTRO.map((t) => <p key={t}>{t}</p>)}
        <p className="note">Written in my own words from Oracle's 9.2 System Overview Guide, which remains the authoritative source: <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">open the guide on docs.oracle.com</a>. Core and Optional labels are my own reading, not Oracle's.</p>
        <label>Search the guide
          <input type="search" id="guide-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="for example: WebLogic, LDAP, F98OWSEC, REST" />
        </label>
        <nav aria-label="Guide sections"><ul className="chips arch-toc">
          {GROUP_ORDER.map((g) => <li key={g}><a href={'#g-' + g.replace(/\W+/g, '-')}>{g}</a></li>)}
        </ul></nav>
        <div className="seg">
          <button type="button" id="guide-expand" onClick={() => setOpenAll(true)}>Expand all</button>
          <button type="button" id="guide-collapse" onClick={() => setOpenAll(false)}>Collapse all</button>
        </div>
        <p className="note" role="status" aria-live="polite">{shown.length} of {COMPONENTS.length} components shown.</p>
      </section>
      {GROUP_ORDER.map((g) => {
        const items = shown.filter((c) => c.group === g);
        if (!items.length) return null;
        return (
          <section key={g} className="card" aria-labelledby={'g-' + g.replace(/\W+/g, '-')}>
            <h2 id={'g-' + g.replace(/\W+/g, '-')}>{g}</h2>
            {items.map((c) => (
              <details key={c.id + (openAll || terms.length || focus === c.id ? 'o' : 'c')} className="arch-comp" id={'c-' + c.id} open={openAll || terms.length > 0 || focus === c.id}>
                <summary><span>{c.name}</span><span className="count">{NEED[c.need]}</span></summary>
                <div className="arch-comp-body">
                  {c.summary.map((t) => <p key={t}>{t}</p>)}
                  {c.points.length > 0 && <ul>{c.points.map((t) => <li key={t}>{t}</li>)}</ul>}
                  {c.arch && <><h4>Architecture</h4><p>{c.arch}</p></>}
                  <MiniMap compId={c.id} onOpen={onFocus} />
                  {(c.plat.length > 0 || c.platNote) && <><h4>Platforms</h4>
                    {c.plat.length > 0 && <p>{c.plat.map((k) => OS.find((o) => o[0] === k)[1]).join(' · ')}</p>}
                    {c.platNote && <p className="muted">{c.platNote}</p>}</>}
                  {c.refs.length > 0 && <><h4>Where to read next</h4><ul>{c.refs.map((t) => <li key={t}>{t}</li>)}</ul></>}
                </div>
              </details>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Matrix() {
  const rows = COMPONENTS.filter((c) => c.plat.length > 0);
  return (
    <section className="card" aria-labelledby="h-matrix">
      <h2 id="h-matrix">Where each component runs</h2>
      <p className="note">A tick means the component is certified for that platform in the 9.2 guide. Notes under each component in the Full guide give the web server or database details. Always confirm against Oracle's current certification matrix on My Oracle Support.</p>
      <div className="arch-scroll" tabIndex={0} role="region" aria-label="Platform table, scrolls sideways">
        <table className="arch-table">
          <thead><tr><th scope="col">Component</th>{OS.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.name}</th>
                {OS.map(([k, l]) => <td key={k}>{c.plat.includes(k) ? <span aria-label={'Certified on ' + l}>✓</span> : <span className="muted" aria-label={'Not listed for ' + l}>–</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const SRV_GROUPS = [
  ['People and tools', 'Where users and developers sit.', ['End-user browser and mobile clients', 'Development client']],
  ['Web and integration tier', 'Serves the interface and exposes JDE to other systems.', ['HTML server', 'AIS server', 'Business Services server', 'Transaction server']],
  ['Logic and data', 'Runs the business logic and stores the data.', ['Enterprise server', 'Database server']],
  ['Administration', 'Builds, ships and manages the other servers.', ['Deployment server', 'Server Manager']],
  ['Portal, identity and analytics', 'Optional add-ons around the core system.', ['Portal server', 'Identity management', 'Analytics server']],
];

function Servers() {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const shown = (s) => filter === 'all' || s.need === filter;
  const total = SERVERS.filter(shown).length;
  return (
    <section className="card" aria-labelledby="h-servers">
      <h2 id="h-servers">Servers in a typical installation</h2>
      <p className="note">These are logical roles. Small systems put several on one machine, and names and counts differ by site. Select a server to see what it talks to and how it scales.</p>
      <div className="seg" role="group" aria-label="Filter servers">
        {[['all', 'All'], ['core', 'Core'], ['optional', 'Optional']].map(([k, l]) => (
          <button key={k} type="button" id={'srv-' + k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      <p className="note" role="status" aria-live="polite">{total} of {SERVERS.length} servers shown. Core means almost every installation has it. Optional means you add it when you need the capability. These labels are my own.</p>
      {SRV_GROUPS.map(([title, blurb, names]) => {
        const items = names.map((n) => SERVERS.find((s) => s.name === n)).filter((s) => s && shown(s));
        if (!items.length) return null;
        return (
          <div key={title} className="srv-group">
            <h3>{title}</h3>
            <p className="muted">{blurb}</p>
            <div className="srv-grid">
              {items.map((s) => {
                const isOpen = open === s.name;
                return (
                  <article key={s.name} className={'srv-card need-' + s.need + (isOpen ? ' open' : '')}>
                    <button type="button" className="srv-head" aria-expanded={isOpen} aria-controls={'srv-' + s.name.replace(/\W+/g, '-')} onClick={() => setOpen(isOpen ? null : s.name)}>
                      <span className="srv-name">{s.name}</span>
                      <span className={'srv-badge b-' + s.need}>{s.need === 'core' ? 'Core' : 'Optional'}</span>
                    </button>
                    <p className="srv-role">{s.role}</p>
                    <div id={'srv-' + s.name.replace(/\W+/g, '-')} className="srv-more" hidden={!isOpen}>
                      <dl>
                        <dt>Talks to</dt>
                        <dd><ul className="chips">{s.talks.split(', ').map((t) => <li key={t}>{t}</li>)}</ul></dd>
                        <dt>How it scales</dt>
                        <dd>{s.scale}</dd>
                      </dl>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default function App() {
  const [view, setView] = useState('map');
  const [focus, setFocus] = useState(null);
  const openGuide = (id) => { setFocus(id); setView('guide'); };
  // Full screen is for the explorer alone. Where the browser can't do that (iPhone), it covers the page instead.
  const app = useRef(null);
  const [full, setFull] = useState(false);
  const toggleFull = () => {
    if (!full) app.current.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
    setFull(!full);
  };
  useEffect(() => {
    if (!full) return undefined;
    const left = () => { if (!document.fullscreenElement) setFull(false); };
    const key = (e) => { if (e.key === 'Escape') setFull(false); };
    document.addEventListener('fullscreenchange', left);
    document.addEventListener('keydown', key);
    document.documentElement.classList.add('arch-locked');
    return () => {
      document.removeEventListener('fullscreenchange', left);
      document.removeEventListener('keydown', key);
      document.documentElement.classList.remove('arch-locked');
    };
  }, [full]);
  return (
    <ToolPage wide align="left" title="JDE Architecture Explorer"
      intro="How JD Edwards EnterpriseOne is put together. Pick a view, then select anything to learn more.">
      <div className={'arch-app' + (full ? ' arch-full' : '')} ref={app}>
        <div className="arch-bar">
          <div className="seg arch-tabs" role="group" aria-label="View">
            {VIEWS.map(([k, l]) => <button key={k} type="button" id={'view-' + k} aria-pressed={view === k} onClick={() => setView(k)}>{l}</button>)}
          </div>
          <button type="button" id="arch-full" className="arch-fullbtn" aria-pressed={full} onClick={toggleFull}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={full ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} /></svg>
            {full ? 'Exit full screen' : 'Full screen'}
          </button>
        </div>
        {view === 'map' ? <MapView onOpenGuide={openGuide} /> : view === 'guide' ? <Guide focus={focus} onFocus={setFocus} /> : view === 'matrix' ? <Matrix /> : view === 'big' ? <Big /> : view === 'layers' ? <Layers /> : view === 'flow' ? <Mvc /> : <Servers />}
      </div>
      <p className="note">It follows the structure of Oracle's public System Overview Guide, described in my own words. A general overview to orient yourself, not a substitute for the documentation for your release.</p>
    </ToolPage>
  );
}
