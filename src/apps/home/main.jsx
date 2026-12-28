import { mount } from '../../shared/mount.jsx';
import Layout from '../../shared/Layout.jsx';
import { Card } from '../../shared/Card.jsx';
import { items } from 'virtual:site-content';

const STATS = [['17+', 'years in JD Edwards'], ['4', 'global employers'], ['Masters', 'Software Engineering'], ['2', 'countries · India & Canada']];
const SERVICES = [
  ['Solution architecture', 'I own the technical design of JD Edwards solutions end to end, from functional requirements to specifications, build guidance and testing.'],
  ['Integrations & interfaces', 'I choose the right way to extend or integrate EnterpriseOne, from business services to batch interfaces, so systems talk reliably.'],
  ['Implementation & support', 'I guide development through go-live and beyond, with gap and root-cause analysis, process optimisation and user training.'],
];
// Original drawing: systems joined to one hub, which is what an integration does.
const ART = (
  <svg className="hero-art" viewBox="0 0 400 400" aria-hidden="true">
    <circle cx="200" cy="200" r="176" fill="#14301F" />
    <circle cx="200" cy="200" r="118" fill="none" stroke="#F3EADB" strokeOpacity=".28" strokeWidth="2" strokeDasharray="4 8" className="orbit" />
    <path d="M200 200L96 112M200 200L322 124M200 200L110 300M200 200L300 296" stroke="#F3EADB" strokeOpacity=".3" strokeWidth="3" />
    <path className="flow" d="M200 200L96 112M200 200L322 124M200 200L110 300M200 200L300 296" stroke="#9CC4A8" strokeWidth="3" />
    <circle cx="200" cy="200" r="58" fill="#2F5C44" />
    <rect x="174" y="174" width="52" height="52" rx="14" fill="#F3EADB" />
    <circle cx="200" cy="200" r="10" fill="#FF7F50" />
    <rect className="float" x="60" y="84" width="72" height="52" rx="14" fill="#F3EADB" fillOpacity=".9" />
    <circle className="float" style={{ animationDelay: '-2s' }} cx="322" cy="124" r="34" fill="#4F8A68" fillOpacity=".92" />
    <circle className="float" style={{ animationDelay: '-4s' }} cx="110" cy="300" r="26" fill="#F3EADB" fillOpacity=".9" />
    <rect className="float" style={{ animationDelay: '-5.5s' }} x="270" y="270" width="64" height="64" rx="20" fill="#FBF6EC" fillOpacity=".82" />
    <circle cx="354" cy="236" r="9" fill="#FF7F50" />
    <circle cx="56" cy="214" r="7" fill="#F3EADB" />
  </svg>
);

const tools = items.filter((p) => p.kind === 'tool').slice(0, 3);
const posts = items.filter((p) => p.kind === 'post').slice(0, 3);

function Head({ eyebrow, title, href, link }) {
  return (
    <div className="section-head">
      <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div>
      {href && <a className="more" href={href}>{link}<span aria-hidden="true"> →</span></a>}
    </div>
  );
}

mount(
  <Layout current="home">
    <section className="wrap home-hero" aria-labelledby="hero-title">
      <div className="hero-split">
        <div>
          <div className="eyebrow">Solution Architect · Montréal, Canada</div>
          <h1 id="hero-title">Making ERP <em>work</em> for the business.</h1>
          <p className="lead">I'm Senthilkumar Krishnan. For over 17 years I've designed, built and supported Oracle JD Edwards EnterpriseOne systems, turning business needs into reliable, well-documented technical solutions.</p>
          <div className="cta">
            <a className="btn primary" href="/tools/">See my tools</a>
            <a className="btn ghost" href="/about/">About me</a>
            <a className="btn ghost" href="/contact/">Get in touch</a>
          </div>
        </div>
        {ART}
      </div>
      <div className="stats">
        {STATS.map(([n, l]) => <div className="stat" key={l}><b>{n}</b><span>{l}</span></div>)}
      </div>
    </section>

    <section className="home-section" aria-labelledby="h-do">
      <div className="wrap">
        <Head eyebrow="What I do" title="Technical and functional, end to end." href="/about/" link="More about me" />
        <div className="cards">
          {SERVICES.map(([t, d]) => <div className="card service" key={t}><h3 id={'s-' + t.length}>{t}</h3><p className="muted">{d}</p></div>)}
        </div>
      </div>
    </section>

    {tools.length > 0 && (
      <section className="home-section alt" aria-labelledby="h-tools">
        <div className="wrap">
          <Head eyebrow="Tools" title="Tools I've built." href="/tools/" link="All tools" />
          <div className="post-grid">{tools.map((p) => <Card key={p.id} p={p} />)}</div>
        </div>
      </section>
    )}

    {posts.length > 0 && (
      <section className="home-section" aria-labelledby="h-posts">
        <div className="wrap">
          <Head eyebrow="Insights" title="Latest insights." href="/insights/" link="All insights" />
          <div className="post-grid">{posts.map((p) => <Card key={p.id} p={p} />)}</div>
        </div>
      </section>
    )}

    <section className="home-section" aria-labelledby="h-cta">
      <div className="wrap">
        <div className="contact">
          <div className="eyebrow">Contact</div>
          <h2 id="h-cta">Let's talk.</h2>
          <p>Have an ERP challenge, integration or architecture question? I'd be glad to hear about it.</p>
          <a className="btn primary" href="/contact/">Send me a message</a>
        </div>
      </div>
    </section>
  </Layout>
);
