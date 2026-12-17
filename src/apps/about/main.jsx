import { mount } from '../../shared/mount.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import SectionNav from '../../shared/SectionNav.jsx';
import Layout from '../../shared/Layout.jsx';
import html from './about.html?raw';

const SECTIONS = [['about', 'About'], ['skills', 'Skills'], ['experience', 'Experience'], ['education', 'Education'], ['certifications', 'Certifications']];

mount(
  <Layout current="about">
      <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['About']]} /></div>
    <div className="wrap page-head">
      <div className="eyebrow">Senior Solutions Architect · ERP Modernization · Digital Transformation</div>
      <h1>About me</h1>
      <p>Who I am, what I work with, where I've worked and what I've studied.</p>
    </div>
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
