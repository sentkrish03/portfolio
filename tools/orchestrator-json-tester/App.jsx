import { useMemo, useRef, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { parse, sortKeys, stats, diff, SAMPLE_REQUEST, SAMPLE_A, SAMPLE_B } from './json.js';

export default function App() {
  const [text, setText] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [indent, setIndent] = useState(2);
  const [cmp, setCmp] = useState(null);
  const ta = useRef(null);

  const r = useMemo(() => parse(text), [text]);
  const st = r.value !== undefined ? stats(r.value, text) : null;

  const fmt = () => r.value !== undefined && setText(JSON.stringify(r.value, null, indent));
  const min = () => r.value !== undefined && setText(JSON.stringify(r.value));
  const sort = () => r.value !== undefined && setText(JSON.stringify(sortKeys(r.value), null, indent));
  const unescape = () => {
    if (typeof r.value !== 'string') return;
    const inner = parse(r.value);
    setText(inner.value !== undefined ? JSON.stringify(inner.value, null, indent) : r.value);
  };
  const goToError = () => {
    if (!r.line || !ta.current) return;
    const lines = text.split('\n');
    let pos = 0; for (let i = 0; i < r.line - 1; i++) pos += lines[i].length + 1;
    pos += Math.max(0, (r.col || 1) - 1);
    ta.current.focus(); ta.current.setSelectionRange(pos, pos + 1);
  };

  function compare() {
    const pa = parse(a), pb = parse(b);
    if (pa.empty || pb.empty) return setCmp({ err: 'Paste JSON into both boxes first.' });
    if (pa.error) return setCmp({ err: 'The first JSON is not valid: ' + pa.error });
    if (pb.error) return setCmp({ err: 'The second JSON is not valid: ' + pb.error });
    setCmp({ list: diff(pa.value, pb.value) });
  }

  const statusClass = r.empty ? 'idle' : r.error ? 'bad' : 'ok';
  const statusText = r.empty ? 'Paste JSON above to check it.' : r.error ? 'Not valid JSON: ' + r.error : 'Valid JSON' + (typeof r.value === 'string' ? ' (a string; if it holds escaped JSON, use Unescape).' : '.');

  return (
    <ToolPage wide title="Orchestrator JSON Tester"
      intro="Check the JSON you send to, and get back from, JD Edwards Orchestrator and AIS services. Validate it, tidy it, and compare two payloads. Everything stays in your browser.">
      <section className="card" aria-labelledby="h-fmt">
        <div className="card-head">
          <h2 id="h-fmt">Validate and format</h2>
          <CopyBtn text={text} />
        </div>
        <label>JSON
          <textarea id="json-in" ref={ta} spellCheck={false} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)}
            aria-describedby="json-status" aria-invalid={r.error ? 'true' : undefined} placeholder='{"Address Number": "1001"}' />
        </label>
        <div className="actions">
          <button className="btn primary" id="btn-fmt" type="button" onClick={fmt} disabled={r.value === undefined}>Format</button>
          <button className="btn ghost" id="btn-min" type="button" onClick={min} disabled={r.value === undefined}>Minify</button>
          <button className="btn ghost" id="btn-sort" type="button" onClick={sort} disabled={r.value === undefined}>Sort keys</button>
          <button className="btn ghost" id="btn-unesc" type="button" onClick={unescape} disabled={typeof r.value !== 'string'}>Unescape</button>
          <button className="btn ghost" type="button" onClick={() => setText(SAMPLE_REQUEST)}>Sample</button>
          <button className="btn ghost" type="button" onClick={() => setText('')} disabled={!text}>Clear</button>
          <label className="inline">Indent
            <select id="indent" value={indent} onChange={(e) => setIndent(Number(e.target.value))} style={{ width: 'auto', padding: '8px 10px' }}>
              <option value={2}>2 spaces</option><option value={4}>4 spaces</option><option value={1}>1 space</option>
            </select>
          </label>
        </div>
        <div className={'status ' + statusClass} id="json-status" role="status" aria-live="polite">
          {statusText}{r.error && r.line ? <> <button type="button" className="linkbtn" onClick={goToError}>Go to the error</button></> : null}
        </div>
        {st && (
          <p className="stats" aria-label="Statistics">
            <span>{st.keys} keys</span><span>{st.arrays} arrays</span><span>{st.depth} levels deep</span><span>{st.bytes} bytes</span>
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="h-cmp">
        <h2 id="h-cmp">Compare two JSON documents</h2>
        <p className="note">For example the expected and the actual response. Key order is ignored. Items in arrays are compared by position.</p>
        <div className="two">
          <label>First (expected)
            <textarea id="cmp-a" spellCheck={false} value={a} onChange={(e) => setA(e.target.value)} />
          </label>
          <label>Second (actual)
            <textarea id="cmp-b" spellCheck={false} value={b} onChange={(e) => setB(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          <button className="btn primary" id="cmp-go" type="button" onClick={compare}>Compare</button>
          <button className="btn ghost" type="button" onClick={() => { setA(SAMPLE_A); setB(SAMPLE_B); setCmp(null); }}>Use a sample</button>
          <button className="btn ghost" type="button" onClick={() => { setA(''); setB(''); setCmp(null); }}>Clear both</button>
        </div>
        <div id="cmp-out" role="status" aria-live="polite">
          {cmp && cmp.err && <div className="status bad">{cmp.err}</div>}
          {cmp && cmp.list && (cmp.list.length === 0
            ? <div className="status ok">The two documents are the same.</div>
            : (
              <>
                <p className="note"><strong>{cmp.list.length}</strong> difference{cmp.list.length === 1 ? '' : 's'}{cmp.list.length >= 500 ? ' (showing the first 500)' : ''}.</p>
                <ul className="difflist">
                  {cmp.list.map((d, i) => (
                    <li key={i} className={d.type}>
                      <div><span className="tag">{d.type}</span><span className="path">{d.path}</span>{d.note && <span className="note"> · {d.note}</span>}</div>
                      <div className="vals">
                        {d.type === 'changed' && <>{d.from} → {d.to}</>}
                        {d.type === 'removed' && <>was {d.from}</>}
                        {d.type === 'added' && <>now {d.to}</>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ))}
        </div>
      </section>

      <section className="card" aria-labelledby="h-tips">
        <h2 id="h-tips">Tips for Orchestrator and AIS payloads</h2>
        <ul className="note" style={{ paddingLeft: '1.2em', display: 'grid', gap: 6 }}>
          <li>Property names must match the orchestration's input names exactly, including capitals and spaces.</li>
          <li>Numbers are sent as JSON numbers and text as strings. A quoted <code>"5"</code> and a plain <code>5</code> are different to this tool, and often to the service.</li>
          <li>Pasted from a log and full of backslashes? The whole thing is probably a JSON string. Use <strong>Unescape</strong>.</li>
          <li>Trailing commas and single quotes are not valid JSON. The error message gives the line and column to check.</li>
        </ul>
      </section>
    </ToolPage>
  );
}
