// Copy every engine out of node_modules into public/, so nothing is fetched from a CDN at runtime.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const nm = 'node_modules';
const out = 'public/engines';
rmSync(out, { recursive: true, force: true });
const copy = (from, to) => { mkdirSync(join(out, to, '..'), { recursive: true }); cpSync(join(nm, from), join(out, to)); };

const lo = '@matbee/libreoffice-converter';
for (const f of ['soffice.js', 'soffice.wasm', 'soffice.data', 'soffice.worker.js']) copy(`${lo}/wasm/${f}`, `office/${f}`);
copy(`${lo}/dist/browser.worker.global.js`, 'office/browser.worker.js');

// LibreOffice starts its threads from soffice.js. Browsers do not route a nested worker's script
// through the offline cache, so hand it an in-memory copy instead.
const loWorker = `${out}/office/browser.worker.js`;
const source = readFileSync(loWorker, 'utf8');
const patched = source.replace('mainScriptUrlOrBlob:e,', 'mainScriptUrlOrBlob:await(await fetch(e)).blob(),');
if (patched === source) throw new Error('LibreOffice worker changed: update the offline patch in vendor.mjs.');
writeFileSync(loWorker, patched);

// LibreOffice starts with 4 threads. A document that needs a fifth deadlocks, because the new thread cannot
// start while LibreOffice is blocked waiting for it. Start enough up front.
const loMain = `${out}/office/soffice.js`;
const glue = readFileSync(loMain, 'utf8');
const pooled = glue.replace('var pthreadPoolSize=4;', 'var pthreadPoolSize=16;');
if (pooled === glue) throw new Error('LibreOffice build changed: update the thread pool patch in vendor.mjs.');
writeFileSync(loMain, pooled);

for (const f of ['gs.js', 'gs.wasm']) copy(`@bentopdf/gs-wasm/assets/${f}`, `gs/${f}`);

copy('tesseract.js/dist/worker.min.js', 'ocr/worker.min.js');
for (const f of readdirSync(`${nm}/tesseract.js-core`).filter((f) => /^tesseract-core.*lstm\.(js|wasm|wasm\.js)$/.test(f))) copy(`tesseract.js-core/${f}`, `ocr/core/${f}`);
copy('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'ocr/lang/eng.traineddata.gz');

for (const f of readdirSync(`${nm}/onnxruntime-web/dist`).filter((f) => /^ort-wasm.*\.(mjs|wasm)$/.test(f))) copy(`onnxruntime-web/dist/${f}`, `ort/${f}`);

// List for the "save for offline use" button.
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
writeFileSync(`${out}/manifest.json`, JSON.stringify(walk(out).map((p) => relative('public', p))));
console.log('Engines copied to', out);
