// Data model, starter templates and helpers for the JDE Layout Designer.
// Everything here is plain data so a design can be saved, exported and imported as JSON.

export const COL = 10;      // one form "column" is 10px wide
export const ROW = 30;      // one form row is 30px tall
export const PADX = 24;     // left padding inside the form body
export const FONT = 'Segoe UI, Arial, Helvetica, sans-serif';

export const ELEMENT_TYPES = [
  ['edit', 'Edit control'], ['date', 'Date'], ['dropdown', 'Drop-down'], ['checkbox', 'Check box'],
  ['radio', 'Radio button'], ['static', 'Static text'], ['button', 'Push button'], ['group', 'Group box'],
];

const el = (o) => ({
  type: 'edit', label: '', alias: '', x: 0, y: 0, lw: 14, w: 14, h: 4,
  req: false, ro: false, va: false, value: '', checked: false, bold: false, ...o,
});
export const GRID_TOOLS = [['customize', 'Customize Grid'], ['export', 'Export'], ['import', 'Import']];
const G = (columns, o = {}) => ({ on: true, x: 0, y: 0, rows: 5, qbe: false, rowHeaders: true, footer: false, tools: ['customize', 'export', 'import'], columns, ...o });
const C = (title, w, align = 'left', sample = '') => ({ title, w, align, sample });

export const NAV_DEF = { fav: ['Manage Favorites', 'E1 Menu', 'Sample Menu'], apps: ['Home', '@form', 'Another Application'], rep: ['View Job Status', 'Sample report', 'Sample report'] };
export const TOOLBAR_PRESETS = ['OK', 'Cancel', 'Select', 'Find', 'Add', 'Copy', 'Delete', 'Close', 'Save', 'Next', 'Previous', 'Refresh'];

const ADDR_COLS = [C('Address Number', 13, 'right', '10#'), C('Alpha Name', 30, 'left', 'Customer Name #'), C('Search Type', 12, 'left', 'C'), C('City', 18, 'left', 'Montreal'), C('Phone Number', 15, 'left', '514-555-01#')];

