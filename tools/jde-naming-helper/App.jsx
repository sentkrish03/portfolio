import { useMemo, useState } from 'react';
import ToolPage from '../_shared/ToolPage.jsx';
import { TABLES, SYSTEMS, OBJECTS } from './data.js';
import { decode } from './decode.js';

const EXAMPLES = ['F4211', 'SDDOCO', 'P4210', 'R42800', 'B4200310', '03B', 'IM'];

export default function App() {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [f, setF] = useState('');

  const run = (value = q) => setRes(decode(value));
  const flt = f.trim().toLowerCase();
  const has = (...cells) => !flt || cells.join(' ').toLowerCase().includes(flt);
  const tables = useMemo(() => TABLES.filter((t) => has(...t)), [f]);
  const systems = useMemo(() => SYSTEMS.filter((t) => has(...t)), [f]);
  const objects = useMemo(() => OBJECTS.filter((t) => has(...t)), [f]);

  return (
    <ToolPage wide title="JDE Naming Helper"
      intro="Type a JD Edwards name to see what it means: a table (F4211), a column (SDDOCO), an object (P4210, R42800) or a system code (42). Then browse the reference lists below.">
      <section className="card" aria-labelledby="h-dec">
        <h2 id="h-dec">Decode a name</h2>
        <label>Table, column, object or system code
          <input id="dec-in" placeholder="e.g. F4211, SDDOCO, P4210, 03B" autoComplete="off" autoCapitalize="characters" spellCheck={false}
            value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} aria-describedby="dec-out" />
        </label>
        <div className="actions">
          <button className="btn primary" id="dec-go" type="button" onClick={() => run()}>Decode</button>
        </div>
        <p className="note">Try: {EXAMPLES.map((x, i) => (
          <span key={x}>{i ? ', ' : ''}<button type="button" className="linkbtn" onClick={() => { setQ(x); run(x); }}>{x}</button></span>
        ))}</p>
        <div className={'out' + (res && res.err ? ' err' : '')} id="dec-out" role="status" aria-live="polite">
          {res && res.err && res.err}
          {res && res.rows && (
            <>
              <span className="big" style={{ fontSize: '1.3rem' }}>{res.title}</span>
              <dl className="kv" style={{ marginTop: 10 }}>
                {res.rows.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            </>
          )}
        </div>
        <p className="note">How column names work: a table column is its table prefix plus the Data Dictionary item. In <code>SDDOCO</code>, <code>SD</code> is the prefix for F4211 and <code>DOCO</code> is the order number item.</p>
      </section>

      <section className="card" aria-labelledby="h-ref">
        <h2 id="h-ref">Reference lists</h2>
        <label>Filter all three lists
          <input id="ref-f" type="search" placeholder="e.g. sales, F42, SD, report" autoComplete="off" value={f} onChange={(e) => setF(e.target.value)} />
        </label>
        <p className="note" role="status" aria-live="polite">{tables.length + systems.length + objects.length} matching rows.</p>

        <h3>Common tables and column prefixes</h3>
        <div className="tablewrap" tabIndex={0} role="region" aria-label="Tables and column prefixes">
          <table>
            <thead><tr><th scope="col">Table</th><th scope="col">Prefix</th><th scope="col">Description</th></tr></thead>
            <tbody>{tables.map((t) => <tr key={t[0]}><td><code>{t[0]}</code></td><td><code>{t[1]}</code></td><td>{t[2]}</td></tr>)}</tbody>
          </table>
        </div>

        <h3>System codes</h3>
        <div className="tablewrap" tabIndex={0} role="region" aria-label="System codes">
          <table>
            <thead><tr><th scope="col">Code</th><th scope="col">System</th></tr></thead>
            <tbody>{systems.map((t) => <tr key={t[0]}><td><code>{t[0]}</code></td><td>{t[1]}</td></tr>)}</tbody>
          </table>
        </div>

        <h3>Object type prefixes</h3>
        <div className="tablewrap" tabIndex={0} role="region" aria-label="Object type prefixes">
          <table>
            <thead><tr><th scope="col">Prefix</th><th scope="col">Object type</th><th scope="col">Example</th></tr></thead>
            <tbody>{objects.map((t) => <tr key={t[0]}><td><code>{t[0]}</code></td><td>{t[1]}</td><td>{t[2]}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="note">This is a quick reference of commonly used names, not the full Data Dictionary. Always confirm in your own environment before relying on a name.</p>
      </section>
    </ToolPage>
  );
}
