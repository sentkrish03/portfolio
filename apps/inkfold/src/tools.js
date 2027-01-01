// The tool catalogue. Adding a tool means adding one entry here.
import { run, officeToPdf, ocr, translate } from './engines.js';

const PDF = '.pdf,application/pdf';
const IMG = '.jpg,.jpeg,.png,.webp,.gif,.bmp,image/*';

const select = (name, label, choices, value) => ({ type: 'select', name, label, choices, value: value ?? choices[0][0] });
const text = (name, label, placeholder = '', value = '') => ({ type: 'text', name, label, placeholder, value });
const number = (name, label, value, min, max) => ({ type: 'number', name, label, value, min, max });
const check = (name, label, value = false) => ({ type: 'checkbox', name, label, value });
const password = (name, label) => ({ type: 'password', name, label });
const color = (name, label, value) => ({ type: 'color', name, label, value });
const pageRange = text('pages', 'Pages (blank for all)', '1-3, 5');
const positions = [['bottom-center', 'Bottom centre'], ['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right'], ['top-center', 'Top centre'], ['top-left', 'Top left'], ['top-right', 'Top right']];

const op = (name) => (files, options) => run(name, files, options);

const tool = (group, id, name, about, spec) => ({ group, id, name, about, accept: PDF, multiple: false, options: [], run: op(id), ...spec });

