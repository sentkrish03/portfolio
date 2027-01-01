// Conversions, text extraction, comparison, summarising and OCR support.
import { Document, Packer, Paragraph, TextRun, ImageRun } from 'docx';
import ExcelJS from 'exceljs';
import PptxGenJS from 'pptxgenjs';
import { mupdf, open, save, out, baseName, parsePages, viewSize, renderPixmap, renderPng, Stamper } from '../pdf-core.js';

const enc = new TextEncoder();

export function pdfToImages([file], { format = 'jpg', dpi = 150, quality = 90, pages = '' }) {
  const doc = open(file);
  return parsePages(pages, doc.countPages()).map((i) => {
    const pix = renderPixmap(doc.loadPage(i), Number(dpi));
    const data = format === 'png' ? pix.asPNG() : pix.asJPEG(Number(quality), false);
    return out(`${baseName(file.name)}-page${i + 1}.${format}`, new Uint8Array(data));
  });
}

export function imagesToPdf(files, { pageSize = 'fit', margin = 0 }) {
  const doc = new mupdf.PDFDocument();
  const sizes = { a4: [595, 842], letter: [612, 792] };
  const m = Number(margin);
  for (const file of files) {
    const image = new mupdf.Image(file.data);
    const iw = image.getWidth();
    const ih = image.getHeight();
    const ref = doc.addImage(image);
    let [pw, ph] = sizes[pageSize] || [iw * 0.75 + m * 2, ih * 0.75 + m * 2];
    if (sizes[pageSize] && iw > ih) [pw, ph] = [ph, pw];
    const scale = Math.min((pw - m * 2) / iw, (ph - m * 2) / ih);
    const w = iw * scale;
    const h = ih * scale;
    const content = `q ${w} 0 0 ${h} ${(pw - w) / 2} ${(ph - h) / 2} cm /I Do Q`;
    doc.insertPage(-1, doc.addPage([0, 0, pw, ph], 0, { XObject: { I: ref } }, content));
  }
  const name = files.length === 1 ? `${baseName(files[0].name)}.pdf` : 'images.pdf';
  return [out(name, save(doc))];
}

/* ---------- layout extraction ---------- */

// One entry per page: text blocks of lines, plus images with their position.
export function layout(doc, pages) {
  return pages.map((i) => {
    const page = doc.loadPage(i);
    const { x, y, w, h } = viewSize(page);
    const blocks = [];
    const images = [];
    let block;
    let line;
    page.toStructuredText('preserve-images').walk({
      onImageBlock(bbox, _transform, image) {
        try {
          const png = new Uint8Array(image.toPixmap().asPNG());
          images.push({ x: bbox[0] - x, y: bbox[1] - y, w: bbox[2] - bbox[0], h: bbox[3] - bbox[1], png });
        } catch {
          // An unsupported image encoding is skipped; the text still converts.
        }
      },
      beginTextBlock(bbox) {
        block = { x: bbox[0] - x, y: bbox[1] - y, w: bbox[2] - bbox[0], h: bbox[3] - bbox[1], lines: [] };
        blocks.push(block);
      },
      beginLine(bbox) {
        line = { x: bbox[0] - x, y: bbox[1] - y, w: bbox[2] - bbox[0], h: bbox[3] - bbox[1], text: '', size: 0, bold: false, italic: false, chars: [] };
        block.lines.push(line);
      },
      onChar(c, origin, font, size, quad) {
        line.text += c;
        line.chars.push({ c, x0: quad[0] - x, x1: quad[2] - x });
        if (size > line.size) line.size = size;
        line.bold ||= font.isBold();
        line.italic ||= font.isItalic();
      },
    });
    return { w, h, blocks, images };
  });
}

const allPages = (doc) => [...Array(doc.countPages()).keys()];
const hasText = (pages) => pages.some((p) => p.blocks.some((b) => b.lines.some((l) => l.text.trim())));
const needText = (pages) => {
  if (!hasText(pages)) throw new Error('No selectable text found. This looks like a scan: run OCR PDF first.');
};
const xmlSafe = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');

