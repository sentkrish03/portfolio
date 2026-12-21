// Search-engine and social-preview tags for every page, plus robots.txt and sitemap.xml.
// Used by plugins/content.js. Change SITE if the domain ever changes.
export const SITE = 'https://www.sentkrish.com';
export const AUTHOR = 'Senthilkumar Krishnan';
export const DEFAULT_IMAGE = '/og-image.png';

// Optional: paste the code from Google Search Console's "HTML tag" verification here
// (only the content="..." value). Leave empty if you verified the domain by DNS.
export const GOOGLE_SITE_VERIFICATION = '';

// Google Tag Manager container. Analytics and other tags are set up at tagmanager.google.com,
// not here. Leave empty to turn it off. It is not added to the admin page.
export const GTM_ID = 'GTM-5TVHDKVP';
const GTM_HEAD = GTM_ID ? "<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','" + GTM_ID + "');</script>" : '';
const GTM_BODY = GTM_ID ? '<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=' + GTM_ID + '" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>' : '';

/** Adds Google Tag Manager to a page (head script + body noscript). */
export function addGtm(html) {
  if (!GTM_ID || html.includes('googletagmanager.com/gtm.js')) return html;
  return html.replace('</head>', GTM_HEAD + '\n</head>').replace(/<body([^>]*)>/, '<body$1>\n' + GTM_BODY);
}

const PERSON = {
  '@type': 'Person',
  '@id': SITE + '/#person',
  name: AUTHOR,
  url: SITE + '/about/',
  jobTitle: 'Senior Solutions Architect',
  description: 'Solution Architect with 17+ years in Oracle JD Edwards EnterpriseOne, AS400 and ERP integration.',
  address: { '@type': 'PostalAddress', addressLocality: 'Montréal', addressRegion: 'QC', addressCountry: 'CA' },
  worksFor: { '@type': 'Organization', name: 'Gildan Activewear' },
  knowsAbout: ['Oracle JD Edwards EnterpriseOne', 'ERP integration', 'Enterprise architecture', 'AS400', 'JDE Orchestrator', 'Manufacturing systems'],
};
const WEBSITE = { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: AUTHOR, inLanguage: 'en', publisher: { '@id': SITE + '/#person' } };

export function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function unesc(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
const abs = (p) => (/^https?:/i.test(p) ? p : SITE + p);
const jsonld = (obj) => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', ...obj }).replace(/</g, '\\u003c') + '</script>';

// The page's URL path from its source file: /tools/index.html -> /tools/, /404.html -> /404.html
export function urlPath(file) {
  return ('/' + String(file).replace(/^\/+/, '')).replace(/index\.html$/, '');
}

/** Builds the <head> tags for one page. */
export function headTags({ path, title, description, type = 'website', image, noindex = false, schema }) {
  const url = abs(path);
  const img = abs(image && !/\.svg$/i.test(image) ? image : DEFAULT_IMAGE);
  const t = [
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<meta name="theme-color" content="#0f766e">',
  ];
  if (noindex) {
    t.push('<meta name="robots" content="noindex, follow">');
    return t.join('\n');
  }
  t.push(
    '<link rel="canonical" href="' + escAttr(url) + '">',
    '<meta name="author" content="' + AUTHOR + '">',
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<meta property="og:type" content="' + type + '">',
    '<meta property="og:site_name" content="' + AUTHOR + '">',
    '<meta property="og:locale" content="en_CA">',
    '<meta property="og:url" content="' + escAttr(url) + '">',
    '<meta property="og:title" content="' + escAttr(title) + '">',
    '<meta property="og:description" content="' + escAttr(description) + '">',
    '<meta property="og:image" content="' + escAttr(img) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + escAttr(title) + '">',
    '<meta name="twitter:description" content="' + escAttr(description) + '">',
    '<meta name="twitter:image" content="' + escAttr(img) + '">',
  );
  if (GOOGLE_SITE_VERIFICATION) t.push('<meta name="google-site-verification" content="' + escAttr(GOOGLE_SITE_VERIFICATION) + '">');
  if (schema) t.push(jsonld(schema));
  return t.join('\n');
}

const crumbs = (list) => ({
  '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })),
});

/** Structured data (schema.org) for the fixed pages and tools, chosen by URL path. */
function schemaFor(path, title, description, tools) {
  if (path === '/') return { '@graph': [WEBSITE, PERSON] };
  if (path === '/about/') return { '@graph': [{ '@type': 'ProfilePage', url: abs(path), name: title, mainEntity: PERSON, isPartOf: { '@id': WEBSITE['@id'] } }, crumbs([['Home', '/'], ['About', path]])] };
  const tool = path.match(/^\/tools\/([^/]+)\/$/);
  if (tool) {
    const meta = tools.find((x) => x.slug === tool[1]) || {};
    return {
      '@graph': [{
        '@type': 'WebApplication', name: meta.title || title, description: meta.summary || description, url: abs(path),
        applicationCategory: 'DeveloperApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@id': PERSON['@id'] }, datePublished: meta.date,
        keywords: (meta.tags || []).join(', '),
      }, crumbs([['Home', '/'], ['Tools', '/tools/'], [meta.title || title, path]])],
    };
  }
  const section = { '/tools/': 'Tools', '/reading/': 'Reading', '/insights/': 'Insights', '/contact/': 'Contact' }[path];
  if (section) {
    return { '@graph': [{ '@type': path === '/contact/' ? 'ContactPage' : 'CollectionPage', url: abs(path), name: title, description, isPartOf: { '@id': WEBSITE['@id'] }, author: { '@id': PERSON['@id'] } }, crumbs([['Home', '/'], [section, path]])] };
  }
  return null;
}

