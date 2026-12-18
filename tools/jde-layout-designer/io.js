// Export and import for layout designs. Everything happens in the browser.
// A PNG made here carries the design inside it (a PNG text chunk), and an SVG carries it in
// a <metadata> tag, so either image can be imported again to keep editing.

import { normalize } from './model.js';

const KEY = 'jde-layout';
const MAX_BYTES = 8 * 1024 * 1024;

const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const unb64 = (s) => decodeURIComponent(escape(atob(s)));

let TABLE = null;
function crc32(bytes) {
  if (!TABLE) {
    TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; TABLE[n] = c >>> 0; }
  }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];
const isPng = (u8) => PNG_SIG.every((b, i) => u8[i] === b);

function addTextChunk(u8, keyword, text) {
  const enc = new TextEncoder();
  const data = new Uint8Array([...enc.encode(keyword), 0, ...enc.encode(text)]);
  const type = enc.encode('tEXt');
  const body = new Uint8Array(type.length + data.length);
  body.set(type, 0); body.set(data, type.length);
  const chunk = new Uint8Array(12 + data.length);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, data.length);
  chunk.set(body, 4);
  dv.setUint32(8 + data.length, crc32(body));
  const at = u8.length - 12; // the IEND chunk is always the last 12 bytes
  const out = new Uint8Array(u8.length + chunk.length);
  out.set(u8.subarray(0, at), 0); out.set(chunk, at); out.set(u8.subarray(at), at + chunk.length);
  return out;
}

function readTextChunk(u8, keyword) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const dec = new TextDecoder();
  let p = 8;
  while (p + 12 <= u8.length) {
    const len = dv.getUint32(p);
    const type = dec.decode(u8.subarray(p + 4, p + 8));
    if (type === 'tEXt') {
      const data = u8.subarray(p + 8, p + 8 + len);
      const z = data.indexOf(0);
      if (z > 0 && dec.decode(data.subarray(0, z)) === keyword) return dec.decode(data.subarray(z + 1));
    }
    if (type === 'IEND') break;
    p += 12 + len;
  }
  return null;
}

/** Turn the live <svg> into a clean string: no editing handles, with the design embedded. */
export function svgToString(svgEl, design) {
  const clone = svgEl.cloneNode(true);
  clone.querySelectorAll('[data-ui]').forEach((n) => n.remove());
  clone.querySelectorAll('[tabindex]').forEach((n) => n.removeAttribute('tabindex'));
  const vb = svgEl.viewBox.baseVal;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', vb.width);
  clone.setAttribute('height', vb.height);
  // The page font is set as an inline style; keep it as an attribute so the exported image uses the same font.
  clone.setAttribute('font-family', svgEl.style.fontFamily || getComputedStyle(svgEl).fontFamily || 'Segoe UI, Arial, Helvetica, sans-serif');
  clone.removeAttribute('style');
  clone.removeAttribute('role');
  const meta = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
  meta.setAttribute('id', KEY);
  meta.textContent = b64(JSON.stringify(design));
  clone.insertBefore(meta, clone.firstChild);
  return { text: new XMLSerializer().serializeToString(clone), width: vb.width, height: vb.height };
}

export async function svgToPng(text, width, height, design, scale = 2) {
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = () => rej(new Error('The browser could not draw the image.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
  });
  const c = document.createElement('canvas');
  c.width = Math.round(width * scale); c.height = Math.round(height * scale);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('The browser could not create the PNG.');
  const u8 = new Uint8Array(await blob.arrayBuffer());
  return new Blob([addTextChunk(u8, KEY, b64(JSON.stringify(design)))], { type: 'image/png' });
}

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const fileSafe = (s) => (String(s || 'layout').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'layout');

/** Read a .png, .svg or .json made by this tool and return a checked design. */
export async function readDesign(file) {
  if (file.size > MAX_BYTES) throw new Error('That file is too large.');
  const u8 = new Uint8Array(await file.arrayBuffer());
  let raw;
  if (isPng(u8)) {
    const t = readTextChunk(u8, KEY);
    if (!t) throw new Error('This PNG has no design inside. Only PNGs exported from this tool can be imported. Use the JSON file for other images.');
    raw = unb64(t);
  } else {
    const text = new TextDecoder().decode(u8);
    if (text.trimStart().startsWith('<')) {
      const m = text.match(/<metadata[^>]*id="jde-layout"[^>]*>([\s\S]*?)<\/metadata>/);
      if (!m) throw new Error('This SVG has no design inside. Only SVGs exported from this tool can be imported.');
      raw = unb64(m[1].trim());
    } else raw = text;
  }
  let obj;
  try { obj = JSON.parse(raw); } catch (e) { throw new Error('The design data in this file is damaged.'); }
  return normalize(obj);
}