export const FORM_TYPES = {
  'Find/Browse': {
    desc: 'Search with filter fields above a grid of results. The standard "Work With" form.',
    title: 'Work With Addresses', cols: 90,
    toolbar: ['Select', 'Find', 'Add', 'Delete', 'Close'],
    formExit: ['Address Book Revision', 'Related Addresses', 'Who\u2019s Who', '-', 'Reports'],
    rowExit: ['Revisions', 'Details', 'Attachments'],
    elements: [
      el({ id: 'e1', label: 'Address Number', alias: 'AN8', x: 0, y: 0, w: 12, va: true }),
      el({ id: 'e2', label: 'Alpha Name', alias: 'ALPH', x: 0, y: 1, w: 30 }),
      el({ id: 'e3', type: 'dropdown', label: 'Search Type', x: 46, y: 0, w: 14, value: 'Customer' }),
      el({ id: 'e4', label: 'Business Unit', alias: 'MCU', x: 46, y: 1, w: 12, va: true }),
    ],
    grid: G(ADDR_COLS, { y: 3, qbe: true, rows: 5, footer: true }),
  },
  'Fix/Inspect': {
    desc: 'Inspect or change one record. Fields only, no grid.',
    title: 'Address Book Revision', cols: 90,
    toolbar: ['OK', 'Cancel'],
    formExit: ['Related Addresses', 'Who\u2019s Who', 'Contact Information'],
    rowExit: [],
    elements: [
      el({ id: 'e1', type: 'group', label: 'General', x: 0, y: 0, w: 88, h: 5 }),
      el({ id: 'e2', label: 'Address Number', alias: 'AN8', x: 2, y: 1, w: 12, ro: true, value: '1001' }),
      el({ id: 'e3', label: 'Alpha Name', alias: 'ALPH', x: 2, y: 2, w: 36, req: true, value: 'Acme Distribution Ltd' }),
      el({ id: 'e4', type: 'dropdown', label: 'Search Type', x: 46, y: 1, w: 14, value: 'Customer' }),
      el({ id: 'e5', type: 'date', label: 'Effective Date', x: 46, y: 2, w: 12, value: '01/15/2026' }),
      el({ id: 'e6', type: 'checkbox', label: 'Active', x: 2, y: 3, w: 12, checked: true }),
      el({ id: 'e7', type: 'group', label: 'Mailing', x: 0, y: 5, w: 88, h: 4 }),
      el({ id: 'e8', label: 'Address Line 1', alias: 'ADD1', x: 2, y: 6, w: 36, value: '100 Main Street' }),
      el({ id: 'e9', label: 'City', alias: 'CTY1', x: 46, y: 6, w: 20, value: 'Montreal' }),
      el({ id: 'e10', label: 'Country', alias: 'CTR', x: 2, y: 7, w: 8, va: true, value: 'CA' }),
    ],
    grid: null,
  },
  'Header Detail': {
    desc: 'Header fields above a grid of detail rows, such as an order with its lines.',
    title: 'Sales Order Entry', cols: 90,
    toolbar: ['OK', 'Cancel'],
    formExit: ['Order Header', 'Customer Information', 'Order Totals'],
    rowExit: ['Line Details', 'Item Availability', 'Delete Line'],
    elements: [
      el({ id: 'e1', label: 'Order Number', alias: 'DOCO', x: 0, y: 0, w: 12, ro: true, value: '5001234' }),
      el({ id: 'e2', label: 'Sold To', alias: 'AN8', x: 0, y: 1, w: 12, va: true, req: true, value: '1001' }),
      el({ id: 'e3', type: 'date', label: 'Order Date', x: 46, y: 0, w: 12, value: '01/15/2026' }),
      el({ id: 'e4', type: 'dropdown', label: 'Order Type', x: 46, y: 1, w: 12, value: 'SO' }),
    ],
    grid: G([C('Line', 8, 'right', '#'), C('Item Number', 16, 'left', 'ITEM-10#'), C('Description', 28, 'left', 'Item description #'), C('Quantity', 12, 'right', '10'), C('Unit Price', 12, 'right', '25.00'), C('Amount', 14, 'right', '250.00')], { y: 3, rows: 5 }),
  },
  'Headerless Detail': {
    desc: 'A grid with no header fields. Used to enter or review many rows.',
    title: 'Item Cross Reference', cols: 90,
    toolbar: ['OK', 'Cancel'],
    formExit: ['Item Master'],
    rowExit: ['Details'],
    elements: [],
    grid: G([C('Item Number', 18, 'left', 'ITEM-10#'), C('Cross Ref Type', 14, 'left', 'CU'), C('Cross Reference', 24, 'left', 'XREF-#'), C('Description', 30, 'left', 'Item description #')], { y: 0, rows: 8 }),
  },
  'Search & Select': {
    desc: 'A pop-up used to find and pick a value for another field.',
    title: 'Business Unit Search', cols: 70,
    toolbar: ['Select', 'Find', 'Close'],
    formExit: [],
    rowExit: [],
    elements: [
      el({ id: 'e1', label: 'Business Unit', alias: 'MCU', x: 0, y: 0, w: 14 }),
      el({ id: 'e2', label: 'Description', alias: 'DL01', x: 0, y: 1, w: 30 }),
    ],
    grid: G([C('Business Unit', 14, 'left', 'M30#'), C('Description', 30, 'left', 'Branch plant #'), C('Company', 10, 'left', '00001')], { y: 3, qbe: true, rows: 6, footer: true }),
  },
  'Parameter': {
    desc: 'Asks for values before a report or process runs.',
    title: 'Report Parameters', cols: 60,
    toolbar: ['OK', 'Cancel'],
    formExit: [],
    rowExit: [],
    elements: [
      el({ id: 'e1', label: 'Business Unit', alias: 'MCU', x: 0, y: 0, w: 14, va: true, value: 'M30' }),
      el({ id: 'e2', type: 'date', label: 'From Date', x: 0, y: 1, w: 12, value: '01/01/2026' }),
      el({ id: 'e3', type: 'date', label: 'Through Date', x: 0, y: 2, w: 12, value: '01/31/2026' }),
      el({ id: 'e4', type: 'checkbox', label: 'Include inactive records', x: 14, y: 3, w: 30 }),
    ],
    grid: null,
  },
  'Message': {
    desc: 'A small confirmation or warning box with buttons.',
    title: 'Confirm', cols: 46,
    toolbar: [],
    formExit: [],
    rowExit: [],
    elements: [
      el({ id: 'e1', type: 'static', label: 'Do you want to continue with this change?', x: 0, y: 0, w: 44 }),
      el({ id: 'e2', type: 'static', label: 'The record will be updated for all companies.', x: 0, y: 1, w: 44 }),
      el({ id: 'e3', type: 'button', label: 'OK', x: 24, y: 3, w: 9 }),
      el({ id: 'e4', type: 'button', label: 'Cancel', x: 34, y: 3, w: 9 }),
    ],
    grid: null,
  },
  'Power Browse': {
    desc: 'A Find/Browse form with a wider grid, more columns and Copy.',
    title: 'Work With Customers', cols: 90,
    toolbar: ['Select', 'Find', 'Add', 'Copy', 'Delete', 'Close'],
    formExit: ['Customer Master', 'Customer Ledger Inquiry', 'Credit Information'],
    rowExit: ['Revisions', 'Ledger', 'Notes'],
    elements: [
      el({ id: 'e1', label: 'Customer', alias: 'AN8', x: 0, y: 0, w: 12, va: true }),
      el({ id: 'e2', type: 'checkbox', label: 'Active only', x: 46, y: 0, w: 20, checked: true }),
    ],
    grid: G([C('Customer', 12, 'right', '10#'), C('Name', 26, 'left', 'Customer Name #'), C('Credit Limit', 14, 'right', '50,000'), C('Terms', 8, 'left', 'N30'), C('Currency', 10, 'left', 'CAD'), C('Status', 10, 'left', 'Active')], { y: 2, qbe: true, rows: 6, footer: true }),
  },
  'Power Edit': {
    desc: 'An editable grid with header fields, used to maintain many records at once.',
    title: 'Price Maintenance', cols: 90,
    toolbar: ['OK', 'Cancel'],
    formExit: ['Price Group', 'Adjustment Schedule'],
    rowExit: ['Details', 'Delete Row'],
    elements: [
      el({ id: 'e1', label: 'Price Group', alias: 'PRGR', x: 0, y: 0, w: 12, va: true }),
      el({ id: 'e2', type: 'date', label: 'Effective Date', x: 46, y: 0, w: 12, value: '01/15/2026' }),
    ],
    grid: G([C('Item Number', 16, 'left', 'ITEM-10#'), C('Description', 28, 'left', 'Item description #'), C('UOM', 6, 'left', 'EA'), C('Unit Price', 14, 'right', '25.00'), C('Expires', 12, 'left', '12/31/2026')], { y: 2, rows: 6 }),
  },
};

