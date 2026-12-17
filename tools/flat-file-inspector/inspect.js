import { parseDelimited, isBlank } from '../_shared/csv.js';

export const DELIMS = [['auto', 'Detect automatically'], [',', 'Comma'], ['\t', 'Tab'], ['|', 'Pipe'], [';', 'Semicolon'], ['fixed', 'Fixed width']];
const NAMES = { ',': 'comma', '\t': 'tab', '|': 'pipe', ';': 'semicolon' };
const mode = (arr) => { const m = new Map(); arr.forEach((x) => m.set(x, (m.get(x) || 0) + 1)); let b = null, c = 0; m.forEach((v, k) => { if (v > c) { b = k; c = v; } }); return [b, c]; };

function detectDelim(text) {
  const sample = text.slice(0, 30000);
  let best = null;
  for (const d of [',', '\t', '|', ';']) {
    const recs = parseDelimited(sample, d, 200).recs.filter((r) => !isBlank(r));
    if (recs.length < 2) continue;
    const [n, c] = mode(recs.map((r) => r.fields.length));
    if (n > 1) { const share = c / recs.length; if (!best || share > best.share + 0.001 || (Math.abs(share - best.share) < 0.001 && n > best.n)) best = { d, n, share }; }
  }
  return best && best.share >= 0.5 ? best.d : null;
}

function fixedWidths(lines) {
  const sample = lines.slice(0, 500);
  const len = Math.max(...sample.map((l) => l.length));
  const gap = [];
  for (let p = 0; p < len; p++) gap.push(sample.every((l) => p >= l.length || l[p] === ' '));
  const starts = [];
  for (let p = 0; p < len; p++) if (!gap[p] && (p === 0 || gap[p - 1])) starts.push(p);
  return { starts, len };
}

const guessType = (vals) => {
  const v = vals.filter((x) => x !== '');
  if (!v.length) return 'empty';
  if (v.every((x) => /^-?\d+(\.\d+)?$/.test(x))) return v.some((x) => /^0\d/.test(x)) ? 'number with leading zeros (keep as text)' : 'number';
  if (v.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x) || /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x))) return 'date';
  return 'text';
};

