// Finds every post (content/posts/*.md) and every tool (tools/<name>/meta.json),
// exposes them as the virtual module "virtual:site-content", and writes one static
// page per post at /insights/<slug>/ when building.
import fs from 'node:fs';
import path from 'node:path';
import { parsePost } from '../src/shared/frontmatter.js';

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
      tags: t.tags || [], source: '', image: '', href: '/tools/' + t.slug + '/', external: false,
    })),
  ];
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

// ---- SEO ----
const SITE = (() => {
  try { return 'https://' + fs.readFileSync(path.join(process.cwd(), 'CNAME'), 'utf8').trim(); } catch (e) { return 'https://www.sentkrish.com'; }
})();
const SITE_NAME = 'Senthilkumar Krishnan';
const OG_IMAGE = SITE + '/og-image.png';

const PERSON = {
  '@type': 'Person', '@id': SITE + '/#person', name: SITE_NAME, url: SITE + '/',
  jobTitle: 'JD Edwards Solution Architect',
  description: 'Solution architect with 17+ years in Oracle JD Edwards EnterpriseOne, AS400 and ERP integration.',
  address: { '@type': 'PostalAddress', addressLocality: 'Montreal', addressRegion: 'QC', addressCountry: 'CA' },
  knowsAbout: ['Oracle JD Edwards EnterpriseOne', 'AS400', 'ERP integration'],
};
const WEBSITE = { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: SITE_NAME, inLanguage: 'en', publisher: { '@id': SITE + '/#person' } };

function jsonLd(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>';
}

// "/tools/julian-converter/index.html" -> "https://www.sentkrish.com/tools/julian-converter/"
function canonicalFor(htmlPath) {
  const clean = htmlPath.replace(/index\.html$/, '').replace(/\.html$/, '');
  return SITE + (clean.startsWith('/') ? clean : '/' + clean);
}

function metaContent(html, name) {
  const m = html.match(new RegExp('<meta name="' + name + '" content="([^"]*)"'));
  return m ? m[1] : '';
}

function seoTags(html, { url, type = 'website', extra = '' }) {
  const t = (html.match(/<title>([\s\S]*?)<\/title>/) || [, SITE_NAME])[1];
  const d = metaContent(html, 'description');
  const out = [
    '<link rel="canonical" href="' + url + '">',
    '<meta property="og:site_name" content="' + SITE_NAME + '">',
    '<meta property="og:type" content="' + type + '">',
    '<meta property="og:title" content="' + t + '">',
    d ? '<meta property="og:description" content="' + d + '">' : '',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + OG_IMAGE + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + t + '">',
    d ? '<meta name="twitter:description" content="' + d + '">' : '',
    '<meta name="twitter:image" content="' + OG_IMAGE + '">',
    extra,
  ];
  return out.filter(Boolean).join('\n');
}

function addSeo(html, htmlPath) {
  // Not indexable, or not a real page: leave alone (post.html is filled in per post later).
  if (/name="robots"[^>]*noindex/.test(html) || htmlPath === '/post.html') return html;
  if (htmlPath === '/404.html') return html.replace('</head>', '<meta name="robots" content="noindex">\n</head>');
  const url = canonicalFor(htmlPath);
  const home = url === SITE + '/';
  const extra = home ? jsonLd({ '@context': 'https://schema.org', '@graph': [WEBSITE, PERSON] }) : '';
  const robots = '<meta name="robots" content="index, follow, max-image-preview:large">';
  return html.replace('</head>', robots + '\n' + seoTags(html, { url, extra }) + '\n</head>');
}

function sitemapXml(root, outDir) {
  const posts = readPosts(root).filter((p) => p.body);
  const tools = readTools(root);
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    ['/', today], ['/about/', today], ['/tools/', today], ['/insights/', today], ['/reading/', today], ['/contact/', today],
    ...tools.map((t) => ['/tools/' + t.slug + '/', t.date]),
    ...posts.map((p) => ['/insights/' + p.slug + '/', p.date]),
  ];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([u, d]) => '  <url><loc>' + SITE + u + '</loc><lastmod>' + d + '</lastmod></url>').join('\n') + '\n</urlset>\n';
}

export function renderPostPage(template, post) {
  const data = JSON.stringify({ slug: post.slug, title: post.title, date: post.date, category: post.category, tags: post.tags, body: post.body, source: post.source, image: post.image })
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const title = post.title.replace(/</g, '&lt;') + ' — Senthilkumar Krishnan';
  let html = template.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>');
  html = html.replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + escAttr(post.summary) + '">');
  const url = SITE + '/insights/' + post.slug + '/';
  const image = post.image && !/\.svg$/i.test(post.image) ? (/^https?:/i.test(post.image) ? post.image : SITE + post.image) : '';
  const article = jsonLd({
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.summary,
    datePublished: post.date, dateModified: post.date, mainEntityOfPage: url, inLanguage: 'en',
    author: { '@id': SITE + '/#person', '@type': 'Person', name: SITE_NAME, url: SITE + '/' },
    ...(image ? { image } : {}), ...(post.tags && post.tags.length ? { keywords: [].concat(post.tags).join(', ') } : {}),
  });
  html = html.replace('</head>', '<meta name="robots" content="index, follow, max-image-preview:large">\n' + seoTags(html, { url, type: 'article', extra: article }) + '\n</head>');
  if (image) html = html.split(OG_IMAGE).join(image);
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
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => addSeo(html.replace('</head>', THEME_SNIPPET + '\n</head>'), (ctx && ctx.path || '').split('?')[0]) },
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
        fs.writeFileSync(path.join(root, outDir, 'sitemap.xml'), sitemapXml(root, outDir));
        fs.writeFileSync(path.join(root, outDir, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ' + SITE + '/sitemap.xml\n');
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
