// Lists the built app files so "save for offline" can cache them all.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { headers } from './headers.mjs';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk('dist').map((p) => relative('dist', p)).filter((p) => !p.startsWith('engines/') && p !== 'sw.js' && p !== 'app-manifest.json');
writeFileSync('dist/app-manifest.json', JSON.stringify(['./', ...files.filter((p) => p !== 'index.html')]));

// Name the offline cache after the build, so an update never mixes old and new files.
const hash = createHash('sha256');
for (const p of walk('dist').filter((p) => !p.endsWith('sw.js')).sort()) hash.update(p).update(readFileSync(p));
const version = `inkfold-${hash.digest('hex').slice(0, 12)}`;
writeFileSync('dist/sw.js', readFileSync('dist/sw.js', 'utf8').replace('inkfold-dev', version).replace('__HEADERS__', JSON.stringify(headers)));
writeFileSync('dist/version.json', JSON.stringify(version));
