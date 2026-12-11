# docs/

The player documentation site, built with VitePress and published to GitHub Pages from `master`. Maintainer records belong in `maintainers/`, not here.

## Key files

- `.vitepress/config.js`: site settings, sidebar and the app version behind the download links.
- `index.md`: home page.
- `guide/`: getting started (download, quick start, platform setup). `guide/download.md` builds the release download links from `themeConfig` values.
- `features/`: one page per feature. `troubleshooting/`: problems and the FAQ; `troubleshooting/index.md` is the common-issues page. `reference/`: lookup material such as command-line options.
- `images/`: every image the pages use.

## Rules

- Every `.md` file here becomes a page at `/<folder>/<name>` unless `srcExclude` in `.vitepress/config.js` matches it. Link pages root-absolute without the extension (`/features/ocr`); an `index.md` is linked as its folder (`/troubleshooting/`).
- `README.md` links to `guide/quick-start`, `guide/download` and `features/ocr`, `.github/SUPPORT.md` to several pages, and the bug report template to `troubleshooting/faq` and `troubleshooting/`. Update those links when moving a page, and add a row to the path table in `maintainers/upstream-sync.md` when the page came from upstream.
- A new page shows in the sidebar only with an entry in `themeConfig.sidebar`, in the group of its folder.
- Images go in `images/` and are linked as `/images/<file>`; `README.md` embeds some of them, so grep the whole repository before deleting one. `public/` holds files served at a fixed URL, such as `favicon.png`.
- Pages describe platform and GeForce NOW support only as far as it was tested (root `AGENTS.md`).

## Tests

- No tests. CI builds the site on every pull request that changes `docs/` (`docs-build.yml`) and deploys it after merge (`pages.yml`). Locally, run `npm ci` and `npx vitepress build` in `docs/`; `npm run dev` serves a preview. The build fails on dead page links and missing images but does not check `#anchors`.
