// Organising, optimising, editing and securing.
import { mupdf, open, save, out, baseName, parsePages, viewSize, renderPixmap, Stamper } from '../pdf-core.js';

export function merge(files) {
  if (files.length < 2) throw new Error('Choose at least two PDFs to merge.');
  const result = new mupdf.PDFDocument();
  for (const file of files) {
    const src = open(file);
    const map = result.newGraftMap();
    for (let i = 0; i < src.countPages(); i++) map.graftPage(-1, src, i);
  }
  return [out('merged.pdf', save(result, 'garbage=4,compress'))];
}

const pick = (file, pages, name) => {
  if (!pages.length) throw new Error('No pages left to save.');
  const doc = open(file);
  doc.rearrangePages(pages);
  return out(name, save(doc, 'garbage=4,compress'));
};

export function split([file], { mode = 'each', ranges = '', every = 2 }) {
  const count = open(file).countPages();
  const base = baseName(file.name);
  let groups;
  if (mode === 'ranges') {
    if (!ranges.trim()) throw new Error('Type the ranges, for example 1-3, 4-8.');
    groups = ranges.split(',').map((r) => parsePages(r, count));
  } else {
    const size = mode === 'every' ? Math.max(1, Number(every) | 0) : 1;
    groups = [];
    for (let i = 0; i < count; i += size) groups.push([...Array(Math.min(size, count - i)).keys()].map((k) => i + k));
  }
  return groups.map((g, i) => pick(file, g, `${base}-part${i + 1}.pdf`));
}

export function removePages([file], { pages }) {
  if (!pages?.trim()) throw new Error('Type the pages to remove.');
  const count = open(file).countPages();
  const drop = new Set(parsePages(pages, count));
  return [pick(file, [...Array(count).keys()].filter((i) => !drop.has(i)), `${baseName(file.name)}-trimmed.pdf`)];
}

export function extractPages([file], { pages }) {
  const count = open(file).countPages();
  return [pick(file, parsePages(pages, count), `${baseName(file.name)}-extracted.pdf`)];
}

// order: [{ page: 0-based or -1 for blank, rotate: degrees to add }]
export function organize([file], { order }) {
  const doc = open(file);
  if (!order?.length) throw new Error('No pages left to save.');
  const used = order.filter((o) => o.page >= 0).map((o) => o.page);
  if (used.length) doc.rearrangePages(used);
  else for (let i = doc.countPages() - 1; i >= 0; i--) doc.deletePage(i);
  order.forEach((o, i) => {
    if (o.page < 0) doc.insertPage(i, doc.addPage([0, 0, 595, 842], 0, {}, ''));
  });
  order.forEach((o, i) => o.rotate && turn(doc, i, o.rotate));
  return [out(`${baseName(file.name)}-organized.pdf`, save(doc, 'garbage=4,compress'))];
}

function turn(doc, index, degrees) {
  const obj = doc.findPage(index);
  const now = obj.getInheritable('Rotate');
  obj.put('Rotate', ((((now.isNull() ? 0 : now.asNumber()) + degrees) % 360) + 360) % 360);
}

export function rotate(files, { angle = 90, pages = '' }) {
  return files.map((file) => {
    const doc = open(file);
    for (const i of parsePages(pages, doc.countPages())) turn(doc, i, Number(angle));
    return out(`${baseName(file.name)}-rotated.pdf`, save(doc));
  });
}

export function repair(files) {
  return files.map((file) => {
    let doc;
    try {
      doc = open(file);
      if (!doc.countPages()) throw new Error();
    } catch (e) {
      throw new Error(e.message || `"${file.name}" is too damaged to recover any page.`);
    }
    const note = doc.wasRepaired() ? 'repaired' : 'rebuilt';
    return out(`${baseName(file.name)}-${note}.pdf`, save(doc, 'garbage=4,compress,clean,sanitize'));
  });
}

