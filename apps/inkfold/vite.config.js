import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import { headers } from './scripts/headers.mjs';

// The dev server's hot reload needs a websocket and inline module preamble; the built app gets the strict policy.
const dev = { ...headers, 'Content-Security-Policy': headers['Content-Security-Policy'].replace("connect-src 'self'", "connect-src 'self' ws://localhost:*") };

// Same policy as the server headers, written into the page for hosts that cannot send headers.
const csp = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: headers['Content-Security-Policy'] }, injectTo: 'head-prepend' }],
};

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  define: { __HAS_MODELS__: JSON.stringify(existsSync('public/models')) },
  plugins: [csp],
  server: { port: 5173, headers: dev },
  preview: { port: 4173, headers },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['mupdf'] },
  build: { target: 'esnext', chunkSizeWarningLimit: 4000 },
});
