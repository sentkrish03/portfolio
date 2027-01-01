// MuPDF (WebAssembly) helpers shared by every tool.
import * as mupdf from 'mupdf';

export { mupdf };

export const baseName = (name) => name.replace(/\.[^.]+$/, '');
export const out = (name, data) => ({ name, data });
const enc = new TextEncoder();

export function open(file, password) {
  let doc;
  try {
    doc = mupdf.Document.openDocument(file.data, 'application/pdf');
  } catch {
    throw new Error(`"${file.name}" could not be read as a PDF. Try the Repair tool.`);
  }
  if (doc.needsPassword()) {
    if (!password) throw new Error(`"${file.name}" is password protected. Run "Unlock PDF" first.`);
    if (!doc.authenticatePassword(password)) throw new Error('Wrong password.');
  }
  const pdf = doc.asPDF();
  if (!pdf) throw new Error(`"${file.name}" is not a PDF.`);
  return pdf;
}

// Copy out of the WASM heap before the buffer is freed.
export const save = (doc, options = 'garbage=3,compress') => new Uint8Array(doc.saveToBuffer(options).asUint8Array());

// "1-3, 5, 8-" -> [0,1,2,4,7,...]. Blank means every page.
export function parsePages(spec, count) {
  if (!spec || !spec.trim()) return [...Array(count).keys()];
  const pages = [];
  for (const part of spec.split(',')) {
    const m = part.trim().match(/^(\d*)\s*(-?)\s*(\d*)$/);
    if (!m || (!m[1] && !m[3])) throw new Error(`Not a page range: "${part.trim()}"`);
    const from = m[1] ? Number(m[1]) : 1;
    const to = m[2] ? (m[3] ? Number(m[3]) : count) : from;
    if (from < 1 || to > count || from > to) throw new Error(`Pages ${part.trim()} are outside 1-${count}.`);
    for (let i = from; i <= to; i++) pages.push(i - 1);
  }
  return pages;
}

export const viewSize = (page) => {
  const [x0, y0, x1, y1] = page.getBounds();
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

export function renderPixmap(page, dpi, alpha = false) {
  const scale = dpi / 72;
  return page.toPixmap(mupdf.Matrix.scale(scale, scale), mupdf.ColorSpace.DeviceRGB, alpha, true);
}

export const renderPng = (page, dpi) => new Uint8Array(renderPixmap(page, dpi).asPNG());

/*
 * Draws on top of pages. All coordinates are "view" coordinates: points,
 * origin at the top-left of the page as it is shown, so rotated and cropped
 * pages behave the same as ordinary ones.
 */
export class Stamper {
  constructor(doc) {
    this.doc = doc;
    this.fonts = new Map();
    this.images = new Map();
    this.n = 0;
  }

  font(name = 'Helvetica') {
    if (!this.fonts.has(name)) {
      const font = new mupdf.Font(name);
      this.fonts.set(name, { key: `IkF${this.fonts.size}`, font, ref: this.doc.addSimpleFont(font, 'Latin') });
    }
    return this.fonts.get(name);
  }

  textWidth(text, size, fontName) {
    const { font } = this.font(fontName);
    let w = 0;
    for (const ch of text) w += font.advanceGlyph(font.encodeCharacter(ch));
    return w * size;
  }

  image(bytes) {
    if (!this.images.has(bytes)) {
      const image = new mupdf.Image(bytes);
      this.images.set(bytes, { key: `IkI${this.images.size}`, ref: this.doc.addImage(image), w: image.getWidth(), h: image.getHeight() });
    }
    return this.images.get(bytes);
  }

  page(index) {
    return new PageCanvas(this, this.doc.loadPage(index));
  }
}

const num = (n) => (Math.round(n * 1000) / 1000).toString();
const rgb = (hex = '#000000') => [1, 3, 5].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');

function pdfString(text, lenient) {
  let s = '';
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (ch === '(' || ch === ')' || ch === '\\') s += '\\' + ch;
    else if (c >= 32 && c < 127) s += ch;
    else if (c >= 160 && c <= 255) s += '\\' + c.toString(8).padStart(3, '0');
    else if (lenient) s += '?';
    else throw new Error(`The built-in PDF font cannot draw "${ch}". Use Latin characters, or add it as an image.`);
  }
  return `(${s})`;
}

