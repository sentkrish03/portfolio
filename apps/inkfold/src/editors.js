// The visual editors. Each returns { element, options() } where options() feeds the worker.
import { h, pngUrl } from './dom.js';
import { run } from './engines.js';

export async function createEditor(kind, file) {
  if (kind === 'forms') return forms(file);
  const pages = await run('preview', [file], { dpi: 96 });
  return kind === 'organize' ? organize(pages) : overlay(kind, pages);
}

function organize(pages) {
  const order = pages.map((p, page) => ({ page, rotate: 0, url: pngUrl(p.png) }));
  const grid = h('div', { className: 'thumbs' });
  let dragged = null;
  const move = (from, to) => {
    if (to < 0 || to >= order.length) return;
    order.splice(to, 0, ...order.splice(from, 1));
    draw();
  };
  const button = (label, title, onclick) => h('button', { type: 'button', title, 'aria-label': title, onclick }, label);
  function draw() {
    grid.replaceChildren(
      ...order.map((o, i) =>
        h('figure', {
          draggable: true,
          ondragstart: () => (dragged = i),
          ondragover: (e) => e.preventDefault(),
          ondrop: (e) => {
            e.preventDefault();
            if (dragged !== null) move(dragged, i);
            dragged = null;
          },
        },
          h('div', { className: 'thumb' }, o.page < 0 ? h('span', {}, 'Blank') : h('img', { src: o.url, alt: `Page ${o.page + 1}`, style: `transform: rotate(${o.rotate}deg)` })),
          h('figcaption', {}, o.page < 0 ? 'Blank page' : `Page ${o.page + 1}`),
          h('div', { className: 'row' },
            button('←', 'Move earlier', () => move(i, i - 1)),
            button('⟳', 'Rotate', () => ((o.rotate = (o.rotate + 90) % 360), draw())),
            button('✕', 'Delete', () => (order.splice(i, 1), draw())),
            button('→', 'Move later', () => move(i, i + 1)),
          ),
        ),
      ),
    );
  }
  draw();
  const add = h('button', { type: 'button', onclick: () => (order.push({ page: -1, rotate: 0 }), draw()) }, 'Add blank page');
  return { element: h('div', {}, add, grid), options: () => ({ order: order.map(({ page, rotate }) => ({ page, rotate })) }) };
}

function signaturePad(onReady) {
  const canvas = h('canvas', { width: 600, height: 200, className: 'pad', 'aria-label': 'Draw your signature' });
  const ctx = canvas.getContext('2d');
  let drawing = false;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) * canvas.width) / r.width, ((e.clientY - r.top) * canvas.height) / r.height];
  };
  const pen = () => Object.assign(ctx, { lineWidth: 4, lineCap: 'round', lineJoin: 'round', strokeStyle: '#10245c', fillStyle: '#10245c' });
  canvas.onpointerdown = (e) => {
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    pen();
    ctx.beginPath();
    ctx.moveTo(...at(e));
  };
  canvas.onpointermove = (e) => drawing && (ctx.lineTo(...at(e)), ctx.stroke());
  canvas.onpointerup = () => ((drawing = false), publish());

  // Crop to the ink so the signature can be placed tightly.
  async function publish() {
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let [x0, y0, x1, y1] = [width, height, 0, 0];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (data[(y * width + x) * 4 + 3]) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
    if (x1 <= x0 || y1 <= y0) return;
    const trimmed = h('canvas', { width: x1 - x0 + 1, height: y1 - y0 + 1 });
    trimmed.getContext('2d').drawImage(canvas, -x0, -y0);
    onReady(await canvasImage(trimmed));
  }
  const typed = h('input', {
    type: 'text', placeholder: 'or type your name',
    oninput: () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pen();
      ctx.font = 'italic 72px "Snell Roundhand", "Segoe Script", cursive';
      ctx.fillText(typed.value, 20, 125, 560);
      publish();
    },
  });
  const clear = h('button', { type: 'button', onclick: () => (ctx.clearRect(0, 0, canvas.width, canvas.height), (typed.value = '')) }, 'Clear');
  return h('div', { className: 'signature' }, canvas, h('div', { className: 'row' }, typed, clear));
}

