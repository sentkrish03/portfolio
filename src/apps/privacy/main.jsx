import { mount } from '../../shared/mount.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import Layout from '../../shared/Layout.jsx';
import { openConsent } from '../../shared/Consent.jsx';

mount(
  <Layout>
    <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['Privacy']]} /></div>
    <div className="wrap page-head">
      <div className="eyebrow">Privacy</div>
      <h1>Your information.</h1>
      <p>Senthilkumar Krishnan, Montréal, runs this site and is responsible for the personal information it collects. Last updated December 2026.</p>
    </div>
    <div className="wrap prose" style={{ paddingBottom: 64 }}>
      <h2>Contact form</h2>
      <p>If you send a message, your name, email address and message are passed to me by email through Web3Forms, a form delivery service. I use them only to reply and do not sell or share them for marketing.</p>
      <h2>Analytics</h2>
      <p>Only if you accept, Google Analytics sets cookies and records the pages you visit and actions such as using a tool, opening Sentkrish Learn or sending the contact form (never what you type), your device and browser type and your approximate location, so I can see what is useful. Google may process this outside Quebec and Canada. If you decline, nothing from Google is loaded.</p>
      <p><button type="button" className="btn ghost" onClick={openConsent}>Change your cookie choice</button></p>
      <h2>Hosting</h2>
      <p>The site is hosted on GitHub Pages. GitHub may log visitors' IP addresses for security.</p>
      <h2>What stays in your browser</h2>
      <p>Your light or dark theme, your cookie choice and any design made in the Layout Designer are saved on your own device. Text and files you put into the tools are processed in your browser and are not sent to me.</p>
      <h2>Your rights</h2>
      <p>You can ask to see, correct or delete the information I hold about you, or withdraw your consent, by writing through the <a href="/contact/">contact form</a>. You can also complain to the Commission d'accès à l'information du Québec.</p>
    </div>
  </Layout>
);