const catalogue = [
  tool('Organise', 'merge', 'Merge PDF', 'Join several PDFs in the order you choose.', { multiple: true }),
  tool('Organise', 'split', 'Split PDF', 'Break one PDF into several files.', {
    options: [select('mode', 'Split', [['each', 'Every page'], ['every', 'Every N pages'], ['ranges', 'By ranges']]), number('every', 'N', 2, 1), text('ranges', 'Ranges', '1-3, 4-8')],
  }),
  tool('Organise', 'removePages', 'Remove pages', 'Delete the pages you do not need.', { options: [text('pages', 'Pages to remove', '2, 5-7')] }),
  tool('Organise', 'extractPages', 'Extract pages', 'Save chosen pages as a new PDF.', { options: [text('pages', 'Pages to keep', '1-3, 8')] }),
  tool('Organise', 'organize', 'Organise PDF', 'Reorder, rotate, delete and add pages visually.', { editor: 'organize' }),
  tool('Organise', 'scan', 'Scan to PDF', 'Turn camera photos of paper into a PDF.', {
    accept: IMG, multiple: true, capture: true,
    options: [select('enhance', 'Enhance', [['document', 'Black and white document'], ['none', 'Keep colours']]), select('pageSize', 'Page size', [['a4', 'A4'], ['letter', 'US Letter'], ['fit', 'Fit to photo']])],
    run: (files, o) => run('imagesToPdf', files, o),
  }),

  tool('Optimise', 'compress', 'Compress PDF', 'Make files smaller.', {
    multiple: true,
    options: [select('level', 'Level', [['recommended', 'Recommended (150 dpi images)'], ['strong', 'Strong (72 dpi images)'], ['lossless', 'Lossless']])],
  }),
  tool('Optimise', 'repair', 'Repair PDF', 'Recover a damaged or broken file.', { multiple: true }),
  tool('Optimise', 'ocr', 'OCR PDF', 'Make scanned English pages searchable.', {
    multiple: true,
    options: [select('pages', 'Recognise', [['all', 'Only pages without text'], ['force', 'Every page']])],
    run: ocr,
  }),

  tool('Convert to PDF', 'imagesToPdf', 'JPG to PDF', 'Turn JPG, PNG and other images into a PDF.', {
    accept: IMG, multiple: true,
    options: [select('pageSize', 'Page size', [['fit', 'Fit to image'], ['a4', 'A4'], ['letter', 'US Letter']]), number('margin', 'Margin (pt)', 0, 0, 100)],
  }),
  tool('Convert to PDF', 'word', 'Word to PDF', 'DOCX, DOC, ODT and RTF.', { accept: '.docx,.doc,.odt,.rtf', multiple: true, run: (f, o, p) => officeToPdf(f, p) }),
  tool('Convert to PDF', 'powerpoint', 'PowerPoint to PDF', 'PPTX, PPT and ODP.', { accept: '.pptx,.ppt,.odp', multiple: true, run: (f, o, p) => officeToPdf(f, p) }),
  tool('Convert to PDF', 'excel', 'Excel to PDF', 'XLSX, XLS, ODS and CSV.', { accept: '.xlsx,.xls,.ods,.csv', multiple: true, run: (f, o, p) => officeToPdf(f, p) }),
  tool('Convert to PDF', 'html', 'HTML to PDF', 'Convert saved web pages. Remote images are not fetched.', { accept: '.html,.htm', multiple: true, run: (f, o, p) => officeToPdf(f, p) }),

  tool('Convert from PDF', 'pdfToImages', 'PDF to JPG', 'Save each page as an image.', {
    options: [select('format', 'Format', [['jpg', 'JPG'], ['png', 'PNG']]), select('dpi', 'Resolution', [['150', '150 dpi'], ['300', '300 dpi'], ['72', '72 dpi']]), pageRange],
  }),
  tool('Convert from PDF', 'pdfToWord', 'PDF to Word', 'Editable DOCX with text and images.', {}),
  tool('Convert from PDF', 'pdfToPpt', 'PDF to PowerPoint', 'One slide per page.', { options: [select('mode', 'Slides', [['editable', 'Editable text and images'], ['image', 'Exact look (pictures)']])] }),
  tool('Convert from PDF', 'pdfToExcel', 'PDF to Excel', 'Pull tables into spreadsheet columns.', {}),
  tool('Convert from PDF', 'pdfToPdfa', 'PDF to PDF/A', 'Archive format for long-term storage.', {
    multiple: true, options: [select('part', 'Standard', [['2', 'PDF/A-2b'], ['1', 'PDF/A-1b'], ['3', 'PDF/A-3b']])],
  }),
  tool('Convert from PDF', 'pdfToMarkdown', 'PDF to Markdown', 'Plain, structured text.', {}),

  tool('Edit', 'edit', 'Edit PDF', 'Add text, drawings, highlights, boxes and images.', { editor: 'edit' }),
  tool('Edit', 'rotate', 'Rotate PDF', 'Turn pages the right way up.', {
    multiple: true, options: [select('angle', 'Turn', [['90', '90° clockwise'], ['270', '90° anticlockwise'], ['180', '180°']]), pageRange],
  }),
  tool('Edit', 'pageNumbers', 'Page numbers', 'Number your pages.', {
    options: [select('position', 'Position', positions), text('format', 'Format', 'Page {n} of {total}', '{n}'), number('start', 'Start at', 1, 0), number('size', 'Size', 11, 6, 72), color('color', 'Colour', '#000000'), pageRange],
  }),
  tool('Edit', 'watermark', 'Watermark', 'Stamp text or a logo across pages.', {
    options: [
      text('text', 'Text', '', 'CONFIDENTIAL'), { type: 'file', name: 'image', label: 'Or an image', accept: IMG },
      select('position', 'Position', [['middle-center', 'Centre'], ...positions]), number('size', 'Size', 56, 8, 200), number('angle', 'Angle', 45, -90, 90),
      number('opacity', 'Opacity', 0.3, 0.05, 1), color('color', 'Colour', '#c0392b'), pageRange,
    ],
    run: (files, { image, ...options }) => run('watermark', files, options, image),
  }),
  tool('Edit', 'crop', 'Crop PDF', 'Trim margins by dragging a box.', { editor: 'crop', options: [check('allPages', 'Apply to all pages', true)] }),
  tool('Edit', 'forms', 'PDF forms', 'Fill in form fields.', { editor: 'forms', options: [check('flatten', 'Flatten (make answers permanent)')], run: op('fillForm') }),

  tool('Security', 'unlock', 'Unlock PDF', 'Remove a password you know.', { multiple: true, options: [password('password', 'Current password')] }),
  tool('Security', 'protect', 'Protect PDF', 'Encrypt with AES-256.', {
    multiple: true, options: [password('password', 'Password'), password('ownerPassword', 'Owner password (optional)'), check('allowPrint', 'Allow printing', true), check('allowCopy', 'Allow copying', true)],
  }),
  tool('Security', 'sign', 'Sign PDF', 'Draw or type a signature and place it.', { editor: 'sign', run: (f, o) => run('edit', f, { ...o, suffix: 'signed' }) }),
  tool('Security', 'redact', 'Redact PDF', 'Permanently remove sensitive content.', { editor: 'redact', options: [text('search', 'Also redact every match of', 'a name or number')] }),
  tool('Security', 'compare', 'Compare PDF', 'Highlight what changed between two versions.', { multiple: true }),

  tool('Intelligence', 'summarize', 'Summarise PDF', 'Picks out the key sentences.', { options: [number('sentences', 'Sentences', 7, 3, 30)] }),
  tool('Intelligence', 'translate', 'Translate PDF', 'English to other languages, as text.', {
    options: [select('language', 'Into', [['fr', 'French'], ['de', 'German'], ['es', 'Spanish'], ['it', 'Italian'], ['nl', 'Dutch'], ['hi', 'Hindi']])],
    run: translate,
  }),
];

export const tools = catalogue.filter((t) => t.id !== 'translate' || __HAS_MODELS__);
