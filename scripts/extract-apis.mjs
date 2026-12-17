// Converts a decompiled JD Edwards API help (.chm) folder into one JSON file for the API Reference tool.
// Usage: node scripts/extract-apis.mjs <decompiled-folder> <output.json>
// Word metadata (author, phone extensions, etc.) lives in <head> and is dropped.
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('Usage: node scripts/extract-apis.mjs <folder> <output.json>'); process.exit(1); }
const dec = new TextDecoder('windows-1252');
const read = (f) => dec.decode(fs.readFileSync(path.join(src, f)));

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", copy: '©', reg: '®', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', hellip: '…' };
const cp = (n) => { if (n >= 128 && n <= 159) return dec.decode(Uint8Array.of(n)); return String.fromCodePoint(n); };
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => cp(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => cp(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const strip = (h) => decode(h.replace(/<!--[\s\S]*?-->/g, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br[^>]*>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]*>/g, ''));
// drop 'Last Modified: <release> | <date>' wherever it appears
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)\\s+\\d{1,2},?\\s+\\d{4}';
const LM = new RegExp([
  'Last\\s+Modified:?\\s*(?:(?:OneWorld\\s+Xe|ERP\\s?9(?:\\.\\d)?|B7[\\d.]+|XE|N\\/A)\\s*)?[|(]?\\s*(?:' + MONTH + ')?\\)?',
  '(?:Last\\s+(?:Review|Updated):?\\s*)?(?:B7[\\d.]+|OneWorld\\s+(?:Xe|ERP\\s?9(?:\\.\\d)?)|ERP\\s?9(?:\\.\\d)?)?\\s*\\|?\\s*' + MONTH,
].join('|'), 'gi');
const tidyLine = (l) => l.replace(/[ \t\u00a0]+/g, ' ').trim();
const tidy = (s) => s.replace(LM, '').split('\n').map(tidyLine).filter(Boolean).join('\n');

// ---- table of contents: keep the help file's own tree, in its own order ----
const hhc = read('Current APIs.hhc');
const root = { n: 'Contents', c: [] };
const parents = [root.c]; let lastNode = null;
for (const m of hhc.matchAll(/<ul>|<\/ul>|<object type="text\/sitemap">([\s\S]*?)<\/object>/gi)) {
  const tag = m[0].toLowerCase();
  if (tag === '<ul>') { if (lastNode) { lastNode.c = lastNode.c || []; parents.push(lastNode.c); } else parents.push(parents[parents.length - 1]); }
  else if (tag === '</ul>') { if (parents.length > 1) parents.pop(); }
  else {
    const name = (m[1].match(/name="Name" value="([^"]*)"/i) || [])[1];
    const local = (m[1].match(/name="Local" value="([^"]*)"/i) || [])[1];
    if (!name) continue;
    const node = { n: decode(name) };
    if (local) node.f = decodeURIComponent(local.split('#')[0]).replace(/\.html?$/i, '');
    parents[parents.length - 1].push(node); lastNode = node;
  }
}
const paths = new Map(); // file id -> folder names above it
(function walk(list, trail) { for (const n of list) { if (n.f && !paths.has(n.f)) paths.set(n.f, trail); if (n.c) walk(n.c, n.f ? trail : [...trail, n.n]); } })(root.c, []);
const HEAD = /^(Syntax|Parameters?|Return Values?|Returns?|Example|Examples|Available Events|Related Tables|Related Topics|Related Functions|Related Business Functions|Special Handling Instructions and Prerequisites|Special Handling Instructions|Prerequisites|Data Structures?|Remarks|Usage|Notes|Comments|Processing|Functionality|Purpose|Valid Values)$/i;

