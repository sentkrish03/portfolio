import { useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { julianToDate, dateToJulian, parseCalendar, parseAny, todayUTC, addDays, dayOfYear, daysInYear, between, iso, long, pad } from './convert.js';
import reference from './reference.html?raw';

function Out({ id, res }) {
  return (
    <div className={'out' + (res && res.err ? ' err' : '')} id={id} role="status" aria-live="polite">
      {res && res.main}{res && res.sub && <small>{res.sub}</small>}
    </div>
  );
}

const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const enter = (fn) => (e) => { if (e.key === 'Enter') fn(); };

export default function App() {
  const [j, setJ] = useState('');
  const [jr, setJr] = useState(null);
  const [c, setC] = useState('');
  const [cr, setCr] = useState(null);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [dr, setDr] = useState(null);
  const [s, setS] = useState('');
  const [n, setN] = useState('30');
  const [ar, setAr] = useState(null);

  const now = todayUTC();
  const left = daysInYear(now.getUTCFullYear()) - dayOfYear(now);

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
    const t = new Date();
    const v = `${pad(t.getDate(), 2)}/${pad(t.getMonth() + 1, 2)}/${t.getFullYear()}`;
    setC(v); runC(v);
  };
  const runDiff = () => {
    try {
      const da = parseAny(a), db = parseAny(b), r = between(da, db);
      const parts = [];
      if (r.y) parts.push(plural(r.y, 'year')); if (r.m) parts.push(plural(r.m, 'month')); if (r.d || !parts.length) parts.push(plural(r.d, 'day'));
      const dir = r.days < 0 ? ' (the second date is earlier)' : '';
      setDr({ main: plural(r.abs, 'day') + dir, sub: `${parts.join(', ')} · ${plural(r.weekdays, 'weekday')} (Mon–Fri) · ${iso(da)} to ${iso(db)}` });
    } catch (e) { setDr({ main: e.message, err: true }); }
  };
  const runAdd = () => {
    try {
      const start = parseAny(s);
      const days = Number(n);
      if (!/^-?\d+$/.test(String(n).trim()) || Math.abs(days) > 36500) throw new Error('Enter a whole number of days, such as 30 or -7.');
      const end = addDays(start, days);
      setAr({ main: `${iso(end)}  ·  ${dateToJulian(end)}`, sub: long(end) });
    } catch (e) { setAr({ main: e.message, err: true }); }
  };

  return (
    <ToolPage title="JDE Julian Date Converter & Date Tools"
      intro={<>Convert JD Edwards Julian dates (such as <strong>126351</strong>) to calendar dates and back, then work out the days between two dates or add days to a date. Everything runs in your browser; nothing is sent anywhere.</>}>
      <section className="card" aria-labelledby="h-today">
        <h2 id="h-today">Today in JDE</h2>
        <div className="today">
          <div>
            <div className="big" id="today-julian">{dateToJulian(now)}</div>
            <p className="note">{long(now)} · day {dayOfYear(now)} of {daysInYear(now.getUTCFullYear())} · {plural(left, 'day')} left this year</p>
          </div>
          <CopyBtn text={dateToJulian(now)} label="Copy Julian date" />
        </div>
      </section>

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

      <section className="card" aria-labelledby="h-diff">
        <h2 id="h-diff">Days between two dates</h2>
        <p className="note">Each box accepts a calendar date (DD/MM/YYYY or YYYY-MM-DD) or a JDE Julian date (CYYDDD).</p>
        <div className="two">
          <label>From
            <input id="d-a" placeholder="e.g. 126001 or 01/01/2026" autoComplete="off" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={enter(runDiff)} aria-describedby="d-out" />
          </label>
          <label>To
            <input id="d-b" placeholder="e.g. 126351 or 2026-12-17" autoComplete="off" value={b} onChange={(e) => setB(e.target.value)} onKeyDown={enter(runDiff)} aria-describedby="d-out" />
          </label>
        </div>
        <div className="actions"><button className="btn primary" id="d-go" type="button" onClick={runDiff}>Calculate</button></div>
        <Out id="d-out" res={dr} />
      </section>

      <section className="card" aria-labelledby="h-add">
        <h2 id="h-add">Add or subtract days</h2>
        <p className="note">Useful for due dates, expiry and lead times. Use a negative number to go back.</p>
        <div className="two">
          <label>Start date
            <input id="a-s" placeholder="e.g. 126351 or 17/12/2026" autoComplete="off" value={s} onChange={(e) => setS(e.target.value)} onKeyDown={enter(runAdd)} aria-describedby="a-out" />
          </label>
          <label>Days to add
            <input id="a-n" inputMode="numeric" placeholder="e.g. 30 or -7" autoComplete="off" value={n} onChange={(e) => setN(e.target.value)} onKeyDown={enter(runAdd)} aria-describedby="a-out" />
          </label>
        </div>
        <div className="actions"><button className="btn primary" id="a-go" type="button" onClick={runAdd}>Calculate</button></div>
        <Out id="a-out" res={ar} />
      </section>

      <div className="stack" dangerouslySetInnerHTML={{ __html: reference }} />
    </ToolPage>
  );
}