async function canvasImage(canvas) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  return { png: new Uint8Array(await blob.arrayBuffer()), ratio: canvas.height / canvas.width };
}

async function fileImage(file) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = h('canvas', { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvasImage(canvas);
}

function overlay(kind, pages) {
  let items = [];
  const modes = { edit: ['text', 'draw', 'highlight', 'rect', 'whiteout', 'image'], sign: ['image'], redact: ['redact'], crop: ['crop'] }[kind];
  let mode = modes[0];
  let image = null;

  const textInput = h('input', { type: 'text', value: 'Your text', 'aria-label': 'Text to add' });
  const sizeInput = h('input', { type: 'number', value: 14, min: 6, max: 96, 'aria-label': 'Text size' });
  const colorInput = h('input', { type: 'color', value: '#111111', 'aria-label': 'Colour' });
  const hint = { edit: 'Choose a tool, then click or drag on a page.', sign: 'Make your signature, then click where it goes. Drag it to move it.', redact: 'Drag boxes over what must disappear.', crop: 'Drag a box around the area to keep.' }[kind];

  const toolbar = h('div', { className: 'toolbar' },
    kind === 'edit' && modes.map((m) =>
      h('button', {
        type: 'button', className: m === mode ? 'on' : '',
        onclick: (e) => {
          mode = m;
          for (const b of e.target.parentNode.querySelectorAll('button')) b.classList.toggle('on', b === e.target);
        },
      }, { text: 'Text', draw: 'Draw', highlight: 'Highlight', rect: 'Box', whiteout: 'White out', image: 'Image' }[m]),
    ),
    kind === 'edit' && [textInput, sizeInput, colorInput, h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Image to add', onchange: async (e) => e.target.files[0] && (image = await fileImage(e.target.files[0])) })],
    h('button', { type: 'button', onclick: () => (items.pop(), drawAll()) }, 'Undo'),
  );

  const layers = [];
  const pct = (v, total) => `${(v / total) * 100}%`;

  function drawPage(i) {
    const { w, h: height } = pages[i];
    const layer = layers[i];
    layer.replaceChildren();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${w} ${height}`);
    layer.append(svg);
    for (const it of items.filter((x) => x.page === i)) {
      if (it.type === 'draw') {
        const line = document.createElementNS(svg.namespaceURI, 'polyline');
        line.setAttribute('points', it.points.join(' '));
        line.setAttribute('stroke', it.color);
        svg.append(line);
        continue;
      }
      const el = h('div', { className: `item ${it.type}` });
      Object.assign(el.style, { left: pct(it.x, w), top: pct(it.y, height) });
      if (it.type === 'text') {
        el.textContent = it.text;
        Object.assign(el.style, { color: it.color, fontSize: `${(it.size / w) * 100}cqw` });
      } else Object.assign(el.style, { width: pct(it.w, w), height: pct(it.h, height) });
      if (it.type === 'rect') el.style.borderColor = it.color;
      if (it.type === 'image') el.append(h('img', { src: it.url, alt: 'Placed image', draggable: false }));
      el.onpointerdown = (e) => {
        e.stopPropagation();
        const scale = w / layer.clientWidth;
        const start = { x: e.clientX, y: e.clientY, ix: it.x, iy: it.y };
        el.setPointerCapture(e.pointerId);
        el.onpointermove = (m) => {
          it.x = start.ix + (m.clientX - start.x) * scale;
          it.y = start.iy + (m.clientY - start.y) * scale;
          Object.assign(el.style, { left: pct(it.x, w), top: pct(it.y, height) });
        };
        el.onpointerup = () => (el.onpointermove = null);
      };
      layer.append(el);
    }
  }
  const drawAll = () => pages.forEach((_, i) => drawPage(i));

  function start(e, i) {
    const layer = layers[i];
    const { w, h: height } = pages[i];
    const point = (ev) => {
      const r = layer.getBoundingClientRect();
      const clamp = (v, max) => Math.max(0, Math.min(max, v));
      return [clamp(((ev.clientX - r.left) / r.width) * w, w), clamp(((ev.clientY - r.top) / r.height) * height, height)];
    };
    const [x, y] = point(e);
    if (mode === 'text') {
      if (textInput.value) items.push({ page: i, type: 'text', x, y, text: textInput.value, size: Number(sizeInput.value), color: colorInput.value });
      return drawPage(i);
    }
    if (mode === 'image') {
      if (!image) return alert(kind === 'sign' ? 'Draw or type your signature first.' : 'Choose an image file first.');
      const iw = Math.min(160, w * 0.5);
      items.push({ page: i, type: 'image', x: x - iw / 2, y: y - (iw * image.ratio) / 2, w: iw, h: iw * image.ratio, png: image.png, url: pngUrl(image.png) });
      return drawPage(i);
    }
    if (mode === 'crop') {
      items = [];
      drawAll();
    }
    const item = mode === 'draw' ? { page: i, type: 'draw', points: [[x, y]], color: colorInput.value } : { page: i, type: mode, x, y, w: 0, h: 0, color: colorInput.value };
    items.push(item);
    layer.setPointerCapture(e.pointerId);
    layer.onpointermove = (m) => {
      const [mx, my] = point(m);
      if (item.points) item.points.push([mx, my]);
      else Object.assign(item, { x: Math.min(x, mx), y: Math.min(y, my), w: Math.abs(mx - x), h: Math.abs(my - y) });
      drawPage(i);
    };
    layer.onpointerup = layer.onpointercancel = () => {
      layer.onpointermove = null;
      if (item.points ? item.points.length < 2 : item.w < 3 || item.h < 3) items.splice(items.indexOf(item), 1);
      drawPage(i);
    };
  }

  const sheets = pages.map((p, i) => {
    const layer = h('div', { className: 'layer', onpointerdown: (e) => start(e, i) });
    layers.push(layer);
    return h('div', { className: 'sheet', style: `max-width:${Math.round(p.w * 1.33)}px` }, h('img', { src: pngUrl(p.png), alt: `Page ${i + 1}`, draggable: false }), layer);
  });

  return {
    element: h('div', {}, h('p', { className: 'hint' }, hint), kind === 'sign' && signaturePad((img) => (image = img)), toolbar, ...sheets),
    options: () => ({ items: items.map(({ url, ...it }) => it) }),
  };
}

async function forms(file) {
  const fields = await run('formFields', [file]);
  const inputs = fields.map((f) => {
    if (f.type === 'checkbox' || f.type === 'radiobutton') return h('input', { type: 'checkbox', checked: f.value !== 'Off' && f.value !== '' });
    if (f.options) return h('select', {}, f.options.map((o) => h('option', { value: o, selected: o === f.value }, o)));
    return h('input', { type: 'text', value: f.value });
  });
  const current = (i) => (inputs[i].type === 'checkbox' ? inputs[i].checked : inputs[i].value);
  const initial = inputs.map((_, i) => current(i));
  return {
    element: fields.length
      ? h('div', { className: 'fields' }, fields.map((f, i) => h('label', {}, h('span', {}, `${f.name || 'Field'} (page ${f.page + 1})`), inputs[i])))
      : h('p', { className: 'hint' }, 'This PDF has no fillable fields. Use Edit PDF to type on top of it.'),
    options: () => ({ values: fields.flatMap((f, i) => (current(i) === initial[i] ? [] : [{ page: f.page, index: f.index, value: current(i) }])) }),
  };
}
