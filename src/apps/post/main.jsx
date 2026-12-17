import { mount } from '../../shared/mount.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import Layout from '../../shared/Layout.jsx';
import { renderMarkdown } from '../../shared/markdown.js';

const el = document.getElementById('post-data');
const post = el ? JSON.parse(el.textContent) : null;
const catHref = (c) => (c === 'Tools' ? '/tools/' : c === 'Reading' ? '/reading/' : '/blog/?cat=' + encodeURIComponent(c));

function Post() {
  if (!post) {
    return <Layout current="blog"><article className="article wrap"><h1>Post not found</h1><p className="muted">That post does not exist or was removed.</p><p><a href="/blog/">← Back to all posts</a></p></article></Layout>;
  }
  const d = new Date(post.date + 'T00:00').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
  const mins = Math.max(1, Math.round(post.body.trim().split(/\s+/).length / 200));
  return (
    <Layout current={post.category === 'Tools' ? 'tools' : 'blog'}>
      <article className="article wrap">
        <Breadcrumbs trail={[['Home', '/'], post.category === 'Tools' ? ['Tools', '/tools/'] : ['Blog', '/blog/'], [post.title]]} />
        <p className="meta"><a className="cat" href={catHref(post.category)}>{post.category}</a> · <time dateTime={post.date}>{d}</time> · {mins} min read</p>
        <h1>{post.title}</h1>
        <ul className="chips">{post.tags.map((t) => <li key={t}>{t}</li>)}</ul>
        <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
      </article>
    </Layout>
  );
}

mount(<Post />);
