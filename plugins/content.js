// Finds every post (content/posts/*.md) and every tool (tools/<name>/meta.json),
// exposes them as the virtual module "virtual:site-content", and writes one static
// page per post at /insights/<slug>/ when building.
import fs from 'node:fs';
import path from 'node:path';
import { parsePost } from '../src/shared/frontmatter.js';
import { addSeo, postTags, robotsTxt, sitemapXml, escAttr } from './seo.js';

const VIRTUAL = 'virtual:site-content';
const THEME_SNIPPET = "<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>";

function isoDate(v) {
  const s = String(v || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : new Date().toISOString().slice(0, 10);
}

export function readPosts(root) {
  const dir = path.join(root, 'content', 'posts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
    const slug = f.replace(/\.md$/, '');
    const { data, body } = parsePost(fs.readFileSync(path.join(dir, f), 'utf8'));
    return {
      slug, title: data.title || slug, date: isoDate(data.date), category: data.category || 'Reading',
      summary: data.summary || '', tags: data.tags, link: data.link || '', source: data.source || '', image: data.image || '',
      draft: data.draft === true, body,
    };
  }).filter((p) => !p.draft && (p.link || p.body));
}

export function readTools(root) {
  const dir = path.join(root, 'tools');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, 'meta.json'))).map((d) => {
    const meta = JSON.parse(fs.readFileSync(path.join(dir, d.name, 'meta.json'), 'utf8'));
    return { slug: d.name, ...meta, date: isoDate(meta.date) };
  });
}

export function toItems(posts, tools) {
  const items = [
    ...posts.map((p) => ({
      id: 'post-' + p.slug, kind: 'post', title: p.title, date: p.date, category: p.category, summary: p.summary,
      tags: p.tags, source: p.source, image: p.image || '', href: p.link || '/insights/' + p.slug + '/', external: /^https?:/i.test(p.link),
    })),
    ...tools.map((t) => ({
      id: 'tool-' + t.slug, kind: 'tool', title: t.title, date: t.date, category: 'Tools', summary: t.summary,
      tags: t.tags || [], group: t.group || 'Other', slug: t.slug, source: '', image: '', href: t.link || '/tools/' + t.slug + '/', external: !!t.link,
    })),
  ];
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function renderPostPage(template, post) {
  const data = JSON.stringify({ slug: post.slug, title: post.title, date: post.date, category: post.category, tags: post.tags, body: post.body, source: post.source, image: post.image })
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const title = post.title.replace(/</g, '&lt;') + ' — Senthilkumar Krishnan';
  let html = template.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>');
  html = html.replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + escAttr(post.summary) + '">');
  html = html.replace('</head>', postTags(post, title.replace(/&lt;/g, '<')) + '\n</head>');
  return html.replace('</head>', '<script type="application/json" id="post-data">' + data + '</script>\n</head>');
}

export default function contentPlugin() {
  let root = process.cwd();
  let outDir = 'dist';
  return {
    name: 'site-content',
    configResolved(cfg) { root = cfg.root; outDir = cfg.build.outDir; },
    resolveId(id) { return id === VIRTUAL ? '\0' + VIRTUAL : null; },
    load(id) {
      if (id !== '\0' + VIRTUAL) return null;
      return 'export const items = ' + JSON.stringify(toItems(readPosts(root), readTools(root))) + ';';
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html, ctx) => addSeo(html, path.relative(root, ctx.filename).split(path.sep).join('/'), readTools(root)).replace('</head>', THEME_SNIPPET + '\n</head>'),
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = (req.url || '').split('?')[0].match(/^\/insights\/([^/]+)\/?$/);
        if (!m) return next();
        const post = readPosts(root).find((p) => p.slug === decodeURIComponent(m[1]));
        if (!post) return next();
        const tpl = fs.readFileSync(path.join(root, 'post.html'), 'utf8');
        const html = await server.transformIndexHtml(req.url, renderPostPage(tpl, post));
        res.setHeader('Content-Type', 'text/html'); res.end(html);
      });
    },
    closeBundle() {
      if (fs.existsSync(path.join(root, outDir))) {
        fs.writeFileSync(path.join(root, outDir, 'robots.txt'), robotsTxt());
        fs.writeFileSync(path.join(root, outDir, 'sitemap.xml'), sitemapXml(readPosts(root), readTools(root)));
      }
      if (!fs.existsSync(path.join(root, outDir, 'post.html'))) return;
      const tpl = fs.readFileSync(path.join(root, outDir, 'post.html'), 'utf8');
      for (const p of readPosts(root).filter((x) => x.body)) {
        const dir = path.join(root, outDir, 'insights', p.slug);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), renderPostPage(tpl, p));
      }
      fs.rmSync(path.join(root, outDir, 'post.html'));
    },
  };
}
