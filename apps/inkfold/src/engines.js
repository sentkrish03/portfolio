// Main-thread handles to the engines. Each loads only when a tool first needs it.
const BASE = import.meta.env.BASE_URL;
let worker;
let ready;
let nextId = 0;
const waiting = new Map();

function startWorker() {
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  ready = new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.ready) return resolve();
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) job.reject(new Error(data.error));
      else job.resolve(data.result);
    };
    worker.onerror = (e) => {
      const error = new Error(e.message || 'The PDF engine crashed, possibly out of memory.');
      reject(error);
      for (const job of waiting.values()) job.reject(error);
      waiting.clear();
      worker.terminate();
      worker = null;
    };
  });
}

export async function run(op, files, options, extra) {
  if (!worker) startWorker();
  await ready;
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, op, files, options, extra });
  });
}

/* ---------- LibreOffice ---------- */

// LibreOffice in WebAssembly now and then stalls, during startup or conversion, without reporting an error.
// A watchdog restarts it when it has been silent too long. Later attempts allow for big documents and slow machines.
const QUIET_LIMITS = [60_000, 120_000, 240_000];
// Startup is where it freezes most often, and a healthy one gets through in seconds, so give up on it sooner.
const START_LIMITS = [20_000, 45_000, 240_000];
const DOWNLOAD_LIMIT = 900_000; // the first visit fetches about 250 MB
// Compiling reports nothing until it is done, and takes minutes on a busy machine or a slow connection.
const COMPILE_LIMIT = 600_000;

let office; // { converter, ready }
let onOfficeProgress = () => {};

function startOffice() {
  if (office) return office;
  const current = {};
  office = current;
  current.ready = (async () => {
    const { WorkerBrowserConverter, createWasmPaths } = await import('@matbee/libreoffice-converter/browser');
    current.converter = new WorkerBrowserConverter({
      ...createWasmPaths(`${BASE}engines/office/`),
      browserWorkerJs: `${BASE}engines/office/browser.worker.js`,
      onProgress: (p) => onOfficeProgress(p),
    });
    await current.converter.initialize();
    return current.converter;
  })();
  current.ready.catch(() => office === current && (office = null));
  return current;
}

function stopOffice() {
  const old = office;
  office = null;
  // Not destroy(): it waits for the worker to reply first, which a stalled one never does. Its threads end with it.
  old?.converter?.worker?.terminate();
}

// Resolves with the conversion result, or undefined if LibreOffice went quiet.
async function attemptConversion(file, progress, quietLimit, startLimit) {
  let timer;
  let giveUp;
  const stalled = new Promise((resolve) => (giveUp = resolve));
  const watch = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(giveUp, ms);
  };
  onOfficeProgress = (p) => {
    // Until LibreOffice reports that it is setting up (50%), it is still downloading.
    watch(p.phase === 'loading' ? DOWNLOAD_LIMIT : p.message.startsWith('Compiling') ? COMPILE_LIMIT : p.message.startsWith('Initializing') ? startLimit : quietLimit);
    progress(`LibreOffice: ${p.message} (${Math.round(p.percent)}%)`);
  };
  const work = (async () => {
    const converter = await startOffice().ready;
    watch(quietLimit);
    progress(`Converting ${file.name}`);
    return converter.convert(file.data.slice(), { outputFormat: 'pdf' }, file.name);
  })();
  watch(DOWNLOAD_LIMIT);
  try {
    return await Promise.race([work, stalled]);
  } finally {
    clearTimeout(timer);
  }
}

async function convertWithRetry(file, progress) {
  for (const [attempt, limit] of QUIET_LIMITS.entries()) {
    progress(attempt ? `LibreOffice stalled. Restarting it for ${file.name}` : 'Starting LibreOffice (the first time takes a while)');
    const result = await attemptConversion(file, progress, limit, START_LIMITS[attempt]);
    if (result) return result;
    console.warn(`LibreOffice stalled on attempt ${attempt + 1}`);
    stopOffice();
  }
  throw new Error(`LibreOffice stopped responding on "${file.name}". Reload the page and try again.`);
}

