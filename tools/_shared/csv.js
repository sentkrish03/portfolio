// Quote-aware delimited-text reader and writer (RFC 4180 style). Runs in the browser; nothing is uploaded.
// parseDelimited returns { recs: [{ line, fields }], openQuote } where line is the 1-based line the record starts on.
export function parseDelimited(text, d, cap = 250000) {
  const recs = []; let f = [], cur = '', q = false, line = 1, start = 1, any = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else { cur += ch; if (ch === '\n') line++; }
      continue;
    }
    if (ch === '"' && cur === '') { q = true; any = true; continue; }
    if (ch === d) { f.push(cur); cur = ''; any = true; continue; }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      f.push(cur); recs.push({ line: start, fields: f }); f = []; cur = ''; any = false; line++; start = line;
      if (recs.length >= cap) return { recs, openQuote: false, capped: true };
      continue;
    }
    cur += ch; any = true;
  }
  if (any || cur !== '' || f.length) { f.push(cur); recs.push({ line: start, fields: f }); }
  return { recs, openQuote: q, capped: false };
}

export const isBlank = (r) => r.fields.length === 1 && r.fields[0].trim() === '';

export function toCsv(rows, columns, d) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(d) || /["\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [columns.map(esc).join(d)].concat(rows.map((r) => columns.map((c) => esc(r[c])).join(d))).join('\n');
}
