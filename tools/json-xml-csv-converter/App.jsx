import { useMemo, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';
import { convert, detect } from './convert.js';

const FMT = { json: 'JSON', xml: 'XML', csv: 'CSV' };
const DELIMS = [[',', 'Comma'], ['\t', 'Tab'], ['|', 'Pipe'], [';', 'Semicolon']];
const SAMPLES = {
  json: '[\n  {"Item": "0001", "Description": "Bolt", "Qty": 100},\n  {"Item": "0002", "Description": "Washer", "Qty": 250}\n]',
  xml: '<Items>\n  <Item id="1"><Name>Bolt</Name><Qty>100</Qty></Item>\n  <Item id="2"><Name>Washer</Name><Qty>250</Qty></Item>\n</Items>',
  csv: 'Item,Description,Qty\n0001,Bolt,100\n0002,Washer,250',
};

export default function App() {
  const [text, setText] = useState('');
  const [from, setFrom] = useState('auto');
  const [to, setTo] = useState('json');
  const [delim, setDelim] = useState(',');
  const [header, setHeader] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [indent, setIndent] = useState(2);
  const [root, setRoot] = useState('root');
  const [row, setRow] = useState('row');

  const src = from === 'auto' ? (text.trim() ? detect(text) : '') : from;
  const r = useMemo(() => {
    if (!text.trim()) return { text: '', note: '' };
    try { return convert(text, src, to, { delim, header, numbers, indent, root: root.trim() || 'root', row: row.trim() || 'row' }); }
    catch (e) { return { err: e.message }; }
  }, [text, src, to, delim, header, numbers, indent, root, row]);

  const swap = () => { if (r.text) { setText(r.text); setFrom(to); setTo(src && src !== 'xml' ? src : 'json'); } };
  const download = () => {
    const blob = new Blob([r.text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'converted.' + to; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };

  return (
    <ToolPage wide title="JSON, XML and CSV Converter"
      intro="Paste JSON, XML or CSV and convert it to another format. Handy for testing integrations and reshaping payloads. Everything stays in your browser.">
      <section className="card" aria-labelledby="h-conv">
        <div className="row3">
          <label>Input format
            <select id="cv-from" value={from} onChange={(e) => setFrom(e.target.value)}>
              <option value="auto">Detect automatically{from === 'auto' && src ? ` (${FMT[src]})` : ''}</option>
              {Object.entries(FMT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>Convert to
            <select id="cv-to" value={to} onChange={(e) => setTo(e.target.value)}>{Object.entries(FMT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          {(src === 'csv' || to === 'csv') && (
            <label>CSV separator
              <select id="cv-delim" value={delim} onChange={(e) => setDelim(e.target.value)}>{DELIMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
          )}
          {to === 'xml' && <>
            <label>Root element<input id="cv-root" value={root} onChange={(e) => setRoot(e.target.value)} autoComplete="off" /></label>
            <label>Row element<input id="cv-row" value={row} onChange={(e) => setRow(e.target.value)} autoComplete="off" /></label>
          </>}
          {(to === 'json' || to === 'xml') && (
            <label>Indent
              <select id="cv-indent" value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
                <option value={2}>2 spaces</option><option value={4}>4 spaces</option><option value={0}>None (compact)</option>
              </select>
            </label>
          )}
        </div>
        <div className="checks">
          {src === 'csv' && <label className="check"><input id="cv-header" type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />First row is a header</label>}
          {(src === 'csv' || src === 'xml') && to !== 'csv' && <label className="check"><input id="cv-numbers" type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} />Turn numbers and true/false into JSON numbers and booleans</label>}
          {src === 'csv' && to === 'csv' && <span className="note">Pick a different output format.</span>}
        </div>
        {src === 'csv' && numbers && to !== 'csv' && <p className="note">Values with leading zeros, such as item numbers like <code>0001</code>, always stay as text. Turn the box off to keep every value as text.</p>}
      </section>

      <div className="two">
        <section className="card" aria-labelledby="h-in">
          <div className="card-head">
            <h2 id="h-in">Input</h2>
            <span><button type="button" className="linkbtn" onClick={() => { setFrom('auto'); setText(SAMPLES[to === 'json' ? 'csv' : 'json']); }}>Sample</button> · <button type="button" className="linkbtn" onClick={() => setText('')}>Clear</button></span>
          </div>
          <label className="sr-only" htmlFor="cv-in">Input</label>
          <textarea id="cv-in" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 320 }} />
        </section>
        <section className="card" aria-labelledby="h-out">
          <div className="card-head">
            <h2 id="h-out">Result ({FMT[to]})</h2>
            <span className="actions">
              <CopyBtn text={r.text || ''} />
              <button type="button" className="btn ghost" id="cv-swap" onClick={swap} disabled={!r.text}>Use as input</button>
              <button type="button" className="btn ghost" onClick={download} disabled={!r.text}>Download</button>
            </span>
          </div>
          <label className="sr-only" htmlFor="cv-out">Result</label>
          <textarea id="cv-out" readOnly spellCheck={false} value={r.text || ''} style={{ minHeight: 320 }} />
        </section>
      </div>
      <div role="status" aria-live="polite" id="cv-status">
        {r.err && <div className="status bad">{r.err}</div>}
        {!r.err && r.note && <div className="status ok">{r.note}</div>}
      </div>

      <section className="card" aria-labelledby="h-how">
        <h2 id="h-how">How the conversion works</h2>
        <ul className="note" style={{ paddingLeft: '1.2em', display: 'grid', gap: 6 }}>
          <li><strong>CSV to JSON or XML:</strong> each row becomes an object, named by the header row.</li>
          <li><strong>JSON to CSV:</strong> uses the first list of records it finds. Nested values become columns such as <code>Lines[0].Item</code>.</li>
          <li><strong>XML to JSON:</strong> attributes become keys starting with <code>@</code>, text next to child elements becomes <code>#text</code>, and repeated elements become a list. JSON converts back to the same XML.</li>
          <li>XML names cannot contain spaces, so a key like <code>Address Number</code> becomes <code>Address_Number</code>.</li>
        </ul>
      </section>
    </ToolPage>
  );
}
