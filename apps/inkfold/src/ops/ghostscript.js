// Ghostscript (WebAssembly): lossy compression and PDF/A.
import { mupdf, open, save, out, baseName } from '../pdf-core.js';

const BASE = `${import.meta.env.BASE_URL}engines/gs/`;

async function run(input, args, extra = {}) {
  const { default: factory } = await import(/* @vite-ignore */ new URL(`${BASE}gs.js`, self.location.origin).href);
  const log = [];
  const gs = await factory({ locateFile: (f) => BASE + f, print: (l) => log.push(l), printErr: (l) => log.push(l), noInitialRun: true });
  gs.FS.writeFile('/in.pdf', input);
  for (const [path, content] of Object.entries(extra)) gs.FS.writeFile(path, content);
  const code = gs.callMain([...args, '-dBATCH', '-dNOPAUSE', '-dSAFER', '-sOutputFile=/out.pdf', ...Object.keys(extra), '/in.pdf']);
  if (code !== 0) throw new Error(`Ghostscript failed: ${log.slice(-3).join(' ')}`);
  return gs.FS.readFile('/out.pdf');
}

const lossless = (file) => save(open(file), 'garbage=4,compress,compress-images,compress-fonts,objstms');

export async function compress(files, { level = 'recommended' }) {
  const results = [];
  for (const file of files) {
    const candidates = [file.data, lossless(file)];
    if (level !== 'lossless') {
      const preset = level === 'strong' ? '/screen' : '/ebook';
      candidates.push(await run(file.data.slice(), ['-sDEVICE=pdfwrite', `-dPDFSETTINGS=${preset}`, '-dCompatibilityLevel=1.6']));
    }
    const best = candidates.reduce((a, b) => (b.length < a.length ? b : a));
    results.push(out(`${baseName(file.name)}-compressed.pdf`, best));
  }
  return results;
}

export async function pdfToPdfa(files, { part = '2' }) {
  const results = [];
  for (const file of files) {
    open(file); // fail early on encrypted or unreadable input
    const def = `%!
[/_objdef {icc} /type /stream /OBJ pdfmark
[{icc} << /N 3 >> /PUT pdfmark
[{icc} (%rom%iccprofiles/default_rgb.icc) (r) file /PUT pdfmark
[/_objdef {intent} /type /dict /OBJ pdfmark
[{intent} << /Type /OutputIntent /S /GTS_PDFA1 /DestOutputProfile {icc} /OutputConditionIdentifier (sRGB) >> /PUT pdfmark
[{Catalog} << /OutputIntents [ {intent} ] >> /PUT pdfmark
`;
    const data = await run(file.data.slice(), [
      '-sDEVICE=pdfwrite',
      `-dPDFA=${part}`,
      '-dPDFACompatibilityPolicy=1',
      '-sColorConversionStrategy=RGB',
      '-sProcessColorModel=DeviceRGB',
      '--permit-file-read=%rom%iccprofiles/',
    ], { '/pdfa_def.ps': def });
    const check = mupdf.Document.openDocument(data, 'application/pdf').asPDF();
    if (check.getTrailer().get('Root').get('OutputIntents').isNull()) throw new Error('PDF/A conversion did not produce a valid output intent.');
    results.push(out(`${baseName(file.name)}-pdfa.pdf`, data));
  }
  return results;
}
