import { useEffect, useMemo, useRef, useState } from 'react';
import ToolPage from '../_shared/ToolPage.jsx';
import { analyze, DELIMS } from './inspect.js';

const MAX = 8 * 1024 * 1024;
const SAMPLE = 'ITEM,DESCRIPTION,QTY,PRICE\n0001,"Bolt, steel",100,0.25\n0002,Washer,250,0.05\n0003,"Nut ""M8""",75\n0004,Spring,40,1.10\n';

export default function App() {
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [buf, setBuf] = useState(null);
  const [enc, setEnc] = useState('utf-8');
  const [delim, setDelim] = useState('auto');
  const [header, setHeader] = useState(true);
  const [widths, setWidths] = useState('');
  const [msg, setMsg] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null);

  useEffect(() => { if (buf) setText(new TextDecoder(enc).decode(buf).slice(0, MAX)); }, [buf, enc]);

  async function load(file) {
    if (!file) return;
    if (file.size > MAX) setMsg(`That file is ${(file.size / 1048576).toFixed(1)} MB. Only the first 8 MB are analysed.`); else setMsg('');
    const b = await file.slice(0, MAX).arrayBuffer();
    setName(file.name); setBuf(b);
  }
  const R = useMemo(() => analyze(text, { delim, header, widths }), [text, delim, header, widths]);

  return (
    <ToolPage wide title="Flat File Inspector"
      intro="Drop in a CSV, pipe, tab or fixed-width file to see its delimiter, columns, widths and problem rows before you load it. The file is read in your browser and never uploaded.">
      <section className="card" aria-labelledby="h-in"
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }} style={over ? { outline: '3px dashed var(--accent)' } : undefined}>
        <div className="card-head">
          <h2 id="h-in">Your file</h2>
          <button className="btn ghost" type="button" onClick={() => { setBuf(null); setName(''); setText(''); setMsg(''); setWidths(''); }} disabled={!text}>Clear</button>
        </div>
        <div className="actions">
          <button className="btn primary" id="ff-pick" type="button" onClick={() => input.current.click()}>Choose a file</button>
          <input ref={input} id="ff-file" type="file" hidden aria-label="Choose a file to inspect" onChange={(e) => load(e.target.files[0])} />
          <button className="btn ghost" id="ff-sample" type="button" onClick={() => { setBuf(null); setName('sample.csv'); setText(SAMPLE); }}>Try a sample</button>
          <span className="note">{name ? 'Loaded: ' + name : 'or drop a file here, or paste text below'}</span>
        </div>
        {msg && <div className="status bad" role="status">{msg}</div>}
        <label>Or paste the contents
          <textarea id="ff-text" spellCheck={false} value={text} onChange={(e) => { setBuf(null); setText(e.target.value); }} style={{ minHeight: 130 }} />
        </label>
        <div className="row3">
          <label>Format
            <select id="ff-delim" value={delim} onChange={(e) => setDelim(e.target.value)}>{DELIMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label>Text encoding
            <select id="ff-enc" value={enc} onChange={(e) => setEnc(e.target.value)} disabled={!buf}>
              <option value="utf-8">UTF-8</option><option value="windows-1252">Windows-1252 (older Western files)</option>
            </select>
          </label>
          <label className="check" style={{ alignSelf: 'end' }}><input id="ff-header" type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />First row is a header</label>
        </div>
        {R && R.kind === 'fixed' && (
          <label>Column widths (optional, such as 10,8,12)
            <input id="ff-widths" inputMode="text" value={widths} onChange={(e) => setWidths(e.target.value)} placeholder={R.suggested ? R.suggested.join(',') : ''} autoComplete="off" />
          </label>
        )}
      </section>

      {R && (
        <section className="card" aria-labelledby="h-res" id="ff-results">
          <h2 id="h-res">What I found</h2>
          <dl className="kv">
            <dt>Format</dt><dd>{R.kind === 'fixed' ? 'Fixed width' + (R.lineLen ? ` (${R.lineLen} characters per line)` : '') : `Delimited by ${R.delimName}`}</dd>
            <dt>Lines</dt><dd>{R.lines}</dd>
            <dt>Records</dt><dd>{R.rows}{header ? ' (not counting the header)' : ''}</dd>
            <dt>Columns</dt><dd>{R.cols}</dd>
            <dt>Line endings</dt><dd>{R.eol}</dd>
          </dl>
          {R.kind === 'fixed' && R.suggested && <p className="note">Suggested widths: <code>{R.suggested.join(',')}</code>{R.customWidths ? ' (you are using your own widths)' : ''}</p>}

          <h3>Problems and notes</h3>
          {R.issues.length === 0 && R.info.length === 0 && <div className="status ok">No problems found.</div>}
          <ul className="difflist" id="ff-issues">
            {R.issues.map((i, k) => (
              <li key={k} className="changed"><div><span className="tag">Check</span>{i.text}</div>{i.rows && <div className="vals">{i.rows.join(' · ')}</div>}</li>
            ))}
            {R.info.map((t, k) => <li key={'i' + k} className="added"><div><span className="tag">Note</span>{t}</div></li>)}
          </ul>

          <h3>Columns</h3>
          <div className="tablewrap" tabIndex={0} role="region" aria-label="Columns">
            <table>
              <thead><tr><th scope="col">#</th><th scope="col">Name</th><th scope="col">Longest value</th><th scope="col">Empty</th><th scope="col">Looks like</th><th scope="col">Example</th></tr></thead>
              <tbody>{R.columns.map((c, i) => <tr key={i}><td>{i + 1}</td><td>{c.name}</td><td>{c.max}</td><td>{c.empty}</td><td>{c.type}</td><td><code>{c.sample.slice(0, 30)}</code></td></tr>)}</tbody>
            </table>
          </div>

          <h3>First rows</h3>
          <div className="tablewrap" tabIndex={0} role="region" aria-label="Preview of the first rows">
            <table>
              <thead><tr>{R.previewNames.map((n, i) => <th key={i} scope="col">{n}</th>)}</tr></thead>
              <tbody>{R.preview.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card" aria-labelledby="h-tips">
        <h2 id="h-tips">Before you load a file into JD Edwards</h2>
        <ul className="note" style={{ paddingLeft: '1.2em', display: 'grid', gap: 6 }}>
          <li>Keep identifiers such as item numbers and account numbers as text. Opening a file in a spreadsheet can drop leading zeros.</li>
          <li>Agree the date format, decimal separator and text encoding with the other side in writing.</li>
          <li>Load a small test file first, and reconcile record counts and totals after every run.</li>
          <li>Never edit production files by hand. Fix the source and re-send.</li>
        </ul>
      </section>
    </ToolPage>
  );
}
