// Tiny static server for the built app, bound to this machine only.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { headers } from './scripts/headers.mjs';

const root = resolve('dist');
const port = Number(process.env.PORT || 4173);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.zip': 'application/zip' };

createServer((req, res) => {
  let file;
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    file = join(root, path === '/' ? 'index.html' : path);
    if (!file.startsWith(root + sep) || !statSync(file).isFile()) throw new Error();
  } catch {
    res.writeHead(404, headers).end('Not found');
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Content-Length': statSync(file).size });
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`Inkfold on http://localhost:${port}`));
