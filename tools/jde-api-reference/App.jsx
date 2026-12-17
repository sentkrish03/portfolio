import { useEffect, useMemo, useState } from 'react';
import ToolPage, { CopyBtn } from '../_shared/ToolPage.jsx';

const PAGE = 60;
const CODE = /^(syntax|examples?)$/i;
const blockText = (b) => (b.p !== undefined ? b.p : b.rows.map((r) => r.join(' ')).join(' '));

function Blocks({ blocks, code }) {
  if (code) {
    const text = blocks.map((b) => (b.p !== undefined ? b.p : b.rows.map((r) => r.join('  ')).join('\n'))).join('\n');
    return text ? <pre className="api-code" tabIndex={0}>{text}</pre> : null;
  }
  return blocks.map((b, i) => {
    if (b.p !== undefined) return code ? <pre key={i} className="api-code">{b.p}</pre> : <p key={i}>{b.p}</p>;
    if (code) return <pre key={i} className="api-code">{b.rows.map((r) => r.join('  ')).join('\n')}</pre>;
    const [head, ...body] = b.rows;
    const isHead = body.length > 0 && head.every((c) => c && c.length < 40);
    return (
      <div key={i} className="tablewrap" tabIndex={0} role="region" aria-label="Table">
        <table>
          {isHead && <thead><tr>{head.map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead>}
          <tbody>{(isHead ? body : b.rows).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  });
}

function Detail({ e, onPick, all }) {
  const related = useMemo(() => {
    const txt = e.sections.filter((s) => /related/i.test(s.h)).map((s) => s.blocks.map(blockText).join(' ')).join(' ').toLowerCase();
    if (!txt) return [];
    return all.filter((x) => x.kind === 'api' && x.id !== e.id && x.name.length > 5 && txt.includes(x.name.toLowerCase())).slice(0, 8);
  }, [e, all]);
  return (
    <article className="api-detail" aria-labelledby="api-h">
      <p className="note">{e.cat.join(' › ')}</p>
      <div className="card-head"><h2 id="api-h" tabIndex={-1}>{e.name}</h2>{e.syntax && <CopyBtn text={e.syntax} label="Copy syntax" />}</div>
      <Blocks blocks={e.intro} />
      {e.sections.map((s, i) => (
        <section key={i}><h3>{s.h}</h3><Blocks blocks={s.blocks} code={CODE.test(s.h)} /></section>
      ))}
      {related.length > 0 && (
        <section><h3>Mentioned in related topics</h3>
          <ul className="chips">{related.map((r) => <li key={r.id}><a href={'#' + encodeURIComponent(r.id)} onClick={() => onPick(r.id)}>{r.name}</a></li>)}</ul>
        </section>
      )}
    </article>
  );
}

const countLeaves = (list) => list.reduce((a, n) => a + (n.f ? 1 : 0) + (n.c ? countLeaves(n.c) : 0), 0);
const keyOf = (path, n) => path + '/' + n.n;
function folderKeys(list, path, out) { list.forEach((n) => { if (n.c) { const k = keyOf(path, n); out.push(k); folderKeys(n.c, k, out); } }); return out; }
function pathTo(list, id, path = '') { for (const n of list) { const k = keyOf(path, n); if (n.f === id) return [path]; if (n.c) { const r = pathTo(n.c, id, k); if (r) return [k, ...r]; } } return null; }

function Tree({ list, path, open, toggle, sel, pick, byId }) {
  return (
    <ul className="api-tree">
      {list.map((n, i) => {
        const k = keyOf(path, n);
        if (n.c) {
          return (
            <li key={k + i}>
              <details open={open.has(k)} onToggle={(e) => toggle(k, e.currentTarget.open)}>
                <summary>{n.n} <span className="count">{countLeaves(n.c)}</span></summary>
                {open.has(k) && <Tree list={n.c} path={k} open={open} toggle={toggle} sel={sel} pick={pick} byId={byId} />}
              </details>
            </li>
          );
        }
        const e = byId.get(n.f);
        return (
          <li key={k + i}>
            <a href={'#' + encodeURIComponent(n.f)} onClick={() => pick(n.f)} aria-current={n.f === sel ? 'true' : undefined}>{e && e.kind === 'overview' ? n.n + ' (overview)' : n.n}</a>
          </li>
        );
      })}
    </ul>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(new Set());
  const [sel, setSel] = useState(() => decodeURIComponent(location.hash.slice(1)));

  useEffect(() => {
    fetch('/data/jde-api-reference.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { d.entries.forEach((e) => { e._s = (e.name + ' ' + e.summary + ' ' + e.sections.map((x) => x.h + ' ' + x.blocks.map(blockText).join(' ')).join(' ')).toLowerCase(); e._n = e.name.toLowerCase(); }); setData(d); })
      .catch(() => setErr('The reference data could not be loaded. Try refreshing the page.'));
  }, []);
  useEffect(() => { const f = () => setSel(decodeURIComponent(location.hash.slice(1))); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => setLimit(PAGE), [q]);

  const byId = useMemo(() => new Map(data ? data.entries.map((e) => [e.id, e]) : []), [data]);
  // open the folders that lead to the selected entry (and the top level on first load)
  useEffect(() => {
    if (!data) return;
    setOpen((o) => { const n = new Set(o); data.toc.forEach((t) => t.c && n.add(keyOf('', t))); const p = sel && pathTo(data.toc, sel); if (p) p.forEach((k) => n.add(k)); return n; });
  }, [data, sel]);
  const toggle = (k, isOpen) => setOpen((o) => { if (o.has(k) === isOpen) return o; const n = new Set(o); isOpen ? n.add(k) : n.delete(k); return n; });

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(() => {
    if (!data || !terms.length) return [];
    const t0 = terms.join(' '); const list = [];
    for (const e of data.entries) {
      if (!terms.every((t) => e._s.includes(t))) continue;
      list.push([e._n === t0 ? 100 : e._n.startsWith(t0) ? 60 : terms.every((t) => e._n.includes(t)) ? 40 : 0, e]);
    }
    return list.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map((x) => x[1]);
  }, [data, q]);
  const current = data && sel ? byId.get(sel) : null;
  const pick = (id) => { setSel(id); setTimeout(() => document.getElementById('api-h')?.focus(), 50); };

  return (
    <ToolPage wide title="JDE C API Reference" copy={`Site design and original tools © ${new Date().getFullYear()} Senthilkumar Krishnan. The API reference content on this page is third-party material, © J.D. Edwards World Source Company / Oracle, and is not covered by this notice.`}
      intro="Browse the JD Edwards C business function and system function reference in the same contents tree as the original help file, or search it. It runs in your browser.">
      <section className="card" aria-labelledby="h-find">
        <h2 id="h-find" className="sr-only">Search</h2>
        <label>Search by name or keyword
          <input id="api-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="for example: advance date, jdeCache, F0101" autoComplete="off" />
        </label>
        <p className="note" role="status" aria-live="polite" id="api-count">
          {err || (!data ? 'Loading the reference…' : terms.length ? `${results.length} of ${data.entries.length} entries match` : `${data.entries.length} entries. Clear the search to browse the contents.`)}
        </p>
        {err && <div className="status bad">{err}</div>}
      </section>

      {data && (
        <div className="apiref">
          <section aria-labelledby="h-list" className="card api-list">
            <div className="card-head">
              <h2 id="h-list">{terms.length ? 'Search results' : 'Contents'}</h2>
              {!terms.length && (
                <span className="actions">
                  <button type="button" className="linkbtn" id="api-expand" onClick={() => setOpen(new Set(folderKeys(data.toc, '', [])))}>Expand all</button>
                  <button type="button" className="linkbtn" id="api-collapse" onClick={() => setOpen(new Set())}>Collapse all</button>
                </span>
              )}
            </div>
            {terms.length > 0 ? (
              <>
                {results.length === 0 && <p className="note">Nothing matches. Try fewer words.</p>}
                <ul id="api-results" className="api-results">
                  {results.slice(0, limit).map((e) => (
                    <li key={e.id}>
                      <a href={'#' + encodeURIComponent(e.id)} onClick={() => pick(e.id)} aria-current={e.id === sel ? 'true' : undefined}>
                        <strong>{e.name}</strong>
                        <span>{e.cat.join(' › ')}</span>
                        {e.summary && <em>{e.summary.slice(0, 110)}{e.summary.length > 110 ? '…' : ''}</em>}
                      </a>
                    </li>
                  ))}
                </ul>
                {results.length > limit && <button type="button" className="btn ghost" id="api-more" onClick={() => setLimit(limit + PAGE)}>Show more ({results.length - limit} left)</button>}
              </>
            ) : (
              <nav aria-label="Contents" className="api-nav"><Tree list={data.toc} path="" open={open} toggle={toggle} sel={sel} pick={pick} byId={byId} /></nav>
            )}
          </section>
          <section aria-label="Selected entry" className="card api-pane">
            {current ? <Detail e={current} all={data.entries} onPick={pick} /> : <p className="note">Pick a function from the contents or search results to see its syntax, parameters, return values and example.</p>}
          </section>
        </div>
      )}

      <section className="card" aria-labelledby="h-about">
        <h2 id="h-about">About this reference</h2>
        <p className="note">This reference is derived from the ERP 9.0 Tools API Reference. Copyright © J.D. Edwards World Source Company, 1997-2003. All rights reserved. J.D. Edwards, JD Edwards and Oracle are trademarks of their respective owners. It is reproduced here for reference only and is not affiliated with or endorsed by Oracle.</p>
        <p className="note">The content comes from an older release (B733 and Xe era), converted for searching. Names, parameters and behaviour can differ in your release, so confirm in your own environment and current Oracle documentation before relying on it.</p>
      </section>
    </ToolPage>
  );
}

