// Turns what was typed in the link box into a full address.
// "www.example.com/a" -> "https://www.example.com/a". Returns '' for an empty box and the original
// text when it cannot be a web address (the caller then shows an error).
export function normalizeLink(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return t;            // other schemes (javascript:, mailto:) stay invalid
  if (/^[^\s/]+\.(html?|md|txt)$/i.test(t)) return t;       // a file name, not a web address
  if (/^[^\s/]+\.[^\s/]{2,}(\/\S*)?$/.test(t)) return 'https://' + t.replace(/^\/\//, '');
  return t;
}
