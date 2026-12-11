# docs/

The player documentation site, built with VitePress and published to GitHub Pages from `master`. It is written for players. Maintainer records go in `maintainers/`.

## Commands

Run in `docs/`.

- `npm ci`, then `npx vitepress build`: the build CI runs. The output goes to `.vitepress/dist`, which is git-ignored.
- `npm run dev`: a local preview.
- This part has no tests, no lint and no type check. The root `npm run lint`, `format` and `test` do not cover it. Besides the root pre-commit hooks, the build is the only check.
- The build fails on a dead link to a page and on a missing image. It does not check `#anchors` or whether a page is in the sidebar.
- CI builds the site on pull requests that change `docs/` (`docs-build.yml`) and deploys it after merge (`pages.yml`). `Docs build` is not a required check, so read its result before merging.

## Pages

- Every `.md` file under `docs/` is published as a page at `/<folder>/<name>`. Only `AGENTS.md` and `CLAUDE.md` are left out (`srcExclude` in `.vitepress/config.js`). Do not put notes, plans or records here.
- Link a page root-absolute and without the extension: `/features/ocr`. Link an `index.md` as its folder: `/troubleshooting/`.
- A page shows in the sidebar only with an entry in `themeConfig.sidebar`, in the group of its folder. Without the entry it is still published, reachable only by its URL.
- Where content goes: setup steps in `guide/`; what a feature does, how to turn it on and its settings in `features/`; problems and their fixes in `troubleshooting/`; lookup material in `reference/`.
- `README.md`, `.github/SUPPORT.md` and `.github/ISSUE_TEMPLATE/bug-report.yml` link pages by full URL (`https://foo-l.github.io/Exile-Emporium/<path>`), outside what the build checks. Before moving or renaming a page, grep the repository for its path and update those links.
- When a page that came from upstream is moved, split, merged or removed, add a row to the path table in `maintainers/upstream-sync.md`. Later upstream changes to the old path are ported through that table.
- For a line break inside a paragraph, end the line with a backslash. The pre-commit hook `trailing-whitespace` removes the two-space form.

## Setup pages

- Each setup page (`guide/windows.md`, `macos.md`, `linux.md`, `geforce-now.md`) opens with "What has been tried" and "Not tried". Change those lines only with evidence from that system.

## Version and download page

- `themeConfig.appVersion` in `.vitepress/config.js` must equal `version` in `main/package.json`. It must stay in single quotes, unlike the rest of the file: `scripts/check-versions.py` (a root pre-commit hook) matches the text `appVersion: '<version>'`.
- `guide/download.md` builds its links from `appVersion` and `themeConfig.github.releasesUrl`. The links name the tag `v<appVersion>`, never `/releases/latest`: GitHub's "latest" skips pre-releases, and the fork has only pre-releases so far.
- The page shows its pre-release note by itself when `appVersion` contains `-`.
- Until v0.17.0-beta.2: v0.17.0-beta.1 was published before the rename to Exile Emporium, so the download links keep its file names (`Exiled-Exchange-2-...`) and `download.md` opens with a notice about it. The section about Kvan7's app describes Exile Emporium and points to that notice. The version bump to v0.17.0-beta.2 switches the file names to `Exile-Emporium-...` and removes the first paragraph of the notice, the sentence that points to it, and this bullet. The second paragraph, for people who have 0.17.0-beta.1, stays until v0.17.0 (`maintainers/status.md`, "Next steps").

## Pages that describe the code

- `reference/settings.md`, `reference/what-the-app-reads.md` and `reference/command-line.md` describe the code. Update them in the same PR as a code change that adds, removes or changes a setting or its default, something the app reads or writes, a key it sends to the game, an internet host it contacts, or a command-line option.
- `features/client-log.md` documents the format of `client-log.ndjson`. Document a new or changed event type or field there in the same PR.

## Troubleshooting

- `troubleshooting/index.md` has one section per message the app shows. Each message is quoted in English, as in `renderer/public/data/en/app_i18n.json` or the code. When code changes or removes a message, update its section.
- The "On this page" list at the top of `index.md` links to the headings by `#anchor`. The build does not check them: when a heading changes, change its link too.
- The "not valid JSON" section stays last. The path table in `maintainers/upstream-sync.md` maps upstream's `docs/invalid-json.md` to "its last section".

## Images

- Images go in `images/` and are linked as `/images/<file>`. `public/` is only for files served at a fixed URL, such as `favicon.png`.
- `README.md` embeds images by repository path (`./docs/images/<file>`), which the build does not check. Before deleting or renaming an image, grep the whole repository for its name.
- No source files of image editors (`.pdn`, `.psd`) and no image that no page uses.

## Theme and config

- The site has its own theme, `.vitepress/theme/Layout.vue`; the VitePress default theme is not used. `Layout.vue` renders only `themeConfig.sidebar` and `themeConfig.socialLinks`, so default-theme options such as `nav` or `search` have no effect.
- `mpa: true`: pages ship no JavaScript files. Vue in a page (`<script setup>`, `v-if`) runs at build time only. Interactivity in the browser needs a `<script client>` block.
- `base` must stay `/Exile-Emporium/`, the fork's GitHub Pages path.
- Tailwind and PostCSS are configured in the `postcss` key of `package.json`. There is no `tailwind.config.js`.
