import { useMemo, useState } from 'react';
import Layout from './Layout.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';
import { Card, catHref } from './Card.jsx';
import { items as ALL } from 'virtual:site-content';

const BASE = ['Tools', 'Reading'];
const SEARCH = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;

// category: fixed for the Reading / Tools pages; the Blog page reads ?cat= from the address.
export default function Blog({ current = 'blog', category, eyebrow, title, intro }) {
  const params = new URLSearchParams(location.search);
  const cat = category || params.get('cat') || '';
  const [q, setQ] = useState((params.get('q') || '').trim());
  const trimmed = q.trim();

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
  const note = trimmed || (cat && !category)
    ? shown.length + (shown.length === 1 ? ' post ' : ' posts ') + [trimmed && 'matching \u201c' + trimmed + '\u201d', cat && !category && 'in ' + cat].filter(Boolean).join(' ')
    : '';
  const feature = !category && !cat && !trimmed && shown.length > 2;

  return (
    <Layout current={current}>
      <div className="wrap"><Breadcrumbs trail={category === 'Reading' ? [['Home', '/'], ['Blog', '/blog/'], ['Reading']] : [['Home', '/'], ['Blog']]} /></div>
      <div className="wrap page-head">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
      <div className="wrap layout">
        <div className="main-col">
          <form role="search" className="searchbar" onSubmit={(e) => e.preventDefault()}>
            <div className="field">
              {SEARCH}
              <label className="sr-only" htmlFor="q">Search posts</label>
              <input id="q" name="q" type="search" placeholder="Search posts…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <button className="btn primary" type="submit">Search</button>
          </form>
          <nav aria-label="Filter by category"><ul className="pills">
            <li><a href="/blog/" aria-current={!cat && !category ? 'page' : undefined}>All</a></li>
            {names.map((n) => <li key={n}><a href={catHref(n)} aria-current={cat === n ? 'page' : undefined}>{n}</a></li>)}
          </ul></nav>
          <p className="result-note" role="status" aria-live="polite">{note}</p>
          <div className="post-grid">
            {shown.length ? shown.map((p, i) => <Card key={p.id} p={p} featured={feature && i === 0} />)
              : <p className="empty">{trimmed ? 'No posts match your search.' : 'Nothing here yet. New posts are coming soon.'}</p>}
          </div>
        </div>
        <aside className="sidebar" aria-label="Sidebar">
          <section className="widget" aria-labelledby="w-about">
            <h2 id="w-about">About me</h2>
            <p className="muted">I'm Senthilkumar Krishnan, a JD Edwards Solution Architect in Montréal. Notes, tools and reading on ERP, integration and architecture.</p>
            <p><a href="/about/">Read my story →</a></p>
          </section>
          <section className="widget" aria-labelledby="w-cats">
            <h2 id="w-cats">Categories</h2>
            <nav aria-label="Categories">
              <ul className="cat-list">
                <li><a href="/blog/" aria-current={!cat && !trimmed && !category ? 'page' : undefined}>All posts <span className="n">{ALL.length}</span></a></li>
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