// Lines of one block joined into a flowing paragraph.
const paragraphText = (lines) =>
  lines.reduce((acc, l) => (acc.endsWith('-') ? acc.slice(0, -1) + l.text.trim() : `${acc} ${l.text.trim()}`.trim()), '');

export async function pdfToWord([file]) {
  const doc = open(file);
  const pages = layout(doc, allPages(doc));
  needText(pages);
  const sections = pages.map((p) => {
    const margin = Math.max(18, Math.min(72, ...p.blocks.map((b) => b.x)));
    const items = [...p.blocks.map((b) => ({ y: b.y, b })), ...p.images.map((img) => ({ y: img.y, img }))].sort((a, z) => a.y - z.y);
    const maxW = p.w - margin * 2;
    const children = items.map(({ b, img }) => {
      if (img) {
        const k = Math.min(1, maxW / img.w) * (96 / 72);
        return new Paragraph({ children: [new ImageRun({ type: 'png', data: img.png, transformation: { width: img.w * k, height: img.h * k } })] });
      }
      const first = b.lines[0];
      return new Paragraph({
        spacing: { after: 120 },
        indent: { left: Math.round(Math.max(0, b.x - margin) * 20) },
        children: [new TextRun({ text: xmlSafe(paragraphText(b.lines)), size: Math.max(12, Math.round((first?.size || 11) * 2)), bold: first?.bold, italics: first?.italic })],
      });
    });
    return {
      properties: { page: { size: { width: Math.round(p.w * 20), height: Math.round(p.h * 20) }, margin: { top: 720, bottom: 720, left: margin * 20, right: margin * 20 } } },
      children,
    };
  });
  const buffer = await (await Packer.toBlob(new Document({ sections }))).arrayBuffer();
  return [out(`${baseName(file.name)}.docx`, new Uint8Array(buffer))];
}

// Split a line into cells wherever there is a wide horizontal gap.
function cellsOf(line) {
  const cells = [];
  let cell;
  let last;
  for (const ch of line.chars) {
    const blank = !ch.c.trim();
    if (!cell || (!blank && ch.x0 - last > line.size * 0.9)) {
      if (blank) continue;
      cell = { x: ch.x0, y: line.y + line.h / 2, text: '', size: line.size };
      cells.push(cell);
    }
    cell.text += ch.c;
    if (!blank) last = ch.x1;
  }
  return cells;
}

export function tableRows(page) {
  const cells = page.blocks.flatMap((b) => b.lines.flatMap(cellsOf)).sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const c of cells) {
    const row = rows.at(-1);
    if (row && Math.abs(c.y - row.y) < c.size * 0.6) row.cells.push(c);
    else rows.push({ y: c.y, cells: [c] });
  }
  const columns = [];
  for (const x of cells.map((c) => c.x).sort((a, b) => a - b)) if (!columns.length || x - columns.at(-1) > 18) columns.push(x);
  return rows.map((r) => {
    const values = Array(columns.length).fill('');
    for (const c of r.cells.sort((a, b) => a.x - b.x)) {
      const col = columns.findLastIndex((x) => x <= c.x + 1);
      values[col] = `${values[col]} ${c.text.trim()}`.trim();
    }
    return values;
  });
}

const asNumber = (s) => (/^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(s) && !/^0\d/.test(s) && s.length < 16 ? Number(s.replaceAll(',', '')) : s);

export async function pdfToExcel([file]) {
  const doc = open(file);
  const pages = layout(doc, allPages(doc));
  needText(pages);
  const book = new ExcelJS.Workbook();
  pages.forEach((p, i) => {
    const sheet = book.addWorksheet(`Page ${i + 1}`);
    for (const row of tableRows(p)) sheet.addRow(row.map((v) => asNumber(xmlSafe(v))));
    sheet.columns.forEach((col) => {
      let width = 8;
      col.eachCell((cell) => (width = Math.max(width, Math.min(60, String(cell.value).length + 2))));
      col.width = width;
    });
  });
  return [out(`${baseName(file.name)}.xlsx`, new Uint8Array(await book.xlsx.writeBuffer()))];
}

const base64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

