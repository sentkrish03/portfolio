// All MuPDF and Ghostscript work happens here, off the UI thread.
import * as pages from './ops/pages.js';
import * as convert from './ops/convert.js';
import * as gs from './ops/ghostscript.js';

const ops = { ...pages, ...convert, ...gs };

self.onmessage = async ({ data: { id, op, files, options, extra } }) => {
  try {
    const result = await ops[op](files, options || {}, extra);
    self.postMessage({ id, result });
  } catch (e) {
    self.postMessage({ id, error: e?.message || String(e) });
  }
};
self.postMessage({ ready: true });
