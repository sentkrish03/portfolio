// Publishes the licences and this app's own source next to the app (AGPL section 13).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

const out = 'public/legal';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'LICENSE.txt'), readFileSync('LICENSE'));
writeFileSync(join(out, 'notices.txt'), readFileSync('THIRD_PARTY_NOTICES.md'));

// Licence texts of runtime packages. Packages only used under Node never reach the browser.
const nodeOnly = /node_modules\/(@img\/|sharp$|onnxruntime-node$|global-agent$)/;
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const entries = new Map();
for (const [dir, info] of Object.entries(lock.packages)) {
  if (!dir || info.dev || nodeOnly.test(dir) || !existsSync(join(dir, 'package.json'))) continue;
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const texts = readdirSync(dir)
    .filter((f) => /^(licen[sc]e|copying|notice|third)/i.test(f) && statSync(join(dir, f)).isFile())
    .map((f) => readFileSync(join(dir, f), 'utf8').trim());
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name;
  const fallback = `No licence file in the package. Declared licence: ${pkg.license ?? 'not declared'}.${author ? ` Author: ${author}.` : ''}`;
  entries.set(`${pkg.name} ${pkg.version} (${pkg.license ?? 'see text'})`, texts.join('\n\n') || fallback);
}
writeFileSync(join(out, 'licenses.txt'), [...entries].sort().map(([name, text]) => `${'='.repeat(72)}\n${name}\n\n${text}`).join('\n\n') + '\n');

// Only these paths go into the source download, so local files such as .env can never slip in.
const include = ['.gitignore', 'LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md', 'index.html', 'package.json', 'package-lock.json', 'server.mjs', 'vite.config.js', 'scripts', 'src', 'test', 'public'];
const skip = /^public\/(engines|models|legal)$|(^|\/)\.DS_Store$/;
const files = {};
const add = (path) => {
  if (skip.test(path)) return;
  if (statSync(path).isDirectory()) for (const name of readdirSync(path)) add(`${path}/${name}`);
  else files[`inkfold/${path}`] = readFileSync(path);
};
include.forEach(add);
writeFileSync(join(out, 'source.zip'), zipSync(files));
console.log(`Licences for ${entries.size} packages and ${Object.keys(files).length} source files written to ${out}`);