export async function officeToPdf(files, progress) {
  if (!self.crossOriginIsolated) throw new Error('Office conversion needs a secure, isolated page. Reload the page and try again.');
  const results = [];
  for (const file of files) {
    const result = await convertWithRetry(file, progress);
    results.push({ name: file.name.replace(/\.[^.]+$/, '') + '.pdf', data: new Uint8Array(result.data) });
  }
  return results;
}

/* ---------- Tesseract ---------- */

export async function ocr(files, { pages = 'all' }, progress) {
  const { createWorker } = await import('tesseract.js');
  const results = [];
  let label = 'Loading OCR engine';
  progress(label);
  const tess = await createWorker('eng', 1, {
    workerPath: `${BASE}engines/ocr/worker.min.js`,
    corePath: `${BASE}engines/ocr/core`,
    langPath: `${BASE}engines/ocr/lang`,
    workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && progress(`${label} ${Math.round(m.progress * 100)}%`),
  });
  try {
    for (const file of files) {
      const count = await run('pageCount', [file]);
      const words = [];
      const text = [];
      for (let page = 0; page < count; page++) {
        label = `${file.name}: reading page ${page + 1} of ${count}`;
        progress(label);
        // Pages that already have text are left alone, so it is never duplicated.
        const [existing] = await run('extractPages', [file], { pages: String(page + 1) });
        const found = await run('plainText', [existing]).catch(() => null);
        if (found && pages !== 'force') {
          text.push(found.join('\n'));
          continue;
        }
        const png = await run('renderForOcr', [file], { page });
        const { data } = await tess.recognize(new Blob([png], { type: 'image/png' }), {}, { text: true, blocks: true });
        text.push(data.text);
        words[page] = (data.blocks || []).flatMap((b) =>
          b.paragraphs.flatMap((p) =>
            p.lines.flatMap((l) => l.words.map((w) => ({ text: w.text, ...w.bbox, baseline: (l.baseline.y0 + l.baseline.y1) / 2 }))),
          ),
        );
      }
      results.push(...(await run('addTextLayer', [file], { words })));
      results.push({ name: file.name.replace(/\.pdf$/i, '') + '.txt', data: new TextEncoder().encode(text.join('\n\n')) });
    }
  } finally {
    await tess.terminate();
  }
  return results;
}

/* ---------- Translation ---------- */

export async function translate(files, { language = 'fr' }, progress) {
  const model = `Xenova/opus-mt-en-${language}`;
  const probe = await fetch(`${BASE}models/${model}/config.json`);
  if (!probe.ok || !(probe.headers.get('content-type') || '').includes('json')) {
    throw new Error(`The language model is not installed. Run "npm run models -- ${language}" once, then rebuild.`);
  }
  progress('Loading translation model');
  const { pipeline, env } = await import('@huggingface/transformers');
  env.allowRemoteModels = false;
  env.localModelPath = `${BASE}models/`;
  env.backends.onnx.wasm.wasmPaths = `${BASE}engines/ort/`;
  const translator = await pipeline('translation', model, { dtype: 'q8' });
  const results = [];
  for (const file of files) {
    const paragraphs = await run('plainText', [file]);
    const done = [];
    for (const [i, paragraph] of paragraphs.entries()) {
      progress(`Translating paragraph ${i + 1} of ${paragraphs.length}`);
      // The model handles short inputs, so feed it a few sentences at a time.
      const chunks = paragraph.match(/.{1,400}(?:[.!?](?=\s|$)|\s|$)/g) || [paragraph];
      const parts = [];
      for (const chunk of chunks) parts.push((await translator(chunk.trim()))[0].translation_text);
      done.push(parts.join(' '));
    }
    results.push({ name: `${file.name.replace(/\.pdf$/i, '')}-${language}.txt`, data: new TextEncoder().encode(done.join('\n\n')) });
  }
  await translator.dispose();
  return results;
}