export async function pdfToPpt([file], { mode = 'editable' }) {
  const doc = open(file);
  const pages = layout(doc, allPages(doc));
  if (mode === 'editable') needText(pages);
  const pptx = new PptxGenJS();
  const W = pages[0].w / 72;
  const H = pages[0].h / 72;
  pptx.defineLayout({ name: 'PDF', width: W, height: H });
  pptx.layout = 'PDF';
  pages.forEach((p, i) => {
    const slide = pptx.addSlide();
    const k = Math.min(W / (p.w / 72), H / (p.h / 72)) / 72;
    if (mode === 'image') {
      slide.addImage({ data: `image/png;base64,${base64(renderPng(doc.loadPage(i), 150))}`, x: 0, y: 0, w: p.w * k, h: p.h * k });
      return;
    }
    for (const img of p.images) slide.addImage({ data: `image/png;base64,${base64(img.png)}`, x: img.x * k, y: img.y * k, w: img.w * k, h: img.h * k });
    for (const b of p.blocks) {
      const runs = b.lines.map((l, n) => ({
        text: xmlSafe(l.text),
        options: { fontSize: Math.max(4, l.size * k * 72), bold: l.bold, italic: l.italic, breakLine: n < b.lines.length - 1 },
      }));
      if (runs.length) slide.addText(runs, { x: b.x * k, y: b.y * k, w: b.w * k * 1.08 + 0.1, h: b.h * k + 0.05, margin: 0, valign: 'top', fontFace: 'Arial', color: '000000' });
    }
  });
  const data = await pptx.write({ outputType: 'uint8array' });
  return [out(`${baseName(file.name)}.pptx`, data)];
}

export function toMarkdown(pages) {
  const sizes = pages.flatMap((p) => p.blocks.flatMap((b) => b.lines.flatMap((l) => Array(l.text.length).fill(Math.round(l.size))))).sort((a, b) => a - b);
  const body = sizes[sizes.length >> 1] || 11;
  const md = [];
  for (const p of pages) {
    for (const b of p.blocks) {
      const text = paragraphText(b.lines);
      if (!text) continue;
      const size = b.lines[0].size;
      const level = size >= body * 1.7 ? '# ' : size >= body * 1.35 ? '## ' : size >= body * 1.12 ? '### ' : '';
      if (level) md.push(level + text);
      else if (/^([•‣◦▪·*-]|\d+[.)])\s/.test(text)) {
        md.push(b.lines.map((l) => l.text.trim().replace(/^[•‣◦▪·*]\s*/, '- ')).join('\n'));
      } else md.push(text);
    }
  }
  return md.join('\n\n') + '\n';
}

export function pdfToMarkdown([file]) {
  const doc = open(file);
  const pages = layout(doc, allPages(doc));
  needText(pages);
  return [out(`${baseName(file.name)}.md`, enc.encode(toMarkdown(pages)))];
}

export function plainText([file]) {
  const doc = open(file);
  const pages = layout(doc, allPages(doc));
  needText(pages);
  return pages.flatMap((p) => p.blocks.map((b) => paragraphText(b.lines))).filter(Boolean);
}

/* ---------- summarise (extractive, no model needed) ---------- */

const STOP = new Set('a an and are as at be but by for from has have he her his i if in into is it its of on or our she so that the their them then there these they this to was we were which will with you your not can may been being would could should than also other such more most no any all each per'.split(' '));

export function summarize(files, { sentences = 7 }) {
  const paragraphs = plainText(files);
  const all = paragraphs.flatMap((p) => p.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || []).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 6);
  if (!all.length) throw new Error('Not enough running text to summarise.');
  const words = (s) => (s.toLowerCase().match(/\p{L}{3,}/gu) || []).filter((w) => !STOP.has(w));
  const freq = new Map();
  for (const s of all) for (const w of words(s)) freq.set(w, (freq.get(w) || 0) + 1);
  const best = all
    .map((s, i) => {
      const ws = words(s);
      const score = ws.reduce((a, w) => a + freq.get(w), 0) / Math.max(8, ws.length);
      return { s, i, score: score * (i < 3 ? 1.25 : 1) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Number(sentences))
    .sort((a, b) => a.i - b.i);
  const text = best.map((b) => `- ${b.s}`).join('\n') + '\n';
  return [out(`${baseName(files[0].name)}-summary.txt`, enc.encode(text))];
}

/* ---------- compare ---------- */

function lineDiff(a, b) {
  if (a.length * b.length > 4e7) throw new Error('These documents are too long to compare line by line.');
  const t = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const diff = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) i++, j++;
    else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) diff.push(`- ${a[i++]}`);
    else diff.push(`+ ${b[j++]}`);
  }
  return diff;
}

