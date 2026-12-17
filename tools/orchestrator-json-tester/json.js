// Parse JSON and, on failure, say where (line and column).
export function parse(text) {
  const t = String(text);
  if (!t.trim()) return { empty: true };
  try { return { value: JSON.parse(t) }; }
  catch (e) {
    const msg = String(e.message);
    let line, col;
    let m = msg.match(/line (\d+) column (\d+)/i);
    if (m) { line = +m[1]; col = +m[2]; }
    else if ((m = msg.match(/position (\d+)/i))) {
      const before = t.slice(0, +m[1]).split('\n');
      line = before.length; col = before[before.length - 1].length + 1;
    }
    const clean = msg.replace(/\s*\(line \d+ column \d+\)/i, '').replace(/ in JSON at position \d+/i, '');
    return { error: clean + (line ? ` (line ${line}, column ${col})` : ''), line, col };
  }
}

export function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => { o[k] = sortKeys(v[k]); return o; }, {});
  return v;
}

export function stats(v, text) {
  let keys = 0, depth = 0, arrays = 0;
  (function walk(x, d) {
    depth = Math.max(depth, d);
    if (Array.isArray(x)) { arrays++; x.forEach((i) => walk(i, d + 1)); }
    else if (x && typeof x === 'object') { Object.keys(x).forEach((k) => { keys++; walk(x[k], d + 1); }); }
  })(v, 0);
  return { keys, depth, arrays, bytes: new TextEncoder().encode(text).length };
}

const short = (v) => { const s = JSON.stringify(v); return s.length > 90 ? s.slice(0, 87) + '…' : s; };
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

// Differences between two parsed values, ignoring key order. Arrays are compared by position.
export function diff(a, b, path = '$', out = []) {
  if (out.length >= 500) return out;
  if (kind(a) !== kind(b)) { out.push({ type: 'changed', path, from: short(a), to: short(b), note: `type ${kind(a)} → ${kind(b)}` }); return out; }
  if (Array.isArray(a)) {
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const p = `${path}[${i}]`;
      if (i >= a.length) out.push({ type: 'added', path: p, to: short(b[i]) });
      else if (i >= b.length) out.push({ type: 'removed', path: p, from: short(a[i]) });
      else diff(a[i], b[i], p, out);
    }
  } else if (a && typeof a === 'object') {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) {
      const p = /^[A-Za-z_]\w*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
      if (!(k in a)) out.push({ type: 'added', path: p, to: short(b[k]) });
      else if (!(k in b)) out.push({ type: 'removed', path: p, from: short(a[k]) });
      else diff(a[k], b[k], p, out);
    }
  } else if (a !== b) out.push({ type: 'changed', path, from: short(a), to: short(b) });
  return out;
}

export const SAMPLE_REQUEST = `{
  "Address Number": "1001",
  "Order Type": "SO",
  "Lines": [
    { "Item": "220", "Quantity": 5 },
    { "Item": "310", "Quantity": 2 }
  ]
}`;
export const SAMPLE_A = SAMPLE_REQUEST;
export const SAMPLE_B = `{
  "Address Number": "1001",
  "Order Type": "S1",
  "Lines": [
    { "Item": "220", "Quantity": 6 }
  ],
  "Status": "OK"
}`;