/** Adds the tags to a page built from one of the site's index.html files. */
export function addSeo(html, file, tools) {
  if (file === 'post.html' || /rel="canonical"/.test(html) || /id="post-data"/.test(html)) return html; // posts get their own tags
  const path = urlPath(file);
  const title = unesc((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || AUTHOR);
  const description = unesc((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  if (/<meta name="robots"/.test(html)) {
    // Pages that already say what robots should do (admin) only get the icon.
    return html.replace('</head>', '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n</head>');
  }
  const noindex = path === '/404.html';
  return addGtm(html).replace('</head>', headTags({ path, title, description, noindex, schema: schemaFor(path, title, description, tools) }) + '\n</head>');
}

/** Tags for one post at /insights/<slug>/. */
export function postTags(post, fullTitle) {
  const path = '/insights/' + post.slug + '/';
  return headTags({
    path, title: fullTitle, description: post.summary, type: 'article', image: post.image,
    schema: {
      '@graph': [{
        '@type': 'BlogPosting', headline: post.title, description: post.summary, datePublished: post.date, dateModified: post.date,
        url: abs(path), mainEntityOfPage: abs(path), inLanguage: 'en', keywords: (post.tags || []).join(', '), articleSection: post.category,
        image: abs(post.image || DEFAULT_IMAGE), author: { '@id': PERSON['@id'], '@type': 'Person', name: AUTHOR, url: SITE + '/about/' },
        publisher: { '@id': PERSON['@id'], '@type': 'Person', name: AUTHOR },
      }, crumbs([['Home', '/'], ['Insights', '/insights/'], [post.title, path]])],
    },
  }) + '\n<meta property="article:published_time" content="' + post.date + '">'
    + '\n<meta property="article:author" content="' + SITE + '/about/">'
    + (post.tags || []).map((t) => '\n<meta property="article:tag" content="' + escAttr(t) + '">').join('');
}

export function robotsTxt() {
  return 'User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ' + SITE + '/sitemap.xml\n';
}

export function sitemapXml(posts, tools) {
  const latest = [...posts.map((p) => p.date), ...tools.map((t) => t.date)].sort().pop();
  const urls = [
    ['/', latest, '1.0'],
    ['/about/', null, '0.9'],
    ['/tools/', tools.map((t) => t.date).sort().pop(), '0.8'],
    ['/insights/', posts.map((p) => p.date).sort().pop(), '0.8'],
    ['/reading/', null, '0.5'],
    ['/contact/', null, '0.5'],
    ...tools.map((t) => ['/tools/' + t.slug + '/', t.date, '0.7']),
    ...posts.filter((p) => p.body).map((p) => ['/insights/' + p.slug + '/', p.date, '0.7']),
  ];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(([p, d, pr]) => '  <url><loc>' + SITE + p + '</loc>' + (d ? '<lastmod>' + d + '</lastmod>' : '') + '<priority>' + pr + '</priority></url>').join('\n')
    + '\n</urlset>\n';
}
