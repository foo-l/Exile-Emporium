# docs/

The player documentation site, built with VitePress and published to GitHub Pages from `master`. Maintainer records belong in `maintainers/`, not here.

## Key files

- `.vitepress/config.js`: site settings, sidebar and the app version behind the download links.
- `index.md`: home page. `index-page.md`: A to Z list of pages, linked from `faq.md`.
- `download.md`: release download links built from `themeConfig` values.

## Rules

- Every `.md` file here becomes a page at `/<name>` unless `srcExclude` in `.vitepress/config.js` matches it.
- `README.md` links to `quick-start`, `download` and `ocr-guide`, and the bug report template to `faq` and `issues`. Update those links when renaming a page.
- A new page shows in the sidebar only with an entry in `themeConfig.sidebar`; also add it to `index-page.md`.
- Images go in `reference-images/` and are linked as `/reference-images/<file>`; `README.md` embeds some of them. `public/` holds files served at a fixed URL, such as `favicon.png`.
- Pages describe platform and GeForce NOW support only as far as it was tested (root `AGENTS.md`).

## Tests

- No tests. CI builds the site on every pull request that changes `docs/` (`docs-build.yml`) and deploys it after merge (`pages.yml`). Locally, run `npm ci` and `npx vitepress build` in `docs/`; `npm run dev` serves a preview.
