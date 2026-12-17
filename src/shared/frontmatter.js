// Minimal frontmatter reader/writer for the post files in content/posts/*.md.
// Supported keys: title, date, category, summary, tags, link, source, image, draft.
function parseValue(raw) {
  const v = raw.trim();
  if (v === '') return '';
  if (v[0] === '"' || v[0] === '[') { try { return JSON.parse(v); } catch (e) { /* fall through */ } }
  if (v[0] === '[' && v.endsWith(']')) return v.slice(1, -1).split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v.replace(/^'(.*)'$/, '$1');
}

export function parsePost(text) {
  const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const data = {};
  let body = src;
  if (m) {
    body = m[2];
    m[1].split('\n').forEach((line) => {
      const k = line.match(/^([A-Za-z_][\w-]*):\s?(.*)$/);
      if (k) data[k[1]] = parseValue(k[2]);
    });
  }
  if (typeof data.tags === 'string') data.tags = data.tags.split(',').map((x) => x.trim()).filter(Boolean);
  if (!Array.isArray(data.tags)) data.tags = [];
  return { data, body: body.trim() };
}

export function serializePost(p) {
  const lines = ['---'];
  lines.push('title: ' + JSON.stringify(p.title));
  lines.push('date: ' + p.date);
  lines.push('category: ' + JSON.stringify(p.category));
  lines.push('summary: ' + JSON.stringify(p.summary));
  lines.push('tags: ' + JSON.stringify(p.tags || []));
  if (p.image) lines.push('image: ' + JSON.stringify(p.image));
  if (p.link) lines.push('link: ' + JSON.stringify(p.link));
  if (p.source) lines.push('source: ' + JSON.stringify(p.source));
  if (p.draft) lines.push('draft: true');
  lines.push('---', '', (p.body || '').trim(), '');
  return lines.join('\n');
}