export function compare(files) {
  if (files.length !== 2) throw new Error('Choose exactly two PDFs: the original, then the changed one.');
  const [a, b] = files.map((f) => open(f));
  const lines = (doc) => layout(doc, allPages(doc)).flatMap((p) => p.blocks.flatMap((bl) => bl.lines.map((l) => l.text.trim()))).filter(Boolean);
  const diff = lineDiff(lines(a), lines(b));
  const report = diff.length ? diff.join('\n') : 'No differences in the text.';

  // Visual report: the changed document with differing areas tinted red.
  const result = new mupdf.PDFDocument();
  const count = Math.max(a.countPages(), b.countPages());
  const stamped = [];
  for (let i = 0; i < count; i++) {
    const src = i < b.countPages() ? b : a;
    result.newGraftMap().graftPage(-1, src, i);
    const boxes = [];
    const only = i >= a.countPages() || i >= b.countPages();
    if (!only) {
      const pa = renderPixmap(a.loadPage(i), 36);
      const pb = renderPixmap(b.loadPage(i), 36);
      const w = Math.max(pa.getWidth(), pb.getWidth());
      const h = Math.max(pa.getHeight(), pb.getHeight());
      const px = (p, x, y, c) => (x < p.getWidth() && y < p.getHeight() ? p.getPixels()[y * p.getStride() + x * p.getNumberOfComponents() + c] : 255);
      const cell = 6;
      for (let cy = 0; cy < h; cy += cell)
        for (let cx = 0; cx < w; cx += cell) {
          let changed = false;
          for (let y = cy; y < cy + cell && !changed; y++)
            for (let x = cx; x < cx + cell && !changed; x++)
              for (let c = 0; c < 3; c++) if (Math.abs(px(pa, x, y, c) - px(pb, x, y, c)) > 40) changed = true;
          if (changed) boxes.push([cx * 2, cy * 2, cell * 2, cell * 2]);
        }
    }
    stamped.push({ boxes, only });
  }
  const stamper = new Stamper(result);
  stamped.forEach(({ boxes, only }, i) => {
    const canvas = stamper.page(i);
    if (only) canvas.rect(0, 0, canvas.size.w, canvas.size.h, { color: '#e53935', opacity: 0.2 });
    for (const [x, y, w, h] of boxes) canvas.rect(x, y, w, h, { color: '#e53935', opacity: 0.3 });
    canvas.commit();
  });
  return [out('comparison-highlighted.pdf', save(result)), out('comparison-text.txt', enc.encode(report + '\n'))];
}

/* ---------- OCR support (recognition itself runs in Tesseract's own worker) ---------- */

export function renderForOcr([file], { page, dpi = 250 }) {
  return renderPng(open(file).loadPage(page), dpi);
}

export function pageCount([file], { password } = {}) {
  return open(file, password).countPages();
}

// words: per page, [{ text, x0, y0, x1, y1, baseline }] in pixels at `dpi`.
export function addTextLayer([file], { words, dpi = 250 }) {
  const doc = open(file);
  const stamper = new Stamper(doc);
  const k = 72 / dpi;
  words.forEach((list, i) => {
    if (!list?.length) return;
    const canvas = stamper.page(i);
    for (const w of list) {
      const size = Math.max(4, (w.y1 - w.y0) * k);
      canvas.text(w.text, w.x0 * k, w.baseline * k, { size, invisible: true, stretchTo: (w.x1 - w.x0) * k });
    }
    canvas.commit();
  });
  return [out(`${baseName(file.name)}-searchable.pdf`, save(doc))];
}
