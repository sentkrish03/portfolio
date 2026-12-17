import { useState } from 'react';
import Layout from '../../src/shared/Layout.jsx';
import Breadcrumbs from '../../src/shared/Breadcrumbs.jsx';
import { julianToDate, dateToJulian, parseCalendar, iso, long, pad } from './convert.js';
import reference from './reference.html?raw';
import './tool.css';

function Out({ id, res }) {
  return (
    <div className={'out' + (res && res.err ? ' err' : '')} id={id} role="status" aria-live="polite">
      {res && res.main}{res && res.sub && <small>{res.sub}</small>}
    </div>
  );
}

export default function App() {
  const [j, setJ] = useState('');
  const [jr, setJr] = useState(null);
  const [c, setC] = useState('');
  const [cr, setCr] = useState(null);

  const runJ = () => {
    try { const dt = julianToDate(j); setJr({ main: iso(dt), sub: long(dt) }); }
    catch (e) { setJr({ main: e.message, err: true }); }
  };
  const runC = (value = c) => {
    if (!value) return setCr({ main: 'Choose a date first.', err: true });
    try { const dt = parseCalendar(value); setCr({ main: dateToJulian(dt), sub: long(dt) }); }
    catch (e) { setCr({ main: e.message, err: true }); }
  };
  const today = () => {
    const n = new Date();
    const v = `${pad(n.getDate(), 2)}/${pad(n.getMonth() + 1, 2)}/${n.getFullYear()}`;
    setC(v); runC(v);
  };
  const enter = (fn) => (e) => { if (e.key === 'Enter') fn(); };

  return (
    <Layout current="tools">
      <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['Tools', '/tools/'], ['JDE Julian Date Converter']]} /></div>
      <div className="tool-page">
        <div className="tool-head">
          <h1>JDE Julian Date Converter</h1>
          <p>Convert JD Edwards Julian dates (such as <strong>126351</strong>) to calendar dates and back. Everything runs in your browser; nothing is sent anywhere.</p>
        </div>
        <div className="stack">
          <section className="card" aria-labelledby="h-j2c">
            <h2 id="h-j2c">Convert Julian date to calendar date</h2>
            <label>Enter JDE Julian date
              <input id="j2c-in" inputMode="numeric" maxLength={6} placeholder="CYYDDD, e.g. 126351" autoComplete="off" aria-describedby="j2c-hint j2c-out"
                aria-invalid={jr && jr.err ? 'true' : undefined} value={j} onChange={(e) => setJ(e.target.value)} onKeyDown={enter(runJ)} />
            </label>
            <div className="actions"><button className="btn primary" id="j2c-go" type="button" onClick={runJ}>Convert to calendar</button></div>
            <Out id="j2c-out" res={jr} />
            <p className="note" id="j2c-hint">Output is shown as YYYY-MM-DD, with the full date underneath.</p>
          </section>
          <section className="card" aria-labelledby="h-c2j">
            <h2 id="h-c2j">Convert calendar date to JDE Julian date</h2>
            <label>Enter calendar date
              <input id="c2j-in" placeholder="DD/MM/YYYY or YYYY-MM-DD" autoComplete="off" aria-describedby="c2j-out"
                aria-invalid={cr && cr.err ? 'true' : undefined} value={c} onChange={(e) => setC(e.target.value)} onKeyDown={enter(() => runC())} />
            </label>
            <div className="actions">
              <button className="btn primary" id="c2j-go" type="button" onClick={() => runC()}>Convert to JDE Julian</button>
              <button className="btn ghost" id="c2j-today" type="button" onClick={today}>Use today</button>
            </div>
            <Out id="c2j-out" res={cr} />
          </section>
          <div className="stack" dangerouslySetInnerHTML={{ __html: reference }} />
        </div>
      </div>
    </Layout>
  );
}