export const FORM_TYPE_NAMES = Object.keys(FORM_TYPES);

const clone = (o) => JSON.parse(JSON.stringify(o));

export function newForm(type = 'Find/Browse', keep = {}) {
  const t = clone(FORM_TYPES[type] || FORM_TYPES['Find/Browse']);
  return {
    kind: 'form', formType: type, title: t.title, formId: 'W01012A', appId: 'P01012',
    minRows: 0, userName: 'JDE', env: '[PD920]', navFav: [...NAV_DEF.fav], navApps: [...NAV_DEF.apps], navRep: [...NAV_DEF.rep], v: 2, showId: true, showMenus: false, shell: true, theme: 'modern', cols: t.cols, toolbar: t.toolbar, formExit: t.formExit, rowExit: t.rowExit,
    elements: t.elements, grid: t.grid, nid: 100, ...keep,
  };
}

/* ---------- reports ---------- */

export const PAPER = { letter: [8.5, 11], a4: [8.27, 11.69], legal: [8.5, 14] };
export const SECTION_TYPES = [
  ['reportHeader', 'Report Header', '#ede7f6', '#7e57c2'],
  ['pageHeader', 'Page Header', '#e3f2fd', '#1e88e5'],
  ['groupHeader', 'Group Header', '#e8f5e9', '#43a047'],
  ['detail', 'Detail', '#fffde7', '#f9a825'],
  ['groupFooter', 'Group Footer', '#fff3e0', '#fb8c00'],
  ['reportFooter', 'Report Footer', '#fce4ec', '#d81b60'],
  ['pageFooter', 'Page Footer', '#eceff1', '#607d8b'],
];
export const SECTION_INFO = Object.fromEntries(SECTION_TYPES.map(([id, name, bg, fg]) => [id, { name, bg, fg }]));
export const VARS = [['page', 'Page number'], ['date', 'Run date'], ['time', 'Run time'], ['user', 'User ID'], ['title', 'Report title'], ['pagexofy', 'Page x of y']];
export const ROWH = 16;
export const MARGIN = 48;

