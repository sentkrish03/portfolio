import { mount } from '../../shared/mount.jsx';
import Layout from '../../shared/Layout.jsx';

mount(
  <Layout>
    <div className="wrap page-head">
      <div className="eyebrow">404</div>
      <h1>Page not found</h1>
      <p>That page does not exist or has moved.</p>
      <p><a className="btn primary" href="/">Back to home</a></p>
    </div>
  </Layout>
);
