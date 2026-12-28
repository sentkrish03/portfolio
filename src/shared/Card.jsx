import ToolIcon from './ToolIcon.jsx';
export const fmt = (d) => new Date(d + 'T00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
export const catHref = (c) => (c === 'Tools' ? '/tools/' : c === 'Reading' ? '/reading/' : '/insights/?type=' + encodeURIComponent(c));
export const tagHref = (t) => '/insights/?tag=' + encodeURIComponent(t);
export const hashtag = (t) => '#' + t.replace(/\s+/g, '');
export function Hashtags({ tags }) {
  return (
    <ul className="chips hashtags" aria-label="Hashtags">
      {tags.map((t) => <li key={t}><a href={tagHref(t)}>{hashtag(t)}</a></li>)}
    </ul>
  );
}
export const cta = (p) => (p.kind === 'tool' ? 'Open tool' : p.external ? 'Read at source' : p.category === 'News' ? 'View news' : p.category === 'Articles' ? 'Read article' : 'Read more');

// A steady colour for each category: fixed for the built-in ones, derived from the name for new ones.
export function hue(cat) {
  if (cat === 'Tools') return 172;
  if (cat === 'Reading') return 262;
  let h = 0;
  for (const ch of cat) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

export function Card({ p, featured }) {
  return (
    <article className={'post-card' + (featured ? ' featured' : '')}>
      {p.image
        ? <div className="thumb has-img" aria-hidden="true"><img src={p.image} alt="" loading="lazy" decoding="async" /></div>
        : <div className="thumb" aria-hidden="true" style={{ '--h': hue(p.category) }}>{p.kind === 'tool' ? <ToolIcon slug={p.slug} /> : <span>{p.category}</span>}</div>}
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
        <p className="cardcta" aria-hidden="true">{cta(p)} <span>→</span></p>
        {p.tags.length > 0 && <Hashtags tags={p.tags} />}
      </div>
    </article>
  );
}