const r = (o) => ({ type: 'text', label: '', alias: '', x: 0, y: 0, w: 10, h: 1, align: 'left', bold: false, sample: '', var: 'page', link: '', ...o });
const S = (type, rows, on, elements = []) => ({ id: type, type, rows, on, elements });

function listing() {
  const head = (id, label, x, w, align = 'left') => r({ id: 'h' + id, label, x, y: 2, w, bold: true, align, link: 'c' + id });
  const data = (id, alias, x, w, sample, align = 'left') => r({ id: 'd' + id, type: 'data', alias, x, y: 0, w, sample, align, link: 'c' + id });
  return [
    S('reportHeader', 3, false),
    S('pageHeader', 4, true, [
      r({ id: 'p1', label: 'R01401', x: 0, y: 0, w: 10, bold: true }),
      r({ id: 'p2', type: 'var', var: 'title', x: 20, y: 0, w: 50, align: 'center', bold: true }),
      r({ id: 'p3', type: 'var', var: 'page', x: 76, y: 0, w: 14, align: 'right' }),
      r({ id: 'p4', type: 'var', var: 'date', x: 0, y: 1, w: 12 }),
      head(1, 'Address No', 0, 10, 'right'), head(2, 'Name', 12, 30), head(3, 'City', 44, 20), head(4, 'State', 66, 6), head(5, 'Phone', 74, 14),
      r({ id: 'p5', type: 'line', x: 0, y: 3, w: 90 }),
    ]),
    S('groupHeader', 2, false),
    S('detail', 1, true, [
      data(1, 'AN8', 0, 10, '10#', 'right'), data(2, 'ALPH', 12, 30, 'Customer Name #'), data(3, 'CTY1', 44, 20, 'Montreal'), data(4, 'ADDS', 66, 6, 'QC'), data(5, 'PH1', 74, 14, '514-555-01#'),
    ]),
    S('groupFooter', 2, false),
    S('reportFooter', 2, false),
    S('pageFooter', 2, true, [
      r({ id: 'f1', label: 'JD Edwards EnterpriseOne', x: 0, y: 1, w: 30 }),
      r({ id: 'f2', type: 'var', var: 'pagexofy', x: 76, y: 1, w: 14, align: 'right' }),
    ]),
  ];
}