class PageCanvas {
  constructor(stamper, page) {
    this.stamper = stamper;
    this.page = page;
    this.size = viewSize(page);
    this.ops = [];
    this.res = { Font: {}, XObject: {}, ExtGState: {} };
  }

  alpha(opacity) {
    if (opacity >= 1) return '';
    const key = `IkG${Math.round(opacity * 100)}`;
    this.res.ExtGState[key] = this.stamper.doc.addObject({ Type: 'ExtGState', ca: opacity, CA: opacity });
    return `/${key} gs `;
  }

  rect(x, y, w, h, { color = '#000000', opacity = 1, stroke = 0, multiply = false } = {}) {
    let blend = '';
    if (multiply) {
      this.res.ExtGState.IkM = this.stamper.doc.addObject({ Type: 'ExtGState', BM: 'Multiply' });
      blend = '/IkM gs ';
    }
    const paint = stroke ? `${rgb(color)} RG ${num(stroke)} w` : `${rgb(color)} rg`;
    this.ops.push(`q ${this.alpha(opacity)}${blend}${paint} ${num(x)} ${num(y)} ${num(w)} ${num(h)} re ${stroke ? 'S' : 'f'} Q`);
  }

  path(points, { color = '#000000', width = 2 } = {}) {
    const d = points.map(([x, y], i) => `${num(x)} ${num(y)} ${i ? 'l' : 'm'}`).join(' ');
    this.ops.push(`q ${rgb(color)} RG ${num(width)} w 1 J 1 j ${d} S Q`);
  }

  // (x, y) is the baseline start; angle is counter-clockwise on screen.
  text(text, x, y, { size = 12, color = '#000000', opacity = 1, angle = 0, font = 'Helvetica', invisible = false, stretchTo = 0 } = {}) {
    const f = this.stamper.font(font);
    this.res.Font[f.key] = f.ref;
    const a = (angle * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const natural = stretchTo ? this.stamper.textWidth(text, size, font) : 0;
    const tz = natural ? `${num((stretchTo / natural) * 100)} Tz ` : '';
    this.ops.push(
      `q ${this.alpha(opacity)}BT /${f.key} ${num(size)} Tf ${rgb(color)} rg ${invisible ? '3 Tr ' : ''}${tz}` +
        `${num(cos)} ${num(-sin)} ${num(-sin)} ${num(-cos)} ${num(x)} ${num(y)} Tm ${pdfString(text, invisible)} Tj ET Q`,
    );
  }

  image(bytes, x, y, w, h, { opacity = 1 } = {}) {
    const img = this.stamper.image(bytes);
    this.res.XObject[img.key] = img.ref;
    this.ops.push(`q ${this.alpha(opacity)}${num(w)} 0 0 ${num(-h)} ${num(x)} ${num(y + h)} cm /${img.key} Do Q`);
  }

  commit() {
    if (!this.ops.length) return;
    const { doc } = this.stamper;
    const pageObj = this.page.getObject();

    let resources = pageObj.getInheritable('Resources');
    if (resources.isNull()) {
      pageObj.put('Resources', doc.newDictionary());
      resources = pageObj.get('Resources');
    }
    for (const [kind, entries] of Object.entries(this.res)) {
      if (!Object.keys(entries).length) continue;
      if (resources.get(kind).isNull()) resources.put(kind, doc.newDictionary());
      for (const [key, ref] of Object.entries(entries)) resources.get(kind).put(key, ref);
    }

    // Wrap the existing content in q/Q so its graphics state cannot leak into ours.
    const inverse = mupdf.Matrix.invert(this.page.getTransform());
    const stream = (s) => doc.addStream(enc.encode(s), {});
    const contents = doc.newArray();
    contents.push(stream('q\n'));
    const old = pageObj.get('Contents');
    if (old.isArray()) for (let i = 0; i < old.length; i++) contents.push(old.get(i));
    else if (!old.isNull()) contents.push(old);
    contents.push(stream(`\nQ\nq ${inverse.map(num).join(' ')} cm\n${this.ops.join('\n')}\nQ\n`));
    pageObj.put('Contents', contents);
    this.ops = [];
  }
}
