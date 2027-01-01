// Runs the MuPDF tools against a generated PDF. `npm test`
import assert from 'node:assert/strict';
import * as p from '../src/ops/pages.js';
import * as c from '../src/ops/convert.js';
import { mupdf, save, open, Stamper } from '../src/pdf-core.js';

const make = (words) => {
  const doc = new mupdf.PDFDocument();
  words.forEach((_, i) => doc.insertPage(-1, doc.addPage([0, 0, 595, 842], i === 2 ? 90 : 0, {}, '')));
  const s = new Stamper(doc);
  words.forEach((w, i) => {
    const page = s.page(i);
    page.text(`Heading ${w}`, 50, 80, { size: 24 });
    page.text(`The secret word is ${w} and this sentence has enough words to summarise well.`, 50, 130);
    page.text('Item', 50, 180); page.text('Price', 300, 180);
    page.text('Apple', 50, 200); page.text('12.50', 300, 200);
    page.commit();
  });
  return { name: 'test.pdf', data: save(doc) };
};
const file = make(['alpha', 'bravo', 'charlie']);
const text = (data, pw) => { const d = open({ name: 't', data }, pw); return Array.from({ length: d.countPages() }, (_, i) => d.loadPage(i).toStructuredText('').asText()).join('\f'); };
const count = (data) => open({ name: 't', data }).countPages();
const size = (data, i = 0) => { const b = open({ name: 't', data }).loadPage(i).getBounds(); return [Math.round(b[2] - b[0]), Math.round(b[3] - b[1])]; };
const str = (d) => new TextDecoder().decode(d);

const tests = {
  stampsUpright() {
    for (const i of [0, 2]) {
      const hit = open(file).loadPage(i).search('Heading')[0][0];
      assert.ok(Math.abs(hit[0] - 50) < 2 && hit[5] > 70 && hit[1] < 80, `page ${i}: ${hit}`);
    }
  },
  merge: () => assert.equal(count(p.merge([file, file])[0].data), 6),
  split() {
    assert.equal(p.split([file], {}).length, 3);
    assert.deepEqual(p.split([file], { mode: 'ranges', ranges: '1-2,3' }).map((r) => count(r.data)), [2, 1]);
  },
  removeAndExtract() {
    assert.ok(!text(p.removePages([file], { pages: '2' })[0].data).includes('bravo'));
    assert.equal(count(p.extractPages([file], { pages: '2-' })[0].data), 2);
    assert.throws(() => p.extractPages([file], { pages: '9' }));
  },
  organize() {
    const r = p.organize([file], { order: [{ page: 1, rotate: 90 }, { page: -1 }, { page: 0 }] })[0].data;
    assert.equal(count(r), 3);
    assert.deepEqual(size(r), [842, 595]);
    assert.ok(text(r).split('\f')[2].includes('alpha'));
  },
  rotate: () => assert.deepEqual(size(p.rotate([file], { angle: 90 })[0].data), [842, 595]),
  repair() {
    const broken = { name: 'b.pdf', data: file.data.slice(0, Math.floor(file.data.length * 0.97)) };
    assert.equal(count(p.repair([broken])[0].data), 3);
  },
  protectUnlock() {
    const locked = p.protect([file], { password: 'test-pw', allowCopy: false })[0];
    assert.throws(() => open(locked), /password/);
    assert.throws(() => p.unlock([locked], { password: 'nope' }), /Wrong/);
    assert.equal(count(p.unlock([locked], { password: 'test-pw' })[0].data), 3);
  },
  numbersAndWatermark() {
    assert.ok(text(p.pageNumbers([file], { format: 'Page {n} of {total}' })[0].data).includes('Page 3 of 3'));
    assert.ok(text(p.watermark([file], {})[0].data).includes('CONFIDENTIAL'));
  },
  edit() {
    const items = [{ page: 0, type: 'text', x: 100, y: 400, text: 'Added note', size: 14, color: '#000000' }, { page: 0, type: 'highlight', x: 1, y: 1, w: 9, h: 9 }];
    assert.ok(text(p.edit([file], { items })[0].data).includes('Added note'));
  },
  redactRemovesText() {
    const r = p.redact([file], { search: 'secret' })[0].data;
    assert.ok(!text(r).includes('secret'));
    assert.ok(text(r).includes('alpha'));
    const boxed = p.redact([file], { items: [{ page: 2, x: 40, y: 50, w: 300, h: 45 }] })[0].data;
    assert.ok(!text(boxed).split('\f')[2].includes('Heading'));
  },
  crop: () => assert.deepEqual(size(p.crop([file], { items: [{ page: 0, x: 40, y: 40, w: 300, h: 200 }] })[0].data), [300, 200]),
  images() {
    const jpgs = c.pdfToImages([file], { dpi: 72 });
    assert.equal(jpgs.length, 3);
    assert.equal(count(c.imagesToPdf(jpgs, { pageSize: 'a4' })[0].data), 3);
  },
  async office() {
    for (const [fn, ext] of [['pdfToWord', 'docx'], ['pdfToExcel', 'xlsx'], ['pdfToPpt', 'pptx']]) {
      const [r] = await c[fn]([file], {});
      assert.ok(r.name.endsWith(ext) && str(r.data.slice(0, 2)) === 'PK', fn);
    }
  },
  excelColumns() {
    const rows = c.tableRows(c.layout(open(file), [0])[0]);
    assert.ok(rows.some((r) => r.includes('Apple') && r.includes('12.50') && r.indexOf('Apple') < r.indexOf('12.50')), JSON.stringify(rows));
  },
  markdownAndSummary() {
    assert.match(str(c.pdfToMarkdown([file])[0].data), /^# Heading alpha/);
    assert.match(str(c.summarize([file], { sentences: 2 })[0].data), /^- /);
  },
  compare() {
    const [pdf, txt] = c.compare([file, make(['alpha', 'delta', 'charlie'])]);
    assert.equal(count(pdf.data), 3);
    assert.match(str(txt.data), /\+ Heading delta/);
  },
  ocrLayer() {
    const words = [[{ text: 'invisibleword', x0: 100, y0: 1000, x1: 600, y1: 1050, baseline: 1040 }]];
    assert.ok(text(c.addTextLayer([file], { words })[0].data).includes('invisibleword'));
  },
  forms: () => assert.deepEqual(p.formFields([file]), []),
  preview: () => assert.equal(p.preview([file], {}).length, 3),
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { await fn(); console.log('ok  ', name); }
  catch (e) { failed++; console.log('FAIL', name, e.message.slice(0, 300)); }
}
process.exit(failed ? 1 : 0);