export function protect(files, { password, ownerPassword, allowPrint = true, allowCopy = true }) {
  if (!password) throw new Error('Type a password.');
  const owner = ownerPassword || password;
  if (/,/.test(password + owner)) throw new Error('Passwords cannot contain commas.');
  // PDF permission bits: print = 4|2048, copy = 16. Cleared bits mean "not allowed".
  let permissions = -4;
  if (!allowPrint) permissions &= ~(4 | 2048);
  if (!allowCopy) permissions &= ~16;
  return files.map((file) => {
    const options = `encrypt=aes-256,permissions=${permissions},owner-password=${owner},user-password=${password},compress`;
    return out(`${baseName(file.name)}-protected.pdf`, save(open(file), options));
  });
}

export function unlock(files, { password }) {
  return files.map((file) => out(`${baseName(file.name)}-unlocked.pdf`, save(open(file, password), 'encrypt=none,compress,garbage=3')));
}

const corner = (position, size, width, fontSize, margin = 28) => {
  const [v, h] = position.split('-');
  return {
    x: h === 'left' ? margin : h === 'right' ? size.w - margin - width : (size.w - width) / 2,
    y: v === 'top' ? margin + fontSize * 0.75 : v === 'middle' ? size.h / 2 : size.h - margin,
  };
};

export function pageNumbers([file], { position = 'bottom-center', start = 1, format = '{n}', size = 11, color = '#000000', pages = '' }) {
  const doc = open(file);
  const stamper = new Stamper(doc);
  const list = parsePages(pages, doc.countPages());
  list.forEach((index, i) => {
    const canvas = stamper.page(index);
    const label = format.replace('{n}', Number(start) + i).replace('{total}', Number(start) + list.length - 1);
    const at = corner(position, canvas.size, stamper.textWidth(label, Number(size)), Number(size));
    canvas.text(label, at.x, at.y, { size: Number(size), color });
    canvas.commit();
  });
  return [out(`${baseName(file.name)}-numbered.pdf`, save(doc))];
}

export function watermark([file, imageFile], { text = 'CONFIDENTIAL', size = 56, color = '#c0392b', opacity = 0.3, angle = 45, position = 'middle-center', pages = '' }, image) {
  const doc = open(file);
  const stamper = new Stamper(doc);
  for (const index of parsePages(pages, doc.countPages())) {
    const canvas = stamper.page(index);
    const { w, h } = canvas.size;
    if (image) {
      const info = stamper.image(image);
      const iw = w * 0.4;
      const ih = (iw * info.h) / info.w;
      const at = corner(position, canvas.size, iw, 0);
      canvas.image(image, at.x, position.startsWith('middle') ? (h - ih) / 2 : position.startsWith('top') ? 28 : h - 28 - ih, iw, ih, { opacity: Number(opacity) });
    } else {
      const width = stamper.textWidth(text, Number(size));
      const rad = (Number(angle) * Math.PI) / 180;
      const at = position === 'middle-center'
        ? { x: w / 2 - (Math.cos(rad) * width) / 2, y: h / 2 + (Math.sin(rad) * width) / 2 }
        : corner(position, canvas.size, width, Number(size));
      canvas.text(text, at.x, at.y, { size: Number(size), color, opacity: Number(opacity), angle: position === 'middle-center' ? Number(angle) : 0 });
    }
    canvas.commit();
  }
  return [out(`${baseName(file.name)}-watermarked.pdf`, save(doc))];
}

// items: [{ page, type: 'text'|'image'|'rect'|'highlight'|'whiteout'|'draw', x, y, w, h, ... }]
export function edit([file], { items = [], suffix = 'edited' }) {
  if (!items.length) throw new Error('Add something to the page first.');
  const doc = open(file);
  const stamper = new Stamper(doc);
  const byPage = Map.groupBy(items, (it) => it.page);
  for (const [index, list] of byPage) {
    const c = stamper.page(index);
    for (const it of list) {
      const { x, y, w, h } = it;
      if (it.type === 'text') it.text.split('\n').forEach((line, i) => c.text(line, x, y + it.size * (0.85 + i * 1.2), { size: it.size, color: it.color }));
      else if (it.type === 'image') c.image(it.png, x, y, w, h);
      else if (it.type === 'rect') c.rect(x, y, w, h, { color: it.color, stroke: 2 });
      else if (it.type === 'highlight') c.rect(x, y, w, h, { color: '#ffe14d', multiply: true });
      else if (it.type === 'whiteout') c.rect(x, y, w, h, { color: '#ffffff' });
      else if (it.type === 'draw') c.path(it.points, { color: it.color });
    }
    c.commit();
  }
  return [out(`${baseName(file.name)}-${suffix}.pdf`, save(doc))];
}

