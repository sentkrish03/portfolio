import { useMemo, useState } from 'react';
import Layout from './Layout.jsx';
import { items as ALL } from 'virtual:site-content';

const BASE = ['Tools', 'Reading'];
const fmt = (d) => new Date(d + 'T00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
const catHref = (c) => (c === 'Tools' ? '/tools/' : c === 'Reading' ? '/reading/' : '/?cat=' + encodeURIComponent(c));

function Card({ p }) {
  return (
    <article className="post-card">
      <div className="thumb" aria-hidden="true"><span>{p.category}</span></div>
      <div className="body">
        <p className="meta">
          <a className="cat" href={catHref(p.category)}>{p.category}</a> · <time dateTime={p.date}>{fmt(p.date)}</time>{p.source ? ' · ' + p.source : ''}
        </p>
        <h2>
          <a href={p.href} {...(p.external ? { target: '_blank', rel: 'noopener' } : {})}>
            {p.title}{p.external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        </h2>
        <p className="summary">{p.summary}</p>
        <ul className="chips">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </article>
  );
}

// category: fixed for the Tools / Reading pages; the home page reads ?cat= from the address.
export default function Blog({ current, category, eyebrow, title, intro }) {
  const params = new URLSearchParams(location.search);
  const cat = category || params.get('cat') || '';
  const [q, setQ] = useState((params.get('q') || '').trim());

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return ALL.filter((p) => {
      if (cat && p.category !== cat) return false;
      const hay = (p.title + ' ' + p.summary + ' ' + p.category + ' ' + p.tags.join(' ')).toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [q, cat]);

  const names = [...BASE];
  ALL.forEach((p) => { if (!names.includes(p.category)) names.push(p.category); });
  const trimmed = q.trim();
  const note = trimmed || (cat && !category)
    ? shown.length + (shown.length === 1 ? ' post ' : ' posts ') + [trimmed && 'matching \u201c' + trimmed + '\u201d', cat && !category && 'in ' + cat].filter(Boolean).join(' ')
    : '';

  return (
    <Layout current={current}>
      <div className="wrap page-head">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
      <div className="wrap layout">
        <div>
          <p className="result-note" role="status" aria-live="polite">{note}</p>
          <div className="post-grid">
            {shown.length ? shown.map((p) => <Card key={p.id} p={p} />)
              : <p className="empty">{trimmed ? 'No posts match your search.' : 'Nothing here yet. New posts are coming soon.'}</p>}
          </div>
        </div>
        <aside className="sidebar" aria-label="Sidebar">
          <section className="widget" aria-labelledby="w-search">
            <h2 id="w-search">Search</h2>
            <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
              <label className="sr-only" htmlFor="q">Search posts</label>
              <input id="q" name="q" type="search" placeholder="Search posts…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn primary" type="submit">Search</button>
            </form>
          </section>
          <section className="widget" aria-labelledby="w-about">
            <h2 id="w-about">About me</h2>
            <p className="muted">I'm Senthilkumar Krishnan, a JD Edwards Solution Architect in Montréal. Notes, tools and reading on ERP, integration and architecture.</p>
            <p><a href="/about/">Read my story →</a></p>
          </section>
          <section className="widget" aria-labelledby="w-cats">
            <h2 id="w-cats">Categories</h2>
            <nav aria-label="Categories">
              <ul className="cat-list">
                <li><a href="/" aria-current={!cat && !trimmed ? 'page' : undefined}>All posts <span className="n">{ALL.length}</span></a></li>
                {names.map((n) => (
                  <li key={n}><a href={catHref(n)} aria-current={cat === n ? 'page' : undefined}>{n} <span className="n">{ALL.filter((p) => p.category === n).length}</span></a></li>
                ))}
              </ul>
            </nav>
          </section>
          <section className="widget" aria-labelledby="w-recent">
            <h2 id="w-recent">Recent posts</h2>
            <ul className="cat-list">
              {ALL.slice(0, 5).map((p) => (
                <li key={p.id}><a href={p.href} {...(p.external ? { target: '_blank', rel: 'noopener' } : {})}>{p.title}{p.external && <span className="sr-only"> (opens in a new tab)</span>}</a></li>
              ))}
              {!ALL.length && <li className="muted">No posts yet.</li>}
            </ul>
          </section>
        </aside>
      </div>
    </Layout>
  );
}
