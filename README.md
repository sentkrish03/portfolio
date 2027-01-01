# sentkrish.com

React + Vite site, built and deployed by GitHub Actions (`.github/workflows/deploy.yml`) every time
something is pushed to `master`.

## Everything is its own small app
| What | Where | How to add one |
| --- | --- | --- |
| Insight (news or article) | `content/posts/<name>.md` | Use `/admin/`, or add the file (see `content/posts/README.md.txt`). |
| Tool | `tools/<name>/` (own `index.html`, `main.jsx`, `meta.json`) | Copy `tools/julian-converter/`, change `meta.json` and the code. It appears on the home page, Tools page and search automatically. |
| Pages | `index.html`, `tools/`, `reading/`, `about/`, `admin/` | Each has its own entry in `src/apps/`. |

`apps/inkfold/` is the exception: PDF Tools has its own build and dependencies, is licensed under the AGPL
(`apps/inkfold/LICENSE`), and the deploy workflow copies it to `/tools/pdf-tools/`. Its card comes from
`tools/pdf-tools/meta.json`.

Shared pieces (header, theme, layout, styles, markdown) are in `src/shared/`.
`plugins/content.js` finds the posts and tools at build time and writes a static page for each post at `/insights/<name>/`.

## About page
The text of the About page is plain HTML in `src/apps/about/about.html`. Edit it directly.

## Run it on your computer (optional)
    npm install
    npm run dev       # live preview
    npm run build     # same build GitHub runs

## Search engines (SEO)
`plugins/seo.js` adds, at build time, a canonical URL, Open Graph / Twitter preview tags and schema.org
structured data to every page, and writes `robots.txt` and `sitemap.xml` (every page, tool and post).
New tools and posts are included automatically. To verify the site in Google Search Console with the
"HTML tag" method, paste the code into `GOOGLE_SITE_VERIFICATION` in that file.
Google Analytics (`GA_ID` in `src/shared/Consent.jsx`) loads only after a visitor accepts, and never on `/admin/`.