// opts: { delim: 'auto' | ',' | '\t' | '|' | ';' | 'fixed', header: bool, widths: '10,8,12' }
export function analyze(text, opts) {
  if (!text) return null;
  const R = { issues: [], info: [] };
  const bom = text.charCodeAt(0) === 0xfeff; if (bom) text = text.slice(1);
  const crlf = (text.match(/\r\n/g) || []).length, lf = (text.match(/(?<!\r)\n/g) || []).length, cr = (text.match(/\r(?!\n)/g) || []).length;
  R.eol = [crlf && 'Windows (CRLF)', lf && 'Unix (LF)', cr && 'old Mac (CR)'].filter(Boolean).join(' and ') || 'no line breaks';
  if ([crlf, lf, cr].filter(Boolean).length > 1) R.issues.push({ level: 'warn', text: 'Mixed line endings (' + R.eol + '). Some systems read this badly.' });
  const bad = (text.match(/\uFFFD/g) || []).length;
  if (bom) R.info.push('Starts with a byte order mark (BOM). Some loaders show it as odd characters in the first column name.');
  if (bad) R.issues.push({ level: 'warn', text: `${bad} character${bad === 1 ? '' : 's'} could not be decoded. Try the other encoding.` });
  const nul = (text.match(/\u0000/g) || []).length; if (nul) R.issues.push({ level: 'warn', text: 'Contains null characters. This may be a binary or UTF-16 file.' });

  const lines = text.split(/\r\n|\n|\r/); if (lines[lines.length - 1] === '') lines.pop();
  R.lines = lines.length; R.blank = lines.filter((l) => l.trim() === '').length;
  if (R.blank) R.issues.push({ level: 'warn', text: `${R.blank} blank line${R.blank === 1 ? '' : 's'}. Many loaders treat these as empty records.` });

  let kind = opts.delim === 'auto' ? null : opts.delim === 'fixed' ? 'fixed' : 'delimited';
  let delim = opts.delim !== 'auto' && opts.delim !== 'fixed' ? opts.delim : null;
  if (opts.delim === 'auto') {
    delim = detectDelim(text);
    if (delim) kind = 'delimited';
    else {
      const ls = lines.filter((l) => l.trim() !== '').slice(0, 2000);
      const [ml, mc] = mode(ls.map((l) => l.length));
      kind = ls.length >= 2 && ml >= 8 && mc / ls.length >= 0.6 ? 'fixed' : 'delimited';
      if (kind === 'delimited') delim = ',';
    }
  }
  R.kind = kind; R.delim = delim;

  let rows = [], names = [];
  if (kind === 'delimited') {
    const { recs, openQuote, capped } = parseDelimited(text, delim);
    if (openQuote) R.issues.push({ level: 'warn', text: 'A quoted field is never closed. Everything after it is read as one field.' });
    if (capped) R.info.push('Only the first 250,000 records are analysed.');
    const all = recs.filter((r) => !isBlank(r));
    const [n, c] = mode(all.map((r) => r.fields.length));
    R.cols = n || 0; R.modal = c;
    const off = all.filter((r) => r.fields.length !== n);
    if (off.length) R.issues.push({ level: 'warn', text: `${off.length} row${off.length === 1 ? ' has' : 's have'} a different number of fields than the expected ${n}.`, rows: off.slice(0, 15).map((r) => `Line ${r.line}: ${r.fields.length} fields`) });
    const body = opts.header ? all.slice(1) : all;
    names = opts.header && all[0] ? all[0].fields.map((x, i) => x.trim() || 'column ' + (i + 1)) : Array.from({ length: n || 0 }, (_, i) => 'column ' + (i + 1));
    rows = body.map((r) => r.fields);
    const trailing = all.filter((r) => r.fields.some((f) => f !== f.trim())).length;
    if (trailing) R.info.push(`${trailing} row${trailing === 1 ? ' has' : 's have'} fields with spaces at the start or end. Strict loaders may treat them as part of the value.`);
    if (opts.header && all[0] && new Set(names).size !== names.length) R.issues.push({ level: 'warn', text: 'Some column names in the header are repeated.' });
  } else {
    const ls = lines.filter((l) => l.trim() !== '');
    const [ml, mc] = mode(ls.map((l) => l.length));
    const off = ls.map((l, i) => [l, i]).filter(([l]) => l.length !== ml);
    R.lineLen = ml;
    if (off.length) R.issues.push({ level: 'warn', text: `${off.length} line${off.length === 1 ? ' is' : 's are'} not the usual ${ml} characters long.`, rows: off.slice(0, 15).map(([l, i]) => `Line ${lines.indexOf(l) + 1 || i + 1}: ${l.length} characters`) });
    const sug = fixedWidths(ls);
    let starts;
    if (opts.widths && /^[\d\s,]+$/.test(opts.widths)) {
      const ws = opts.widths.split(/[\s,]+/).filter(Boolean).map(Number); starts = []; let p = 0; ws.forEach((w) => { starts.push(p); p += w; });
      R.customWidths = true;
    } else starts = sug.starts;
    const total = Math.max(ml || 0, sug.len);
    const ends = starts.map((s, i) => (i + 1 < starts.length ? starts[i + 1] : total));
    R.suggested = sug.starts.map((s, i) => (i + 1 < sug.starts.length ? sug.starts[i + 1] : sug.len) - s);
    R.cols = starts.length;
    const cut = (l) => starts.map((s, i) => l.slice(s, ends[i]).trim());
    const parsed = ls.map(cut);
    names = opts.header && parsed[0] ? parsed[0].map((x, i) => x || 'column ' + (i + 1)) : starts.map((_, i) => 'column ' + (i + 1));
    rows = opts.header ? parsed.slice(1) : parsed;
    R.widths = ends.map((e, i) => e - starts[i]);
    if (!R.cols) R.issues.push({ level: 'warn', text: 'Could not find column boundaries. Enter the column widths yourself.' });
  }
  R.rows = rows.length;
  R.columns = names.slice(0, 80).map((name, i) => {
    const vals = rows.map((r) => (r[i] === undefined ? '' : r[i]));
    return { name, max: vals.reduce((m, v) => Math.max(m, v.length), 0), empty: vals.filter((v) => v === '').length, type: guessType(vals), sample: vals.find((v) => v !== '') || '' };
  });
  R.preview = rows.slice(0, 10).map((r) => names.slice(0, 20).map((_, i) => r[i] === undefined ? '' : r[i]));
  R.previewNames = names.slice(0, 20);
  R.delimName = delim ? (NAMES[delim] || delim) : '';
  return R;
}