// True redaction: the text, image pixels and line art under each box are removed from the file.
export function redact([file], { items = [], search = '' }) {
  const doc = open(file);
  let found = 0;
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i);
    const rects = items.filter((it) => it.page === i).map((it) => [page.getBounds()[0] + it.x, page.getBounds()[1] + it.y, it.w, it.h]).map(([x, y, w, h]) => [x, y, x + w, y + h]);
    if (search.trim()) {
      for (const hit of page.search(search.trim())) {
        for (const q of hit) rects.push([Math.min(q[0], q[4]), Math.min(q[1], q[3]), Math.max(q[2], q[6]), Math.max(q[5], q[7])]);
      }
    }
    if (!rects.length) continue;
    for (const rect of rects) page.createAnnotation('Redact').setRect(rect);
    page.applyRedactions(true, mupdf.PDFPage.REDACT_IMAGE_PIXELS);
    found += rects.length;
  }
  if (!found) throw new Error('Nothing to redact: draw a box, or check the search text.');
  // Drop document metadata, which often repeats the hidden words.
  const trailer = doc.getTrailer();
  trailer.delete('Info');
  trailer.get('Root').delete('Metadata');
  return [out(`${baseName(file.name)}-redacted.pdf`, save(doc, 'garbage=4,compress,sanitize'))];
}

export function crop([file], { items = [], allPages = true }) {
  const box = items.at(-1);
  if (!box) throw new Error('Drag a box around the area to keep.');
  const doc = open(file);
  const targets = allPages ? [...Array(doc.countPages()).keys()] : [box.page];
  for (const i of targets) {
    const page = doc.loadPage(i);
    const [bx, by] = page.getBounds();
    const { w, h } = viewSize(page);
    const x = Math.min(box.x, w - 10);
    const y = Math.min(box.y, h - 10);
    page.setPageBox('CropBox', [bx + x, by + y, bx + Math.min(w, x + box.w), by + Math.min(h, y + box.h)]);
  }
  return [out(`${baseName(file.name)}-cropped.pdf`, save(doc))];
}

export function formFields([file]) {
  const doc = open(file);
  const fields = [];
  for (let page = 0; page < doc.countPages(); page++) {
    doc.loadPage(page).getWidgets().forEach((w, index) => {
      const type = w.getFieldType();
      if (type === 'button' || type === 'signature') return;
      fields.push({ page, index, type, name: w.getName(), value: w.getValue(), options: type === 'combobox' || type === 'listbox' ? w.getOptions() : null });
    });
  }
  return fields;
}

export function fillForm([file], { values = [], flatten = false }) {
  const doc = open(file);
  if (!values.length && !flatten) throw new Error('Change at least one field, or tick "flatten".');
  for (const v of values) {
    const widget = doc.loadPage(v.page).getWidgets()[v.index];
    const type = widget.getFieldType();
    if (type === 'checkbox' || type === 'radiobutton') {
      const on = widget.getValue() !== 'Off' && widget.getValue() !== '';
      if (on !== v.value) widget.toggle();
    } else if (type === 'combobox' || type === 'listbox') widget.setChoiceValue(v.value);
    else widget.setTextValue(v.value);
    widget.update();
  }
  if (flatten) doc.bake(false, true);
  return [out(`${baseName(file.name)}-filled.pdf`, save(doc))];
}

// Thumbnails and page sizes for the on-screen editors.
export function preview([file], { dpi = 72 }) {
  const doc = open(file);
  const pages = [];
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i);
    const { w, h } = viewSize(page);
    pages.push({ w, h, png: new Uint8Array(renderPixmap(page, dpi).asPNG()) });
  }
  return pages;
}
