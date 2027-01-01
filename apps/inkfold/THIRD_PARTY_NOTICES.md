# Third-party notices

Inkfold is Copyright (C) 2026 Inkfold contributors, licensed under the GNU Affero General Public License,
version 3 or later (see `LICENSE`). It comes with no warranty.

It ships the following engines, each under its own licence.

| Component | Version | Licence | Corresponding source |
|---|---|---|---|
| MuPDF (`mupdf`), Copyright Artifex Software | 1.28.6 | AGPL-3.0-or-later | https://github.com/ArtifexSoftware/mupdf/tree/1.28.6 |
| Ghostscript, Copyright Artifex Software | 10.06.0 | AGPL-3.0 | https://github.com/ArtifexSoftware/ghostpdl/tree/ghostpdl-10.06.0 |
| Ghostscript WASM build (`@bentopdf/gs-wasm`) | 0.1.1 | AGPL-3.0-only | https://github.com/alam00000/bentopdf-gs-wasm |
| LibreOffice, Copyright LibreOffice contributors | build d1c9e0e4e1ddeb24fe8f93e56860b3765043f8b1 | MPL-2.0 and others | https://github.com/LibreOffice/core |
| LibreOffice WASM build (`@matbee/libreoffice-converter`) | 2.7.2 | MPL-2.0 | https://github.com/matbeedotcom/libreoffice-document-converter/tree/v2.7.2 |
| Tesseract (`tesseract.js`, `tesseract.js-core`) | 7.0.0 | Apache-2.0 | https://github.com/naptha/tesseract.js-core |
| English OCR data (`@tesseract.js-data/eng`) | 1.0.0 | see source | https://github.com/naptha/tessdata |
| ONNX Runtime | 1.31.1 | MIT | https://github.com/microsoft/onnxruntime |

## Modifications

`scripts/vendor.mjs` changes one expression in `@matbee/libreoffice-converter`'s `browser.worker.global.js`
(an MPL-2.0 file) so LibreOffice can start its threads offline, and raises the thread pool size in `soffice.js`
from 4 to 16 so document loading does not deadlock. That script is the source of both changes.

## Translation models

No translation model is included. If you add one with `npm run models`, check its licence on its Hugging Face
page and list it here before you publish.

## Libraries

The licence texts of the JavaScript packages are collected at build time into `legal/licenses.txt`.
