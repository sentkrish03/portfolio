import './style.css';
import { zipSync } from 'fflate';
import { h } from './dom.js';
import { tools } from './tools.js';
import { createEditor } from './editors.js';

const app = document.getElementById('app');
let urls = [];
let view = 0;

const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', txt: 'text/plain', md: 'text/markdown', zip: 'application/zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const size = (n) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`);

function home() {
  const grid = h('div', {});
  const draw = (query = '') => {
    const q = query.toLowerCase();
    const groups = Map.groupBy(tools.filter((t) => `${t.name} ${t.about}`.toLowerCase().includes(q)), (t) => t.group);
    grid.replaceChildren(
      ...[...groups].map(([group, list]) =>
        h('section', {}, h('h2', {}, group), h('div', { className: 'cards' }, list.map((t) => h('a', { className: 'card', href: `#${t.id}` }, h('strong', {}, t.name), h('span', {}, t.about))))),
      ),
    );
    if (!groups.size) grid.append(h('p', { className: 'hint' }, 'No tool matches that.'));
  };
  draw();
  return [
    h('div', { className: 'hero' },
      h('h1', {}, 'PDF tools that never upload your files'),
      h('p', {}, 'Everything runs on this device with WebAssembly. The app is locked from contacting other servers.'),
      h('input', { type: 'search', placeholder: 'Find a tool', 'aria-label': 'Find a tool', oninput: (e) => draw(e.target.value) }),
    ),
    grid,
  ];
}

// Camera photos: apply orientation, and optionally flatten to a clean black-and-white page.
async function prepareImage(file, enhance) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = h('canvas', { width: bitmap.width, height: bitmap.height });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (enhance) ctx.filter = 'grayscale(1) contrast(1.6) brightness(1.1)';
  ctx.drawImage(bitmap, 0, 0);
  const type = file.type === 'image/png' && !enhance ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((r) => canvas.toBlob(r, type, 0.92));
  return { name: file.name, data: new Uint8Array(await blob.arrayBuffer()) };
}

function field(option) {
  const { type, name, label, choices, value, ...rest } = option;
  const input = type === 'select'
    ? h('select', { name }, choices.map(([v, text]) => h('option', { value: v, selected: v === value }, text)))
    : type === 'checkbox'
      ? h('input', { type, name, checked: value })
      : h('input', { type, name, value, step: type === 'number' ? 'any' : undefined, ...rest });
  return h('label', { className: type }, h('span', {}, label), input);
}

