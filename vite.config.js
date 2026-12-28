import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import content from './plugins/content.js';

const root = path.dirname(fileURLToPath(import.meta.url));

// Every page is its own small app (its own index.html + entry). Tools are found automatically:
// any folder tools/<name>/ that has an index.html is built.
const input = {
  home: path.join(root, 'index.html'),
  tools: path.join(root, 'tools/index.html'),
  reading: path.join(root, 'reading/index.html'),
  about: path.join(root, 'about/index.html'),
  insights: path.join(root, 'insights/index.html'),
  contact: path.join(root, 'contact/index.html'),
  privacy: path.join(root, 'privacy/index.html'),
  admin: path.join(root, 'admin/index.html'),
  post: path.join(root, 'post.html'),
  notfound: path.join(root, '404.html'),
};
for (const d of fs.readdirSync(path.join(root, 'tools'), { withFileTypes: true })) {
  const page = path.join(root, 'tools', d.name, 'index.html');
  if (d.isDirectory() && fs.existsSync(page)) input['tool-' + d.name] = page;
}

export default defineConfig({
  plugins: [react(), content()],
  build: { rollupOptions: { input } },
});
