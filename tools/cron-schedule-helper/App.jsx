import { useMemo, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { parse, nextRuns, describe, buildExpr } from './cron.js';

const MODES = [['minutes', 'Every few minutes'], ['hourly', 'Every few hours'], ['daily', 'Every day'], ['weekly', 'On certain weekdays'], ['monthly', 'Once a month']];
const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
const PRESETS = [['Every 15 minutes', '*/15 * * * *'], ['Nightly at 02:00', '0 2 * * *'], ['Weekdays at 06:30', '30 6 * * 1-5'], ['1st of the month, 03:00', '0 3 1 * *'], ['Every 4 hours', '0 */4 * * *']];
const fmt = (d) => d.toLocaleString('en-CA', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export default function App() {
  const [o, setO] = useState({ mode: 'daily', n: 15, minute: 0, hour: 2, days: [1, 2, 3, 4, 5], dom: 1 });
  const [expr, setExpr] = useState('0 2 * * *');
  const set = (patch) => { const n = { ...o, ...patch }; setO(n); setExpr(buildExpr(n)); };
  const toggleDay = (d) => set({ days: o.days.includes(d) ? o.days.filter((x) => x !== d) : [...o.days, d] });

  const r = useMemo(() => {
    try { const c = parse(expr); return { text: describe(c), runs: nextRuns(c) }; }
    catch (e) { return { err: e.message }; }
  }, [expr]);
  const showTime = ['daily', 'weekly', 'monthly'].includes(o.mode);

  return (
    <ToolPage wide title="Cron and Schedule Helper"
      intro="Build a schedule from simple choices, or paste a cron expression to decode it. You get a plain-English description and the next five run times, and notes on how it maps to JD Edwards job scheduling.">
      <section className="card" aria-labelledby="h-b">
        <h2 id="h-b">Build a schedule</h2>
        <div className="row3">
          <label>How often?
            <select id="cr-mode" value={o.mode} onChange={(e) => set({ mode: e.target.value, n: e.target.value === 'hourly' ? 4 : 15 })}>
              {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {o.mode === 'minutes' && <label>Every how many minutes (1–59)?<input id="cr-n" inputMode="numeric" value={o.n} onChange={(e) => set({ n: e.target.value })} /></label>}
          {o.mode === 'hourly' && <>
            <label>Every how many hours (1–23)?<input id="cr-n" inputMode="numeric" value={o.n} onChange={(e) => set({ n: e.target.value })} /></label>
            <label>At minute (0–59)<input id="cr-min" inputMode="numeric" value={o.minute} onChange={(e) => set({ minute: e.target.value })} /></label>
          </>}
          {showTime && <>
            <label>Hour (0–23)<input id="cr-hour" inputMode="numeric" value={o.hour} onChange={(e) => set({ hour: e.target.value })} /></label>
            <label>Minute (0–59)<input id="cr-min" inputMode="numeric" value={o.minute} onChange={(e) => set({ minute: e.target.value })} /></label>
          </>}
          {o.mode === 'monthly' && <label>Day of the month (1–31)<input id="cr-dom" inputMode="numeric" value={o.dom} onChange={(e) => set({ dom: e.target.value })} /></label>}
        </div>
        {o.mode === 'weekly' && (
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="note">Which days?</legend>
            <div className="seg" role="group" aria-label="Days of the week">
              {DAYS.map(([d, l]) => <button key={d} type="button" aria-pressed={o.days.includes(d)} onClick={() => toggleDay(d)}>{l}</button>)}
            </div>
          </fieldset>
        )}
        <p className="note">Or start from: {PRESETS.map(([l, v], i) => <span key={v}>{i ? ', ' : ''}<button type="button" className="linkbtn" onClick={() => setExpr(v)}>{l}</button></span>)}</p>
      </section>

      <section className="card" aria-labelledby="h-r">
        <div className="card-head">
          <h2 id="h-r">Cron expression</h2>
          <CopyBtn text={expr} label="Copy expression" />
        </div>
        <label>Minute · Hour · Day of month · Month · Day of week
          <input id="cr-expr" className="mono" spellCheck={false} autoComplete="off" value={expr} onChange={(e) => setExpr(e.target.value)}
            aria-describedby="cr-desc" aria-invalid={r.err ? 'true' : undefined} />
        </label>
        <div id="cr-desc" role="status" aria-live="polite" className={'out' + (r.err ? ' err' : '')}>{r.err || r.text}</div>
        {r.runs && (
          <>
            <h3>Next 5 runs <span className="note">(in your computer's time zone)</span></h3>
            <ol className="runs" id="cr-runs">{r.runs.map((d) => <li key={d.getTime()}>{fmt(d)}</li>)}</ol>
            {r.runs.length === 0 && <p className="note">No run found in the next few years. Check the day and month combination.</p>}
          </>
        )}
        <details>
          <summary>Cron cheat sheet</summary>
          <div className="tablewrap" style={{ marginTop: 10 }}>
            <table>
              <thead><tr><th scope="col">Part</th><th scope="col">Allowed</th></tr></thead>
              <tbody>
                <tr><td>Minute</td><td><code>0-59</code></td></tr>
                <tr><td>Hour</td><td><code>0-23</code></td></tr>
                <tr><td>Day of month</td><td><code>1-31</code></td></tr>
                <tr><td>Month</td><td><code>1-12</code> or <code>JAN-DEC</code></td></tr>
                <tr><td>Day of week</td><td><code>0-6</code> (Sunday is 0) or <code>SUN-SAT</code></td></tr>
                <tr><td>Symbols</td><td><code>*</code> any, <code>,</code> list, <code>-</code> range, <code>/</code> step (such as <code>*/15</code>)</td></tr>
              </tbody>
            </table>
          </div>
          <p className="note">If both day of month and day of week are set, standard cron runs when either matches.</p>
        </details>
      </section>

      <section className="card" aria-labelledby="h-jde">
        <h2 id="h-jde">Using this with JD Edwards</h2>
        <p className="note">Cron is used by operating system schedulers and many integration tools. JD Edwards has its own job scheduler for batch reports and the same ideas apply: a start date and time, and a recurrence. Screen labels vary by release, so check yours.</p>
        <div className="tablewrap" tabIndex={0} role="region" aria-label="Cron and JD Edwards scheduling">
          <table>
            <thead><tr><th scope="col">Cron idea</th><th scope="col">JD Edwards job scheduling</th></tr></thead>
            <tbody>
              <tr><td>Every N minutes or hours</td><td>An interval-style recurrence</td></tr>
              <tr><td>Daily at a time</td><td>Daily recurrence with a start time</td></tr>
              <tr><td>Certain weekdays</td><td>Weekly recurrence with days chosen</td></tr>
              <tr><td>Day of the month</td><td>Monthly recurrence on a day</td></tr>
              <tr><td>“Last day of the month”</td><td>Not available in standard cron. Check the monthly options in your scheduler.</td></tr>
            </tbody>
          </table>
        </div>
        <p className="note">Check the server's time zone, and plan around daylight saving changes and long batch runs that could overlap with the next one.</p>
      </section>
    </ToolPage>
  );
}
