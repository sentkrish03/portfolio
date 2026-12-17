import { useMemo, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { QUESTIONS, recommend } from './rules.js';

export default function App() {
  const [a, setA] = useState({});
  const answered = QUESTIONS.filter((q) => a[q.id]).length;
  const need = ['dir', 'timing', 'volume', 'other'];
  const ready = need.every((k) => a[k]);
  const recs = useMemo(() => (ready ? recommend(a) : []), [a, ready]);
  const text = recs.map((r) => `${r.tier}: ${r.name}\n${r.what}\nWhy: ${r.why.join(' ') || '-'}\nWatch out: ${r.watch.join(' ')}`).join('\n\n');

  return (
    <ToolPage wide title="JDE Integration Pattern Picker"
      intro="Answer a few questions about what you need to connect, and get a recommended JD Edwards integration pattern with the reasons and the things to watch out for. It's a rule of thumb to start the conversation, not a finished design.">
      <section className="card" aria-labelledby="h-q">
        <div className="card-head">
          <h2 id="h-q">What are you connecting?</h2>
          <button className="btn ghost" id="pick-reset" type="button" onClick={() => setA({})}>Start again</button>
        </div>
        <div className="row3">
          {QUESTIONS.map((q) => (
            <label key={q.id}>{q.label}{need.includes(q.id) ? '' : ' (optional)'}
              <select id={'q-' + q.id} value={a[q.id] || ''} onChange={(e) => setA({ ...a, [q.id]: e.target.value })}>
                {q.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
        </div>
        <p className="note" role="status" aria-live="polite">{ready ? `${answered} of ${QUESTIONS.length} answered.` : 'Answer the first four questions to see a recommendation.'}</p>
      </section>

      {ready && (
        <section className="card" aria-labelledby="h-rec" id="pick-results">
          <div className="card-head">
            <h2 id="h-rec">Recommendation</h2>
            <CopyBtn text={text} label="Copy as text" />
          </div>
          {recs.map((r) => (
            <article key={r.id} className={'rec' + (r.tier === 'Best fit' ? ' best' : '')}>
              <p><span className="tag">{r.tier}</span></p>
              <h3>{r.name}</h3>
              <p>{r.what}</p>
              {r.why.length > 0 && <><h4>Why it fits</h4><ul>{r.why.map((w) => <li key={w}>{w}</li>)}</ul></>}
              <h4>Watch out for</h4>
              <ul>{r.watch.map((w) => <li key={w}>{w}</li>)}</ul>
            </article>
          ))}
          {a.dir === 'both' && <p className="note">Two directions often means two patterns: for example Orchestrator for requests coming in and an event for notifications going out.</p>}
          <p className="note">Whatever you pick: never write directly into JD Edwards tables with SQL, authenticate every call, log every message, and agree how errors are handled before you build.</p>
        </section>
      )}

      <section className="card" aria-labelledby="h-note">
        <h2 id="h-note">About this tool</h2>
        <p className="note">This scores common patterns against your answers using general rules of thumb. Availability depends on your Tools Release, licences and installed services, so confirm with your own environment. See also my <a href="/tools/orchestrator-json-tester/">Orchestrator JSON tester</a>.</p>
      </section>
    </ToolPage>
  );
}
