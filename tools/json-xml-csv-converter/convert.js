import { parseDelimited, isBlank, toCsv } from '../_shared/csv.js';

export const detect = (t) => { const s = t.trim(); return s[0] === '{' || s[0] === '[' ? 'json' : s[0] === '<' ? 'xml' : 'csv'; };

const infer = (v) => {
  if (typeof v !== 'string') return v;
  if (v === 'true') return true; if (v === 'false') return false;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)) return Number(v);
  return v;
};

// ---- CSV -> value ----
export function csvToValue(text, o) {
  const { recs } = parseDelimited(text.replace(/^\uFEFF/, ''), o.delim);
  const all = recs.filter((r) => !isBlank(r));
  if (!all.length) throw new Error('There is no data to convert.');
  const seen = {};
  const keys = o.header ? all[0].fields.map((k, i) => { let n = k.trim() || 'column' + (i + 1); if (seen[n]) n += '_' + (++seen[n]); else seen[n] = 1; return n; })
    : Array.from({ length: Math.max(...all.map((r) => r.fields.length)) }, (_, i) => 'column' + (i + 1));
  return (o.header ? all.slice(1) : all).map((r) => keys.reduce((a, k, i) => { const v = r.fields[i] === undefined ? '' : r.fields[i]; a[k] = o.numbers ? infer(v) : v; return a; }, {}));
}

// ---- value -> CSV ----
function flatten(v, prefix, out) {
  if (Array.isArray(v)) { if (!v.length) out[prefix] = ''; v.forEach((x, i) => flatten(x, `${prefix}[${i}]`, out)); }
  else if (v && typeof v === 'object') { const k = Object.keys(v); if (!k.length) out[prefix] = ''; k.forEach((x) => flatten(v[x], prefix ? `${prefix}.${x}` : x, out)); }
  else out[prefix || 'value'] = v;
  return out;
}
function findRecords(v, path = '$') {
  if (Array.isArray(v)) return { rows: v, path };
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) { const r = Array.isArray(v[k]) ? { rows: v[k], path: path + '.' + k } : null; if (r) return r; }
    for (const k of Object.keys(v)) { const r = findRecords(v[k], path + '.' + k); if (r) return r; }
  }
  return null;
}
export function valueToCsv(v, o) {
  const found = findRecords(v);
  const rows = (found ? found.rows : [v]).map((r) => (r && typeof r === 'object' ? flatten(r, '', {}) : { value: r }));
  const cols = []; rows.forEach((r) => Object.keys(r).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
  return { text: toCsv(rows, cols, o.delim), note: found && found.path !== '$' ? `Used the list found at ${found.path}.` : '' };
}

// ---- value -> XML ----
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escA = (s) => esc(s).replace(/"/g, '&quot;');
export function valueToXml(v, o) {
  const renamed = new Set();
  const safe = (n) => { let s = String(n).replace(/[^A-Za-z0-9_.-]/g, '_'); if (!/^[A-Za-z_]/.test(s)) s = '_' + s; if (s !== n) renamed.add(n); return s; };
  const pad = (l) => ' '.repeat(o.indent * l);
  const nl = o.indent ? '\n' : '';
  function el(name, val, l) {
    const n = safe(name);
    if (Array.isArray(val)) return val.map((x) => el(name, x, l)).join(nl);
    if (val === null || val === undefined) return `${pad(l)}<${n}/>`;
    if (typeof val !== 'object') return `${pad(l)}<${n}>${esc(val)}</${n}>`;
    const attrs = Object.keys(val).filter((k) => k[0] === '@').map((k) => ` ${safe(k.slice(1))}="${escA(val[k])}"`).join('');
    const kids = Object.keys(val).filter((k) => k[0] !== '@' && k !== '#text');
    const text = val['#text'];
    if (!kids.length) return text === undefined ? `${pad(l)}<${n}${attrs}/>` : `${pad(l)}<${n}${attrs}>${esc(text)}</${n}>`;
    const inner = kids.map((k) => el(k, val[k], l + 1)).join(nl);
    return `${pad(l)}<${n}${attrs}>${nl}${text !== undefined ? pad(l + 1) + esc(text) + nl : ''}${inner}${nl}${pad(l)}</${n}>`;
  }
  let body;
  if (Array.isArray(v)) body = el(o.root, { [o.row]: v }, 0);
  else if (v && typeof v === 'object') {
    const k = Object.keys(v);
    body = k.length === 1 && k[0][0] !== '@' && k[0] !== '#text' ? el(k[0], v[k[0]], 0) : el(o.root, v, 0);
  } else body = el(o.root, v, 0);
  return { text: '<?xml version="1.0" encoding="UTF-8"?>' + nl + body, note: renamed.size ? `Renamed ${renamed.size} name${renamed.size === 1 ? '' : 's'} that XML does not allow (spaces and symbols become “_”).` : '' };
}

// ---- XML -> value ----
export function xmlToValue(text, o) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error('That is not valid XML: ' + err.textContent.split('\n')[0].replace(/^.*?:\s*/, '').replace(/Below is a rendering.*$/, '').slice(0, 160));
  const conv = (node) => {
    const obj = {};
    for (const a of node.attributes) obj['@' + a.name] = a.value;
    const kids = [...node.childNodes].filter((c) => c.nodeType === 1);
    const t = [...node.childNodes].filter((c) => c.nodeType === 3 || c.nodeType === 4).map((c) => c.nodeValue).join('').trim();
    for (const k of kids) {
      const val = conv(k);
      if (k.nodeName in obj) { if (!Array.isArray(obj[k.nodeName])) obj[k.nodeName] = [obj[k.nodeName]]; obj[k.nodeName].push(val); }
      else obj[k.nodeName] = val;
    }
    const keys = Object.keys(obj);
    if (!keys.length) return t === '' ? null : (o.numbers ? infer(t) : t);
    if (t !== '') obj['#text'] = o.numbers ? infer(t) : t;
    return obj;
  };
  return { [doc.documentElement.nodeName]: conv(doc.documentElement) };
}

// ---- main ----
export function convert(text, from, to, o) {
  if (!text.trim()) return { text: '', note: '' };
  let value;
  if (from === 'json') { try { value = JSON.parse(text); } catch (e) { throw new Error('That is not valid JSON: ' + e.message); } }
  else if (from === 'xml') value = xmlToValue(text, o);
  else value = csvToValue(text, o);
  if (to === 'json') return { text: JSON.stringify(value, null, o.indent || 0), note: '' };
  if (to === 'xml') return valueToXml(value, o);
  return valueToCsv(value, o);
}
