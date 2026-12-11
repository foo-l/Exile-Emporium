# docs/.vitepress/

VitePress configuration and the site's own theme. Page content lives one level up in `docs/`.

## Key files

- `config.js`: title, `base`, `srcExclude`, sidebar, social links, `themeConfig.appVersion` and `themeConfig.github.releasesUrl`.
- `theme/Layout.vue`: the whole page layout (header, sidebar, content). The default VitePress theme is not used.
- `theme/style.css`: Markdown styles. Tailwind and PostCSS are configured in `docs/package.json`.
- `LargeDemo.csv`: sample data that `item-data.md` links through an upstream raw GitHub URL; the site does not serve it.

## Rules

- `appVersion` must equal `version` in `main/package.json` and stay in single quotes: `scripts/check-versions.py` (root pre-commit) matches `appVersion: '<x.y.z>'`. `download.md` builds the release file URLs from it and `releasesUrl`.
- `base` must stay `/Exiled-Exchange-2/`, the fork's GitHub Pages path.
- `Layout.vue` renders only `themeConfig.sidebar` and `socialLinks`; default-theme options such as `nav` or `search` have no effect.
- `mpa: true` ships no client JavaScript: Vue in pages renders at build time only, and interactivity needs a `<script client>` block.

## Tests

- No tests. `npx vitepress build` in `docs/`, the command `docs-build.yml` and `pages.yml` run, fails on config and template errors.
