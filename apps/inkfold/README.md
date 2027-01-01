# Inkfold

PDF tools that run entirely in your browser with WebAssembly. Files are never uploaded.

## Run it

```bash
npm install
npm run build
npm start          # http://localhost:4173
```

`npm run dev` for development, `npm test` for the PDF tool tests.

Click **Save for offline use** once, and the app works with no server and no network.

## Tools

| Group | Tools |
|---|---|
| Organise | Merge, Split, Remove pages, Extract pages, Organise, Scan to PDF |
| Optimise | Compress, Repair, OCR |
| To PDF | JPG/PNG, Word, PowerPoint, Excel, HTML |
| From PDF | JPG/PNG, Word, PowerPoint, Excel, PDF/A, Markdown |
| Edit | Edit, Rotate, Page numbers, Watermark, Crop, Forms |
| Security | Unlock, Protect, Sign, Redact, Compare |
| Intelligence | Summarise, Translate |

## Engines

| Engine | Used for | Licence |
|---|---|---|
| MuPDF | Most PDF operations | AGPL-3.0 |
| Ghostscript | Lossy compression, PDF/A | AGPL-3.0 |
| LibreOffice | Office and HTML to PDF | MPL-2.0 |
| Tesseract | OCR | Apache-2.0 |
| ONNX Runtime + OPUS-MT | Translation | MIT / model licences |

MuPDF and Ghostscript are AGPL: if you distribute this app or offer it to others over a network, you must publish
your source under the AGPL, or buy commercial licences from Artifex.

## Licence and publishing

Inkfold is licensed under the GNU AGPL, version 3 or later (`LICENSE`). See `THIRD_PARTY_NOTICES.md` for the engines.

Every build puts the app's source at `legal/source.zip` and links it from the footer, so people who use a hosted copy
can get the code that is running. If you change the app, rebuild before you deploy so the two match. To also link a
public repository:

```bash
VITE_SOURCE_URL=https://github.com/you/inkfold npm run build
```

The engine sources are linked, not copied. If an upstream link could disappear, keep your own copy of that version.

## Privacy

The server sends a Content-Security-Policy with `connect-src 'self'`, so the browser itself blocks requests to other
hosts. Hosting the app elsewhere? Send the same headers (`scripts/headers.mjs`); Office conversion also needs the
two Cross-Origin headers.

## Translation models

Not included. This one-time step downloads them from huggingface.co; after that translation is offline too.

```bash
npm run models -- fr de
npm run build
```

## Limits

- PDF to Word, Excel and PowerPoint rebuild layout from the text positions. Complex layouts and tables need tidying.
- OCR is English only. Added text (edit, watermark, page numbers) is Latin characters only.
- Office conversion has Latin, Arabic and Hebrew fonts; other scripts need extra fonts.
- LibreOffice in WebAssembly can stall, mostly on machines short of memory. The app restarts it and retries once.
- Sign places a picture of a signature. It is not a certificate-based digital signature.
- Summarise selects existing sentences. It does not write new ones.
- PDF/A output has not been checked with a validator such as veraPDF.
- The offline download is several hundred MB, mostly LibreOffice.