function parsePage(file) {
  let h = read(file);
  const title = strip((h.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  h = h.replace(/<head[\s\S]*?<\/head>/i, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/gi, '');
  const parts = h.split(/(<table[\s\S]*?<\/table>)/i);
  const blocks = [];
  for (const part of parts) {
    if (/^<table/i.test(part)) {
      const rows = part.split(/<tr[\s>]/i).slice(1).map((r) => r.split(/<t[dh][\s>]/i).slice(1).map((c) => tidy(strip(c.replace(/^[^>]*>/, '')))));
      const clean = rows.filter((r) => r.some(Boolean));
      if (clean.length) blocks.push({ rows: clean });
    } else {
      for (const para of strip(part.replace(/<br[^>]*>/gi, '<i>\n</i>').replace(/<\/(p|div|li|h\d)>/gi, '\u0001')).split('\u0001')) { const t = tidy(para); if (t) blocks.push({ p: t }); }
    }
  }
  return { title, blocks };
}

// Word hard-wrapped long signatures. Join them back into one line per declaration.
const oneLine = (t) => t
  .replace(/\s*\n\s*/g, ' ').replace(/[ \t]+/g, ' ')
  .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+,/g, ',').replace(/,(?=\S)/g, ', ')
  .replace(/([;{}])\s+(?=\S)/g, '$1\n')
  .trim();
const entries = [];
for (const file of fs.readdirSync(src).filter((f) => /\.html?$/i.test(f) && !/^Overview Homepage\./i.test(f)).sort()) {
  const { title, blocks } = parsePage(file);
  if (!blocks.length) continue;
  const name = decodeURIComponent(file).replace(/\.html?$/i, '');
  const overview = /^Overview/i.test(file);
  let i = 0;
  // first line is usually the function name; skip if it repeats the title/name
  while (blocks[i] && blocks[i].p !== undefined && (blocks[i].p.toLowerCase() === name.toLowerCase() || title.toLowerCase().startsWith(blocks[i].p.toLowerCase()))) i++;
  const intro = []; const sections = []; let cur = null;
  for (; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.p !== undefined && HEAD.test(b.p)) { cur = { h: b.p.replace(/s?$/, (m) => m), blocks: [] }; sections.push(cur); continue; }
    (cur ? cur.blocks : intro).push(b);
  }
  const text = (arr) => arr.map((b) => (b.p !== undefined ? b.p : b.rows.map((r) => r.join(' ')).join(' '))).join(' ');
  const summary = intro.filter((b) => b.p !== undefined).map((b) => b.p).join(' ').replace(/\s+/g, ' ').slice(0, 320);
  const syn = sections.find((s) => /^syntax$/i.test(s.h));
  if (syn) { const t = oneLine(text(syn.blocks)); syn.blocks = t ? [{ p: t }] : []; }
  const known = paths.has(name); const cat = known ? paths.get(name) : ['Not in the contents'];
  entries.push({
    id: name, name: overview ? title.replace(/ - .*$/, '') || name : name, kind: overview ? 'overview' : 'api', cat,
    summary, syntax: syn ? text(syn.blocks).slice(0, 300) : '',
    intro, sections,
  });
}
fs.mkdirSync(path.dirname(out), { recursive: true });
// prune tree: drop leaves whose page was not extracted, drop empty folders; add stray pages at the end
const have = new Set(entries.map((e) => e.id)); const inTree = new Set();
const prune = (list) => list.map((n) => { const c = n.c ? prune(n.c) : null; if (n.f && have.has(n.f)) inTree.add(n.f); return { ...n, c }; }).filter((n) => (n.f && have.has(n.f)) || (n.c && n.c.length)).map((n) => (n.c && n.c.length ? n : { n: n.n, f: n.f }));
const toc = prune(root.c);
const stray = entries.filter((e) => !inTree.has(e.id));
if (stray.length) toc.push({ n: 'Not in the contents', c: stray.map((e) => ({ n: e.name, f: e.id })) });
fs.writeFileSync(out, JSON.stringify({ built: new Date().toISOString().slice(0, 10), count: entries.length, toc, entries }));
const kb = Math.round(fs.statSync(out).size / 1024);
console.log(`${entries.length} entries, ${kb} KB, ${new Set(entries.map((e) => e.cat[0])).size} top categories`);
