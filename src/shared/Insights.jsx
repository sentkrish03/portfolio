import { useEffect, useMemo, useState } from 'react';
import Layout from './Layout.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';
import { Card } from './Card.jsx';
import { items } from 'virtual:site-content';

const POSTS = items.filter((p) => p.kind === 'post');
const TYPES = ['News', 'Articles', 'Resources'];          // always shown, in this order
const PAGE = 9;
const SEARCH = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
const FILTER = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>;

// category: fixed for the Reading page; otherwise ?type= (or the older ?cat=) selects a tab.
export default function Insights({ current = 'insights', category, eyebrow = 'Insights', title = 'Insights', intro }) {
  const params = new URLSearchParams(location.search);
  const [type, setType] = useState(category || params.get('type') || params.get('cat') || '');
  const [q, setQ] = useState((params.get('q') || '').trim());
  const [topic, setTopic] = useState('');
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);

  const types = [...TYPES];
  POSTS.forEach((p) => { if (!types.includes(p.category)) types.push(p.category); });
  const topics = [...new Set(POSTS.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b));

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return POSTS.filter((p) => {
      if (type && p.category !== type) return false;
      if (topic && !p.tags.includes(topic)) return false;
      const hay = (p.title + ' ' + p.summary + ' ' + p.category + ' ' + p.tags.join(' ')).toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [q, type, topic]);

  useEffect(() => setPage(1), [q, type, topic]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const from = (page - 1) * PAGE;
  const view = shown.slice(from, from + PAGE);
  const count = (t) => POSTS.filter((p) => !t || p.category === t).length;
  const filtered = !!(q.trim() || topic);
  const crumb = category ? [['Home', '/'], ['Insights', '/insights/'], [category]] : [['Home', '/'], ['Insights']];

  return (
    <Layout current={current}>
      <div className="wrap"><Breadcrumbs trail={crumb} /></div>
      <div className="wrap page-head">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{intro || 'News, articles and resources on JD Edwards, ERP integration and enterprise architecture.'}</p>
      </div>

      <div className="wrap insights">
        <div className="insights-bar">
          {!category && (
            <div role="group" aria-label="Content type" className="tabs">
              <button type="button" aria-pressed={!type} onClick={() => setType('')}>All <span className="n">{count()}</span></button>
              {types.map((t) => <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>{t} <span className="n">{count(t)}</span></button>)}
            </div>
          )}
          <button type="button" className="filter-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
            {FILTER}{open ? 'Hide filters' : 'Show filters'}{topic && !open ? ' (1)' : ''}
          </button>
        </div>

        <div id="filters" className="filters-panel" hidden={!open}>
          <label>Topic
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">Any</option>
              {topics.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          {(topic || q) && <button type="button" className="btn ghost" onClick={() => { setTopic(''); setQ(''); }}>Clear filters</button>}
        </div>

        <form role="search" className="searchbar" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            {SEARCH}
            <label className="sr-only" htmlFor="q">Search insights</label>
            <input id="q" name="q" type="search" placeholder="Search insights…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn primary" type="submit">Search</button>
        </form>

        <p className="result-note" role="status" aria-live="polite">
          {shown.length
            ? 'Items ' + (from + 1) + '\u2013' + (from + view.length) + ' of ' + shown.length + (filtered ? ' matching your filters' : '')
            : ''}
        </p>

        {view.length ? (
          <div className="post-grid">
            {view.map((p, i) => <Card key={p.id} p={p} featured={page === 1 && !type && !filtered && shown.length > 2 && i === 0} />)}
          </div>
        ) : (
          <p className="empty">{filtered ? 'No insights match. Try a different word or topic.' : type ? 'Nothing in ' + type + ' yet. Check back soon.' : 'Nothing here yet. New insights are coming soon.'}</p>
        )}

        {pages > 1 && (
          <nav className="pager" aria-label="Pagination">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page">←</button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-current={n === page ? 'page' : undefined} aria-label={'Page ' + n} onClick={() => { setPage(n); window.scrollTo({ top: 0 }); }}>{n}</button>
            ))}
            <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page">→</button>
          </nav>
        )}
      </div>
    </Layout>
  );
}