function toolPage(tool) {
  const current = view;
  let files = [];
  let editor = null;

  const list = h('ol', { className: 'files' });
  const stage = h('div', {});
  const results = h('div', { className: 'results', 'aria-live': 'polite' });
  const status = h('p', { className: 'status', role: 'status' });
  const form = h('form', { className: 'options', onsubmit: (e) => (e.preventDefault(), process()) }, tool.options.map(field));
  const go = h('button', { className: 'primary', type: 'button', disabled: true, onclick: () => process() }, tool.name);

  const picker = h('input', { type: 'file', accept: tool.accept, multiple: tool.multiple, hidden: true, onchange: (e) => (add(e.target.files), (e.target.value = '')) });
  const camera = tool.capture && h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: (e) => (add(e.target.files), (e.target.value = '')) });
  const drop = h('div', {
    className: 'drop',
    ondragover: (e) => (e.preventDefault(), drop.classList.add('over')),
    ondragleave: () => drop.classList.remove('over'),
    ondrop: (e) => (e.preventDefault(), drop.classList.remove('over'), add(e.dataTransfer.files)),
  },
    h('button', { type: 'button', className: 'primary', onclick: () => picker.click() }, tool.multiple ? 'Choose files' : 'Choose file'),
    camera && h('button', { type: 'button', onclick: () => camera.click() }, 'Take photo'),
    h('span', {}, 'or drop them here'),
    picker, camera,
  );

  async function add(chosen) {
    const extensions = tool.accept.split(',').filter((a) => a.startsWith('.'));
    const ok = [...chosen].filter((f) => extensions.some((x) => f.name.toLowerCase().endsWith(x)) || (tool.accept.includes('image/*') && f.type.startsWith('image/')));
    status.textContent = ok.length < chosen.length ? 'Some files were skipped: this tool does not accept that type.' : '';
    if (!ok.length) return;
    files = tool.multiple ? [...files, ...ok] : [ok[0]];
    drawFiles();
    results.replaceChildren();
    if (!tool.editor) return;
    editor = null;
    go.disabled = true;
    stage.replaceChildren(h('p', { className: 'hint' }, 'Opening…'));
    const chosenFile = files[0];
    try {
      const made = await createEditor(tool.editor, await read(chosenFile));
      if (files[0] !== chosenFile) return;
      editor = made;
      stage.replaceChildren(editor.element);
      go.disabled = false;
    } catch (e) {
      stage.replaceChildren();
      status.textContent = e.message;
    }
  }

  function drawFiles() {
    const swap = (i, j) => (([files[i], files[j]] = [files[j], files[i]]), drawFiles());
    list.replaceChildren(
      ...files.map((f, i) =>
        h('li', {}, h('span', {}, f.name), h('small', {}, size(f.size)),
          tool.multiple && h('button', { type: 'button', 'aria-label': 'Move up', disabled: i === 0, onclick: () => swap(i, i - 1) }, '↑'),
          tool.multiple && h('button', { type: 'button', 'aria-label': 'Move down', disabled: i === files.length - 1, onclick: () => swap(i, i + 1) }, '↓'),
          h('button', {
            type: 'button', 'aria-label': 'Remove',
            onclick: () => {
              files.splice(i, 1);
              if (tool.editor) stage.replaceChildren();
              drawFiles();
            },
          }, '✕'),
        ),
      ),
    );
    go.disabled = !files.length || Boolean(tool.editor && !editor);
  }

  const read = async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });

  async function options() {
    const values = {};
    for (const o of tool.options) {
      const input = form.elements[o.name];
      if (o.type === 'checkbox') values[o.name] = input.checked;
      else if (o.type === 'file') values[o.name] = input.files[0] ? (await prepareImage(input.files[0])).data : undefined;
      else values[o.name] = input.value;
    }
    return { ...values, ...editor?.options() };
  }

  async function process() {
    if (go.disabled) return;
    go.disabled = true;
    results.replaceChildren();
    status.classList.add('busy');
    status.textContent = 'Working…';
    const started = performance.now();
    try {
      const values = await options();
      const isImage = tool.accept.includes('image/*');
      const inputs = await Promise.all(files.map((f) => (isImage ? prepareImage(f, values.enhance === 'document') : read(f))));
      const output = await tool.run(inputs, values, (message) => (status.textContent = message));
      if (current !== view) return;
      show(output, inputs);
      status.textContent = `Done in ${((performance.now() - started) / 1000).toFixed(1)} s, on this device.`;
    } catch (e) {
      console.error(e);
      status.textContent = e.message || String(e);
    } finally {
      status.classList.remove('busy');
      go.disabled = !files.length;
    }
  }

  function link(name, data, label, className) {
    const url = URL.createObjectURL(new Blob([data], { type: MIME[name.split('.').pop()] || 'application/octet-stream' }));
    urls.push(url);
    return h('a', { href: url, download: name, className }, label);
  }

  function show(output, inputs) {
    // Two outputs can share a name (two "scan.pdf" inputs); keep both.
    const seen = new Map();
    for (const r of output) {
      const n = seen.get(r.name) || 0;
      seen.set(r.name, n + 1);
      if (n) r.name = r.name.replace(/(\.[^.]+)$/, `-${n + 1}$1`);
    }
    const before = inputs.reduce((a, f) => a + f.data.length, 0);
    const after = output.reduce((a, f) => a + f.data.length, 0);
    const parts = [
      tool.id === 'compress' && h('p', {}, after < before ? `${size(before)} → ${size(after)} (${Math.round((1 - after / before) * 100)}% smaller)` : 'Already as small as this level can make it.'),
      output.length > 1 && link('inkfold-results.zip', zipSync(Object.fromEntries(output.map((r) => [r.name, r.data]))), 'Download all as ZIP', 'button primary'),
      h('ul', {}, output.map((r) => h('li', {}, link(r.name, r.data, `Download ${r.name}`, output.length > 1 ? '' : 'button primary'), h('small', {}, size(r.data.length))))),
      tool.id === 'summarize' && h('pre', {}, new TextDecoder().decode(output[0].data)),
    ];
    results.replaceChildren(...parts.filter(Boolean));
  }

  return [
    h('a', { href: '#', className: 'back' }, '← All tools'),
    h('h1', {}, tool.name),
    h('p', { className: 'hint' }, tool.about),
    drop, list, form, stage, go, status, results,
  ];
}

function render() {
  view++;
  urls.forEach(URL.revokeObjectURL);
  urls = [];
  const tool = tools.find((t) => t.id === location.hash.slice(1));
  document.title = tool ? `${tool.name} · Inkfold` : 'Inkfold · private PDF tools';
  app.replaceChildren(...(tool ? toolPage(tool) : home()));
  scrollTo(0, 0);
}
addEventListener('hashchange', render);
// A file dropped outside the drop area must not navigate away from the app.
for (const type of ['dragover', 'drop']) addEventListener(type, (e) => e.preventDefault());
render();

// Set VITE_SOURCE_URL at build time to also link your public repository.
const repo = import.meta.env.VITE_SOURCE_URL;
if (repo) Object.assign(document.getElementById('repo'), { href: repo, hidden: false });

/* ---------- offline ---------- */

const BASE = import.meta.env.BASE_URL;
const siteUrl = import.meta.env.VITE_HOME_URL;
if (siteUrl) Object.assign(document.getElementById('home'), { href: siteUrl, hidden: false });

const offline = document.getElementById('offline');
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${BASE}sw.js`);
  // A host without our headers needs one reload, so the service worker can add them.
  if (!crossOriginIsolated && !sessionStorage.getItem('inkfold-reloaded')) {
    const reload = () => {
      sessionStorage.setItem('inkfold-reloaded', '1');
      location.reload();
    };
    if (navigator.serviceWorker.controller) reload();
    else navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
  }
  offline.hidden = false;
  offline.onclick = async () => {
    offline.disabled = true;
    try {
      await navigator.serviceWorker.ready;
      const cache = await caches.open(await (await fetch(`${BASE}version.json`)).json());
      const files = [...(await (await fetch(`${BASE}engines/manifest.json`)).json()), ...(await (await fetch(`${BASE}app-manifest.json`)).json()), 'version.json'];
      for (const [i, name] of files.entries()) {
        const path = new URL(name, new URL(BASE, location.href)).href;
        offline.textContent = `Saving ${i + 1}/${files.length}`;
        if (!(await cache.match(path))) await cache.add(path);
      }
      offline.textContent = 'Ready to use offline';
    } catch (e) {
      console.error(e);
      offline.textContent = 'Saving failed, try again';
      offline.disabled = false;
    }
  };
}