function control() {
  const head = (id, label, x, w, align = 'left') => r({ id: 'h' + id, label, x, y: 2, w, bold: true, align, link: 'c' + id });
  const data = (id, alias, x, w, sample, align = 'left') => r({ id: 'd' + id, type: 'data', alias, x, y: 0, w, sample, align, link: 'c' + id });
  return [
    S('reportHeader', 3, false),
    S('pageHeader', 4, true, [
      r({ id: 'p1', label: 'R42810', x: 0, y: 0, w: 10, bold: true }),
      r({ id: 'p2', type: 'var', var: 'title', x: 20, y: 0, w: 50, align: 'center', bold: true }),
      r({ id: 'p3', type: 'var', var: 'page', x: 76, y: 0, w: 14, align: 'right' }),
      head(1, 'Order No', 2, 10, 'right'), head(2, 'Order Date', 14, 12), head(3, 'Description', 28, 30), head(4, 'Amount', 74, 14, 'right'),
      r({ id: 'p5', type: 'line', x: 0, y: 3, w: 90 }),
    ]),
    S('groupHeader', 2, true, [
      r({ id: 'g1', label: 'Customer:', x: 0, y: 0, w: 10, bold: true }),
      r({ id: 'g2', type: 'data', alias: 'AN8', x: 11, y: 0, w: 10, sample: '1001' }),
      r({ id: 'g3', type: 'data', alias: 'ALPH', x: 23, y: 0, w: 30, sample: 'Acme Distribution Ltd' }),
    ]),
    S('detail', 1, true, [
      data(1, 'DOCO', 2, 10, '50012#', 'right'), data(2, 'TRDJ', 14, 12, '01/1#/2026'), data(3, 'DSC1', 28, 30, 'Item description #'), data(4, 'AEXP', 74, 14, '1,250.00', 'right'),
    ]),
    S('groupFooter', 2, true, [
      r({ id: 'k1', label: 'Customer total', x: 50, y: 0, w: 22, bold: true, align: 'right' }),
      r({ id: 'k2', type: 'data', alias: 'AEXP', x: 74, y: 0, w: 14, align: 'right', bold: true, sample: '3,750.00' }),
    ]),
    S('reportFooter', 2, true, [
      r({ id: 'l1', label: 'Grand total', x: 50, y: 0, w: 22, bold: true, align: 'right' }),
      r({ id: 'l2', type: 'data', alias: 'AEXP', x: 74, y: 0, w: 14, align: 'right', bold: true, sample: '18,420.00' }),
    ]),
    S('pageFooter', 2, true, [
      r({ id: 'f1', label: 'JD Edwards EnterpriseOne', x: 0, y: 1, w: 30 }),
      r({ id: 'f2', type: 'var', var: 'pagexofy', x: 76, y: 1, w: 14, align: 'right' }),
    ]),
  ];
}

function blank() {
  return [
    S('reportHeader', 3, false),
    S('pageHeader', 3, true, [r({ id: 'p1', type: 'var', var: 'title', x: 20, y: 0, w: 50, align: 'center', bold: true })]),
    S('groupHeader', 2, false),
    S('detail', 1, true),
    S('groupFooter', 2, false),
    S('reportFooter', 2, false),
    S('pageFooter', 2, true),
  ];
}

export const REPORT_TEMPLATES = {
  'Columnar listing': { title: 'Address Book Listing', id: 'R01401', build: listing },
  'Control break with totals': { title: 'Sales Orders by Customer', id: 'R42810', build: control },
  'Blank report': { title: 'New Report', id: 'R55001', build: blank },
};
export const REPORT_TEMPLATE_NAMES = Object.keys(REPORT_TEMPLATES);

export function newReport(tpl = 'Columnar listing', keep = {}) {
  const t = REPORT_TEMPLATES[tpl] || REPORT_TEMPLATES['Columnar listing'];
  return {
    kind: 'report', template: tpl, title: t.title, reportId: t.id, version: 'XJDE0001',
    paper: 'letter', orient: 'portrait', cpi: 12, sampleRows: 3, nid: 100, sections: t.build(), ...keep,
  };
}

