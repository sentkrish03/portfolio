import { mount } from '../../shared/mount.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import SectionNav from '../../shared/SectionNav.jsx';
import Layout from '../../shared/Layout.jsx';
import html from './about.html?raw';

const SECTIONS = [['about', 'About'], ['skills', 'Skills'], ['experience', 'Experience'], ['education', 'Education'], ['certifications', 'Certifications']];
const FOCUS = ['Enterprise Solution Architecture', 'Oracle JD Edwards EnterpriseOne', 'ERP Modernization & Transformation', 'Enterprise Application Integration', 'Manufacturing Systems & MES', 'Technical Leadership & Mentoring', 'Performance Optimization', 'Digital Transformation'];
const FACTS = [['17+', 'years in JD Edwards'], ['2009', 'started as a developer'], ['4', 'global employers'], ['Masters', 'Software Engineering']];

mount(
  <Layout current="about">
    <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['About']]} /></div>
    <section id="about" className="about-hero" aria-labelledby="h-about">
      <div className="wrap about-grid">
        <div className="about-intro">
          <div className="eyebrow">About me</div>
          <h1 id="h-about">Architecting enterprise solutions that drive <em>business transformation.</em></h1>
          <p className="lead">
            I'm a Senior Solutions Architect with 17+ years of experience specializing in Oracle JD Edwards
            EnterpriseOne, enterprise application integration, ERP modernization, and manufacturing technology.
            I bridge business requirements and technical architecture to deliver scalable, reliable, and sustainable
            enterprise solutions.
          </p>
          <p className="muted">
            Starting my career as a JD Edwards developer in 2009, I've progressed through technical leadership into
            enterprise solution architecture. My hands-on development background enables me to design practical
            solutions, guide technical teams, and support complex implementations from initial design through
            production deployment and continuous improvement.
          </p>
          <h2 className="focus-title">Focus areas</h2>
          <ul className="chips">{FOCUS.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <aside className="profile" aria-label="At a glance">
          <div className="profile-top">
            <span className="avatar" aria-hidden="true">SK</span>
            <div>
              <strong>Senthilkumar Krishnan</strong>
              <span>Senior Solutions Architect</span>
            </div>
          </div>
          <dl className="facts">
            {FACTS.map(([b, l]) => <div key={l}><dt>{l}</dt><dd>{b}</dd></div>)}
          </dl>
          <p className="now"><span className="dot" aria-hidden="true" />Now at Gildan Activewear · Montréal, Canada</p>
          <div className="cta">
            <a className="btn primary" href="/contact/">Get in touch</a>
            <a className="btn ghost" href="/tools/">See my tools</a>
          </div>
        </aside>
      </div>
    </section>
    <SectionNav sections={SECTIONS} />
    <div dangerouslySetInnerHTML={{ __html: html }} />
    <section className="home-section" aria-labelledby="h-about-cta">
      <div className="wrap">
        <div className="contact">
          <div className="eyebrow">Contact</div>
          <h2 id="h-about-cta">Let's talk.</h2>
          <p>Have an ERP challenge, integration or architecture question? I'd be glad to hear about it.</p>
          <a className="btn primary" href="/contact/">Send me a message</a>
        </div>
      </div>
    </section>
  </Layout>
);
