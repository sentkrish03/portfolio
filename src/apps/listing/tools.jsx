import { useMemo, useState } from 'react';
import { mount } from '../../shared/mount.jsx';
import Layout from '../../shared/Layout.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import { hue, fmt } from '../../shared/Card.jsx';
import ToolIcon from '../../shared/ToolIcon.jsx';
import { items } from 'virtual:site-content';

const tools = items.filter((p) => p.category === 'Tools');
const SEARCH = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;

function Tools() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const groups = ['Integration', 'Reference', 'Design', 'Dates & schedules', 'Learning', 'Other'].filter((g) => tools.some((t) => t.group === g));
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return tools.filter((t) => (!tag || t.group === tag) && words.every((w) => (t.title + ' ' + t.summary + ' ' + t.tags.join(' ')).toLowerCase().includes(w)));
  }, [q, tag]);

  return (
    <Layout current="tools">
      <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['Tools']]} /></div>
      <div className="wrap page-head">
        <div className="eyebrow">Tools</div>
        <h1>Tools I've built</h1>
        <p>Free tools I've built. The JD Edwards and ERP utilities run in your browser, so nothing you type into them leaves your device.</p>
      </div>
      <div className="wrap tools-page">
        {tools.length > 1 && (
          <div className="tools-bar">
            <form role="search" className="searchbar" onSubmit={(e) => e.preventDefault()}>
              <div className="field">
                {SEARCH}
                <label className="sr-only" htmlFor="tq">Search tools</label>
                <input id="tq" type="search" placeholder="Search tools…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </form>
            <ul className="pills" aria-label="Filter by type">
              <li><button type="button" aria-pressed={!tag} onClick={() => setTag('')}>All</button></li>
              {groups.map((t) => <li key={t}><button type="button" aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button></li>)}
            </ul>
          </div>
        )}
        <p className="result-note" role="status" aria-live="polite">{(q.trim() || tag) ? shown.length + (shown.length === 1 ? ' tool found' : ' tools found') : ''}</p>
        <ul className="tool-grid">
          {shown.map((t) => (
            <li key={t.id} className="tool-card" style={{ '--h': hue(t.category) }}>
              <div className="tool-icon" aria-hidden="true"><ToolIcon slug={t.slug} /></div>
              <h2><a href={t.href} {...(t.external ? { target: '_blank', rel: 'noopener' } : {})}>{t.title}{t.external && <span className="sr-only"> (opens in a new tab)</span>}</a></h2>
              <p className="summary">{t.summary}</p>
              <ul className="chips">{t.tags.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="tool-foot">
                <span className="muted">Added {fmt(t.date)}</span>
                <a className="btn primary" href={t.href} {...(t.external ? { target: '_blank', rel: 'noopener' } : {})}>Open tool <span aria-hidden="true">→</span></a>
              </div>
            </li>
          ))}
          <li className="tool-card soon">
            <div className="tool-icon" aria-hidden="true">+</div>
            <h2>More on the way</h2>
            <p className="summary">I add new utilities as I build them. Have an idea for one?</p>
            <div className="tool-foot"><a className="btn ghost" href="/contact/">Suggest a tool</a></div>
          </li>
        </ul>
        {!shown.length && <p className="empty">No tools match. Try a different word or filter.</p>}
      </div>
    </Layout>
  );
}

mount(<Tools />);
