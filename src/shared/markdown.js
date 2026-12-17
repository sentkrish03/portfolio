// Small, safe markdown renderer: raw HTML in the source is escaped, never run.
// Supports # / ## / ### headings, paragraphs, - and 1. lists, > quotes, ``` code blocks,
// --- rules, ![alt](image) pictures, **bold**, *italic*, `code`, [text](link).
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    if (!/^(https?:\/\/|mailto:|#|\/)/i.test(u)) return m;
    const ext = /^https?:/i.test(u);
    return '<a href="' + u + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + t + (ext ? '<span class="sr-only"> (opens in a new tab)</span>' : '') + '</a>';
  });
  return s;
}

export function renderMarkdown(src) {
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let para = [], list = null, quote = [];
  const flushPara = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const flushList = () => { if (list) { out.push('<' + list.t + '>' + list.items.map((x) => '<li>' + inline(x) + '</li>').join('') + '</' + list.t + '>'); list = null; } };
  const flushQuote = () => { if (quote.length) { out.push('<blockquote><p>' + inline(quote.join(' ')) + '</p></blockquote>'); quote = []; } };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if (/^```/.test(l)) {
      flushAll();
      const code = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
      out.push('<pre tabindex="0" role="region" aria-label="Code example"><code>' + esc(code.join('\n')) + '</code></pre>');
      continue;
    }
    if (!l.trim()) { flushAll(); continue; }
    if ((m = l.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/)) && /^(https:\/\/|\/)/i.test(m[2])) {
      flushAll();
      const alt = esc(m[1]);
      out.push('<figure><img src="' + esc(m[2]) + '" alt="' + alt + '" loading="lazy" decoding="async">' + (alt ? '<figcaption>' + alt + '</figcaption>' : '') + '</figure>');
      continue;
    }
    if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { flushAll(); const lv = m[1].length + 1; out.push('<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'); continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { flushAll(); out.push('<hr>'); continue; }
    if ((m = l.match(/^\s*[-*]\s+(.*)$/))) { flushPara(); flushQuote(); if (!list || list.t !== 'ul') { flushList(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); flushQuote(); if (!list || list.t !== 'ol') { flushList(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }
    flushList(); flushQuote(); para.push(l.trim());
  }
  flushAll();
  return out.join('\n');
}