/* ---------- element helpers (work on both kinds of design) ---------- */

export function allElements(doc) {
  if (doc.kind === 'form') return doc.elements;
  return doc.sections.flatMap((s) => s.elements.map((e) => ({ ...e, section: s.id })));
}
export function findEl(doc, id) { return allElements(doc).find((e) => e.id === id) || null; }

export function patchEl(doc, id, patch) {
  if (doc.kind === 'form') {
    if (id === 'grid') return { ...doc, grid: { ...doc.grid, ...patch } };
    return { ...doc, elements: doc.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
  }
  const cur = findEl(doc, id);
  const link = cur && cur.link;
  const sync = ['x', 'w', 'align'].filter((k) => k in patch);
  return {
    ...doc,
    sections: doc.sections.map((s) => ({
      ...s,
      elements: s.elements.map((e) => {
        if (e.id === id) return { ...e, ...patch };
        if (link && e.link === link && sync.length) { const p = {}; sync.forEach((k) => { p[k] = patch[k]; }); return { ...e, ...p }; }
        return e;
      }),
    })),
  };
}

export function removeEl(doc, id) {
  if (doc.kind === 'form') return { ...doc, elements: doc.elements.filter((e) => e.id !== id) };
  return { ...doc, sections: doc.sections.map((s) => ({ ...s, elements: s.elements.filter((e) => e.id !== id) })) };
}

export function moveToSection(doc, id, secId) {
  const cur = findEl(doc, id);
  if (!cur) return doc;
  const { section, ...rest } = cur;
  return {
    ...doc,
    sections: doc.sections.map((s) => {
      const without = s.elements.filter((e) => e.id !== id);
      return s.id === secId ? { ...s, elements: [...without, { ...rest, y: Math.min(rest.y, Math.max(0, s.rows - 1)) }] } : { ...s, elements: without };
    }),
  };
}

/* ---------- geometry shared by canvases and the editor ---------- */

export function gridHeight(g) { return ((g.tools && g.tools.length) ? 28 : 0) + 30 + (g.qbe ? 30 : 0) + g.rows * 28 + (g.footer ? 26 : 0); }
export function gridWidth(g) { return (g.rowHeaders ? 30 : 0) + g.columns.reduce((a, c) => a + c.w, 0) * COL; }

export function pageMetrics(doc) {
  const [pw, ph] = PAPER[doc.paper] || PAPER.letter;
  const land = doc.orient === 'landscape';
  const pageW = Math.round((land ? ph : pw) * 96);
  const pageH = Math.round((land ? pw : ph) * 96);
  const cell = 96 / doc.cpi;
  const cols = Math.floor((pageW - 2 * MARGIN) / cell);
  return { pageW, pageH, cell, cols };
}

/* ---------- reading untrusted input (imported files) ---------- */

const num = (v, min, max, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
const str = (v, m = 120) => (typeof v === 'string' ? v.slice(0, m) : '');
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const strList = (v) => list(v, 30).map((s) => str(s, 60)).filter((s) => s !== '');

export function normalize(d) {
  if (!d || typeof d !== 'object') throw new Error('This file is not a layout design.');
  if (d.kind === 'form') {
    const types = ELEMENT_TYPES.map((t) => t[0]);
    const elements = list(d.elements, 300).filter((e) => e && typeof e === 'object').map((e, i) => ({
      type: oneOf(e.type, types, 'edit'), id: 'e' + (i + 1), label: str(e.label), alias: str(e.alias, 20), value: str(e.value),
      x: num(e.x, 0, 200, 0), y: num(e.y, 0, 200, 0), lw: num(e.lw, 0, 60, 14), w: num(e.w, 1, 120, 14), h: num(e.h, 1, 60, 4),
      req: !!e.req, ro: !!e.ro, va: !!e.va, checked: !!e.checked, bold: !!e.bold,
    }));
    let grid = null;
    if (d.grid && typeof d.grid === 'object') {
      const columns = list(d.grid.columns, 40).filter((c) => c && typeof c === 'object').map((c) => ({
        title: str(c.title, 60), w: num(c.w, 2, 80, 12), align: oneOf(c.align, ['left', 'right', 'center'], 'left'), sample: str(c.sample, 60),
      }));
      grid = { on: d.grid.on !== false, x: num(d.grid.x, 0, 200, 0), y: num(d.grid.y, 0, 200, 0), rows: num(d.grid.rows, 1, 30, 5), qbe: !!d.grid.qbe, rowHeaders: d.grid.rowHeaders !== false, footer: !!d.grid.footer, tools: list(d.grid.tools, 3).filter((x) => ['customize', 'export', 'import'].includes(x)), columns: columns.length ? columns : [C('Column', 14)] };
    }
    return {
      kind: 'form', formType: oneOf(d.formType, FORM_TYPE_NAMES, 'Find/Browse'), title: str(d.title), formId: str(d.formId, 30), appId: str(d.appId, 30),
      showId: d.showId !== false, minRows: num(d.minRows, 0, 80, 0), userName: (str(d.userName, 40) === 'User Name' ? '' : str(d.userName, 40)) || 'JDE', env: typeof d.env === 'string' && d.env !== '[ENVIRONMENT]' ? str(d.env, 30) : '[PD920]', navFav: Array.isArray(d.navFav) ? strList(d.navFav).slice(0, 10) : [...NAV_DEF.fav], navApps: Array.isArray(d.navApps) ? strList(d.navApps).slice(0, 10) : [...NAV_DEF.apps], navRep: Array.isArray(d.navRep) ? strList(d.navRep).slice(0, 10) : [...NAV_DEF.rep], v: 2, showMenus: d.v === 2 ? d.showMenus !== false : false, shell: d.shell !== false, theme: oneOf(d.theme, ['modern', 'redwood', 'classic'], 'modern'), cols: num(d.cols, 30, 120, 90),
      toolbar: strList(d.toolbar), formExit: strList(d.formExit), rowExit: strList(d.rowExit), elements, grid, nid: elements.length + 1,
    };
  }
  if (d.kind === 'report') {
    const types = ['text', 'data', 'var', 'line', 'box'];
    let n = 0;
    const sections = SECTION_TYPES.map(([id]) => {
      const s = list(d.sections, 20).find((x) => x && x.id === id) || {};
      return {
        id, type: id, rows: num(s.rows, 1, 40, 2), on: s.on === true,
        elements: list(s.elements, 200).filter((e) => e && typeof e === 'object').map((e) => ({
          id: 'r' + (++n), type: oneOf(e.type, types, 'text'), label: str(e.label), alias: str(e.alias, 20), sample: str(e.sample, 60),
          x: num(e.x, 0, 300, 0), y: num(e.y, 0, 40, 0), w: num(e.w, 1, 300, 10), h: num(e.h, 1, 40, 1),
          align: oneOf(e.align, ['left', 'right', 'center'], 'left'), bold: !!e.bold, var: oneOf(e.var, VARS.map((v) => v[0]), 'page'), link: str(e.link, 20),
        })),
      };
    });
    return {
      kind: 'report', template: str(d.template, 40), title: str(d.title), reportId: str(d.reportId, 30), version: str(d.version, 30),
      paper: oneOf(d.paper, Object.keys(PAPER), 'letter'), orient: oneOf(d.orient, ['portrait', 'landscape'], 'portrait'),
      cpi: oneOf(Number(d.cpi), [10, 12, 15], 12), sampleRows: num(d.sampleRows, 1, 20, 3), nid: n + 1, sections,
    };
  }
  throw new Error('This file is not a JDE layout design.');
}
