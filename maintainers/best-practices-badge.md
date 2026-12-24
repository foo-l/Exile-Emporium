# OpenSSF Best Practices badge and the Scorecard alerts

Three code scanning alerts from OpenSSF Scorecard are open on the fork. None is closed by a code change. This file says what closes each, and holds the answers for the badge form, which only the owner can send. Read on 2026-12-12 from the source of Scorecard 5.7.0 (the version that scorecard-action 2.6.0 runs), from the badge's criteria file and from the fork's settings.

## The three alerts

| Alert | Check | What closes it |
| --- | --- | --- |
| 63 | `Maintained` | Nothing to do. The score is 0 while the repository is younger than 90 days; it was created on 2026-12-07 at 12:15 UTC. The first Scorecard run after 2027-03-07 12:15 UTC (a push to `master`, or at the latest the Monday run on 2027-03-08) closes the alert if `master` had 2 or more commits in the 90 days before. |
| 64 | `CII-Best-Practices` | A badge at the Passing level or higher on <https://www.bestpractices.dev> for exactly `https://github.com/foo-l/Exile-Emporium` (no `.git`, same letter case). A badge that is "in progress" does not close it. The steps are below. |
| 33 | `Branch-Protection` | Only the top score, 10: two required approvals, review by code owners and a `CODEOWNERS` file. With one maintainer every merge would then need an administrator override, which also turns auto-merge off. No workflow or bot may approve (`.github/AGENTS.md`, "Who merges"). The owner chooses: leave the alert open, dismiss it as "won't fix" like the `Code-Review` alert 62 (dismissed on 2026-12-10 for the same reason, and still dismissed after later runs), or state in a Scorecard configuration file that the check does not apply (whether that closes the alert was not tried). |

A change of branch protection that adds no points but costs little, also for the owner to decide: require a pull request with 0 approvals and apply the rules to administrators. Auto-merge keeps working with it.

## How to get the badge

1. Sign in at <https://www.bestpractices.dev> with the GitHub account that owns the fork, and add a project with the repository URL `https://github.com/foo-l/Exile-Emporium`.
2. Fill the form from the tables below. Every MUST criterion needs "Met" (or "N/A" where the form offers it); a SHOULD criterion needs "Met" or a reason; a SUGGESTED criterion may be "Unmet".
3. Two answers are the owner's own: `know_secure_design` and `know_common_errors`.
4. When the page shows "Passing", the next Scorecard run (every push to `master`, and Mondays) closes alert 64. The badge can then be added to `README.md`.

## Answers

The reasons were written on 2026-12-12 and checked by a second reader against the repository. Counts and dates change: read them again when filling the form.

### Basics

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `description_good` | MUST | Met | README opening sentence: 'Path of Exile 2 overlay for price checking items and other in-game tools.' The site home says 'Hover an item in the game and press a hotkey. The app copies the item text, shows the item's stats and searches the official trade site for similar items.' https://github.com/foo-l/Exile-Emporium/blob/master/README.md and https://foo-l.github.io/Exile-Emporium/ (docs/index.md). |
| `interact` | MUST | Met | README 'Install and start' links the Releases page. README links SUPPORT.md, which points to the issue forms for bugs and features and to Discussions. README 'Development' links CONTRIBUTING.md. https://github.com/foo-l/Exile-Emporium/blob/master/README.md |
| `contribution` | MUST | Met | CONTRIBUTING.md, section 'Pull requests': changes come as pull requests, one small PR per roadmap step, and the checks Lint & Format, Tests and Data parser tests must pass before a merge. https://github.com/foo-l/Exile-Emporium/blob/master/.github/CONTRIBUTING.md |
| `contribution_requirements` | SHOULD | Met | CONTRIBUTING.md asks for Conventional Commits, lint/format/type checks through pre-commit, tests with coverage thresholds that must not drop, the 'Rules for features' (GGG Terms of Use, the same features on all three systems) and validation listed in the PR description. https://github.com/foo-l/Exile-Emporium/blob/master/.github/CONTRIBUTING.md |
| `floss_license` | MUST | Met | MIT License (the GitHub API reports license spdx_id MIT). https://github.com/foo-l/Exile-Emporium/blob/master/LICENSE |
| `floss_license_osi` | SUGGESTED | Met | MIT is OSI-approved (https://opensource.org/licenses/MIT). https://github.com/foo-l/Exile-Emporium/blob/master/LICENSE |
| `license_location` | MUST | Met | Top-level LICENSE file. https://github.com/foo-l/Exile-Emporium/blob/master/LICENSE |
| `documentation_basics` | MUST | Met | Install: https://foo-l.github.io/Exile-Emporium/guide/download plus the setup pages per system. Start and use: guide/quick-start and the features/ pages. Secure use: reference/what-the-app-reads (what the app reads and which addresses it contacts) and the warning about --listen=0.0.0.0 in reference/command-line. Sources in https://github.com/foo-l/Exile-Emporium/blob/master/docs/ |
| `documentation_interface` | MUST | Met | An end-user desktop app. Its interface is documented in docs/reference/settings.md (every setting and hotkey, page by page) and docs/reference/command-line.md (--no-overlay, --listen, and the local server's endpoints and key). https://github.com/foo-l/Exile-Emporium/blob/master/docs/reference/settings.md and https://github.com/foo-l/Exile-Emporium/blob/master/docs/reference/command-line.md |
| `sites_https` | MUST | Met | Repository https://github.com/foo-l/Exile-Emporium; downloads come from GitHub Releases over HTTPS; the site https://foo-l.github.io/Exile-Emporium/ has https_enforced true (gh api repos/foo-l/Exile-Emporium/pages). |
| `discussion` | MUST | Met | GitHub issues, pull requests and Discussions are on (has_issues and has_discussions are true). https://github.com/foo-l/Exile-Emporium/issues and https://github.com/foo-l/Exile-Emporium/discussions |
| `english` | SHOULD | Met | All documentation, issue forms and code comments are in English. https://github.com/foo-l/Exile-Emporium/blob/master/README.md |
| `maintained` | MUST | Met | Commits every day since the repository was created on 2026-12-07, merged pull requests on 4 of those 6 days, two pre-releases on 2026-12-11, and a changelog kept current. https://github.com/foo-l/Exile-Emporium/blob/master/CHANGELOG.md |

### Change Control

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `repo_public` | MUST | Met | https://github.com/foo-l/Exile-Emporium is a public git repository (private: false). |
| `repo_track` | MUST | Met | Git history on GitHub records the author, the date and the diff of every commit. https://github.com/foo-l/Exile-Emporium/commits/master |
| `repo_interim` | MUST | Met | Every change is a commit merged by pull request on `master` between releases. https://github.com/foo-l/Exile-Emporium/pulls?q=is%3Apr |
| `repo_distributed` | SUGGESTED | Met | git, hosted on GitHub. https://github.com/foo-l/Exile-Emporium |
| `version_unique` | MUST | Met | Releases v0.17.0-beta.2 and v0.17.0-beta.3; scripts/check-versions.py keeps the version the same across files. https://github.com/foo-l/Exile-Emporium/releases |
| `version_semver` | SUGGESTED | Met | CHANGELOG.md: 'the project adheres to Semantic Versioning 2.0.0'; versions such as 0.17.0-beta.3. https://github.com/foo-l/Exile-Emporium/blob/master/CHANGELOG.md |
| `version_tags` | SUGGESTED | Met | Tags v0.17.0-beta.3, v0.17.0-beta.2 and v0.17.0-beta.1 (the beta.1 release was deleted but its tag stays). A v* tag starts the Build workflow (CONTRIBUTING.md). https://github.com/foo-l/Exile-Emporium/tags |
| `release_notes` | MUST | Met | CHANGELOG.md follows Keep a Changelog, with a section for each release (0.17.0-beta.3, beta.2, and beta.1 marked YANKED), and every GitHub release has a written body with Added and Changed (and Fixed where something was fixed) and a 'Tested' section. https://github.com/foo-l/Exile-Emporium/blob/master/CHANGELOG.md |
| `release_notes_vulns` | MUST | N/A | No publicly known vulnerability in the project's own results has been fixed: gh api repos/foo-l/Exile-Emporium/security-advisories returns 0 advisories. The criterion leaves out dependencies. SECURITY.md commits to naming a GitHub security advisory in the notes of a release that fixes one. https://github.com/foo-l/Exile-Emporium/blob/master/.github/SECURITY.md |

### Reporting

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `report_process` | MUST | Met | GitHub issue forms (bug-report.yml, feature-request.yml), described in SUPPORT.md step 4. https://github.com/foo-l/Exile-Emporium/issues/new/choose and https://github.com/foo-l/Exile-Emporium/blob/master/.github/SUPPORT.md |
| `report_tracker` | SHOULD | Met | GitHub Issues is on. https://github.com/foo-l/Exile-Emporium/issues |
| `report_responses` | MUST | Met | No bug report has been submitted yet (0 issues on 2026-12-12). Answer every report from now on to keep this true. |
| `enhancement_responses` | SHOULD | Met | No enhancement request has been submitted yet (0 issues and 0 discussions on 2026-12-12). Answer every request from now on. |
| `report_archive` | MUST | Met | GitHub Issues and Discussions are public and searchable, closed items included. https://github.com/foo-l/Exile-Emporium/issues?q=is%3Aissue |
| `vulnerability_report_process` | MUST | Met | SECURITY.md, 'Reporting a Vulnerability', is linked from the README and from the 'Security report' entry of the issue chooser (ISSUE_TEMPLATE/config.yml). https://github.com/foo-l/Exile-Emporium/blob/master/.github/SECURITY.md |
| `vulnerability_report_private` | MUST | Met | SECURITY.md asks for reports through GitHub private vulnerability reporting at https://github.com/foo-l/Exile-Emporium/security/advisories/new (HTTPS), not in a public issue. The API shows the feature is enabled: gh api repos/foo-l/Exile-Emporium/private-vulnerability-reporting returns {"enabled":true}. https://github.com/foo-l/Exile-Emporium/blob/master/.github/SECURITY.md |
| `vulnerability_report_response` | MUST | N/A | No vulnerability reports in the last 6 months: gh api repos/foo-l/Exile-Emporium/security-advisories returns 0 (this includes privately reported drafts visible to an admin token). |

### Quality

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `build` | MUST | Met | npm scripts rebuild the app from source. From the root, `npm run setup && npm run build` runs tsc and esbuild for main and vue-tsc and vite for renderer, and `npm run package` runs electron-builder (https://github.com/foo-l/Exile-Emporium/blob/master/package.json, https://github.com/foo-l/Exile-Emporium/blob/master/main/package.json, https://github.com/foo-l/Exile-Emporium/blob/master/.github/CONTRIBUTING.md) |
| `build_common_tools` | SUGGESTED | Met | The build uses standard tools: npm, TypeScript (tsc/vue-tsc), esbuild, Vite and electron-builder (https://github.com/foo-l/Exile-Emporium/blob/master/main/package.json, https://github.com/foo-l/Exile-Emporium/blob/master/main/electron-builder.yml). |
| `build_floss_tools` | SHOULD | Met | Node.js, npm, TypeScript, esbuild, Vite, electron-builder and NSIS are all FLOSS. CI builds and tests on ubuntu-latest (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/test.yml). The Build workflow packages the Linux AppImage on Ubuntu (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/main.yml). |
| `test` | MUST | Met | The MIT-licensed repository contains Vitest unit tests (main/specs, renderer/specs), Playwright e2e tests (renderer/e2e) and pytest tests (dataParser/tests). How to run them is documented in https://github.com/foo-l/Exile-Emporium/blob/master/.github/CONTRIBUTING.md ("Tests") and in CI (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/test.yml). |
| `test_invocation` | SHOULD | Met | `npm test` runs the tests, from the root or in main/ or renderer/. Python uses `python -m pytest` in dataParser/ (https://github.com/foo-l/Exile-Emporium/blob/master/package.json, https://github.com/foo-l/Exile-Emporium/blob/master/dataParser/AGENTS.md). |
| `test_most` | SUGGESTED | Met | Coverage is measured in CI with floors in `main/vitest.config.mts` (11% of statements, 57% for `requestGuards.ts`) and `renderer/vitest.config.ts` (50% of statements with `ipc/`, 74% for `src/parser/**`), and 68 Playwright journeys run. The floors are low and Vue components are not measured, so say that on the form. |
| `test_continuous_integration` | SUGGESTED | Met | GitHub Actions runs the Test workflow on every push to master and every PR (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/test.yml). Branch protection requires the checks 'Lint & Format', 'Tests' and 'Data parser tests' (https://github.com/foo-l/Exile-Emporium/blob/master/.github/AGENTS.md, "Required checks"). |
| `test_policy` | MUST | Met | `.github/CONTRIBUTING.md`, "Tests": a pull request that adds or changes behaviour adds or updates automated tests for it. https://github.com/foo-l/Exile-Emporium/blob/master/.github/CONTRIBUTING.md#tests |
| `tests_are_added` | MUST | Met | The merged feature and fix pull requests change test files (for example #220 to #233); `maintainers/history.md` names the tests of each. https://github.com/foo-l/Exile-Emporium/blob/master/maintainers/history.md |
| `tests_documented_added` | SUGGESTED | Met | The same sentence of `.github/CONTRIBUTING.md`, and a line in the checklist of `.github/pull_request_template.md`. https://github.com/foo-l/Exile-Emporium/blob/master/.github/pull_request_template.md |
| `warnings` | MUST | Met | TypeScript `strict: true` is set in https://github.com/foo-l/Exile-Emporium/blob/master/main/tsconfig.json and https://github.com/foo-l/Exile-Emporium/blob/master/renderer/tsconfig.json ESLint uses standard-with-typescript (https://github.com/foo-l/Exile-Emporium/blob/master/main/.eslintrc.cjs) and vueTsConfigs.strict plus standard (https://github.com/foo-l/Exile-Emporium/blob/master/renderer/eslint.config.mjs). |
| `warnings_fixed` | MUST | Met | Lint and type errors block a merge: `Lint & Format` is a required check and runs ESLint and the type checks of both packages. The ESLint configs set their rules to error, except `no-console` and `no-debugger`, which are off, or a warning when `NODE_ENV` is `production`. |
| `warnings_strict` | SUGGESTED | Unmet | TypeScript strict mode is on, but 13 typescript-eslint rules are turned off in the ESLint configs (among them `no-floating-promises`), and Python in `dataParser/` is not linted in CI. Unmet is allowed for a SUGGESTED criterion. |

### Security

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `know_secure_design` | MUST | Owner | Only the owner can answer. In the code: the local server listens on 127.0.0.1, asks for a session token made at each start, checks the Origin header and guards file paths. https://github.com/foo-l/Exile-Emporium/blob/master/main/src/host-files/requestGuards.ts |
| `know_common_errors` | MUST | Owner | Only the owner can answer. In the code: an Origin check and a `SameSite=Strict`, `HttpOnly` session cookie against cross-site requests, a path guard (`resolveInside`), an upload size limit, and an allowlist of hosts for the proxy. |
| `crypto_published` | MUST | Met | Only published algorithms are used, from Node.js `crypto` (OpenSSL) and Chromium: TLS, SHA-256 and SHA-512 to check downloads, and a `crypto.randomBytes` token compared with `timingSafeEqual`. MD5 only names uploaded files and SHA-1 is only an in-memory cache key. |
| `crypto_call` | SHOULD | Met | All cryptography comes from Node.js `crypto` (OpenSSL) and from Electron/Chromium networking and TLS (https://github.com/foo-l/Exile-Emporium/blob/master/main/src/host-files/requestGuards.ts, https://github.com/foo-l/Exile-Emporium/blob/master/main/src/proxy.ts) There is no custom crypto implementation. |
| `crypto_floss` | MUST | Met | Node.js crypto (OpenSSL), Chromium networking (BoringSSL) and electron-updater are all FLOSS. |
| `crypto_keylength` | MUST | Met | The session token is 256 random bits (`crypto.randomBytes(32)`). Hashes are SHA-256 for build downloads and SHA-512 for updates. The app defines no other keys; TLS uses the defaults of Chromium and Node, which were not read. |
| `crypto_working` | MUST | Met | No security mechanism depends on a broken algorithm. MD5 appears once, in main/src/host-files/file-uploads.ts line 36: `crypto.createHash("md5")` names user-uploaded images in the local data folder (content-addressed file names). It is not an integrity or authentication check. Uploads are allowed only for requests with the session cookie (`refuseOthers`). |
| `crypto_weaknesses` | SHOULD | Met | No security mechanism uses SHA-1 or CBC. SHA-1 appears only as an in-memory cache key (`renderer/src/web/price-check/trade/Cache.ts`), and MD5 only to name uploaded image files (`main/src/host-files/file-uploads.ts`). |
| `crypto_pfs` | SHOULD | N/A | The software implements no key agreement protocol. Its only key exchange is TLS made by Chromium/Node when it calls https hosts (main/src/proxy.ts, electron-updater). The local server is plain HTTP on 127.0.0.1 (main/src/server.ts line 128). |
| `crypto_password_storage` | MUST | N/A | The app authenticates no users with passwords. A grep for password/poesessid in main/src and renderer/src found nothing. The only credential is a random per-start session token that is never stored (main/src/host-files/requestGuards.ts). |
| `crypto_random` | MUST | Met | The session token is `crypto.randomBytes(32)` (https://github.com/foo-l/Exile-Emporium/blob/master/main/src/host-files/requestGuards.ts, line 14). Math.random is used only for widget positions and tip choice in renderer/src (WidgetTimer.vue, WidgetNotepad.vue, help/tips.ts, and others), never for a key or nonce. |
| `delivery_mitm` | MUST | Met | Releases are published on GitHub Releases over https (https://github.com/foo-l/Exile-Emporium/releases), and the docs site is served over https on GitHub Pages. The auto-updater uses the GitHub provider (main/electron-builder.yml `publish: provider: github`). builder-util-runtime builds the URL as `${options.protocol \|\| "https"}://` (publishOptions.js line 8). |
| `delivery_unsigned` | MUST | Met | No hash is fetched over http. The build-time SHA-256 values of the OCR archive and models are stored in the repository (main/build/script.mjs line 14 and main/ocr-languages.json) and compared after an https download. The updater's sha512 values come from latest*.yml over https from GitHub. |
| `vulnerabilities_fixed_60_days` | MUST | Met | 0 open Dependabot alerts on 2026-12-12. 10 are dismissed as tolerable risk with a written reason: build and documentation tools that are not shipped. |
| `vulnerabilities_critical_fixed` | SHOULD | Met | Critical Dependabot alerts were fixed within hours: cross-spawn #49, #141 and #222, and tar #80, all created 2026-12-07 19:36 UTC and fixed 2026-12-07 between 19:52 and 21:22 UTC (gh api repos/foo-l/Exile-Emporium/dependabot/alerts). One took longer: vite #237 in the documentation site's build tools, created 2026-12-17 and fixed on 2026-12-24 by an npm override; the flaw needs the development server opened to the network, which no script here does, and the tool is not shipped. The private reporting route is in https://github.com/foo-l/Exile-Emporium/blob/master/.github/SECURITY.md. |
| `no_leaked_credentials` | MUST | Met | Secret scanning and push protection are enabled (gh api repos/foo-l/Exile-Emporium .security_and_analysis), and secret-scanning/alerts returns 0. git ls-files has no .pem, .key, .p12, .pfx, .env or credentials files. Workflows use only the job GITHUB_TOKEN, with checkout `persist-credentials: false`. |

### Analysis

| Criterion | Level | Answer | Reason |
| --- | --- | --- | --- |
| `static_analysis` | MUST | Met | CodeQL (javascript-typescript and python) runs on every push to master, every PR and weekly (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/codeql.yml). zizmor analyses the workflows (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/zizmor.yml). The latest CodeQL analyses of master read for this file are from 2026-12-12 03:00 UTC: 87 JS/TS rules and 43 Python rules, 0 results. |
| `static_analysis_common_vulnerabilities` | SUGGESTED | Met | CodeQL's default query suite is security queries for JavaScript/TypeScript and Python (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/codeql.yml). zizmor checks GitHub Actions for security problems (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/zizmor.yml). |
| `static_analysis_fixed` | MUST | Met | No CodeQL alert exists, open or closed. The 3 open code scanning alerts are Scorecard findings about the repository (63, 64 and 33), not vulnerabilities in the code. |
| `static_analysis_often` | SUGGESTED | Met | CodeQL and zizmor run on every push to master and on every PR to master, plus a weekly schedule (https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/codeql.yml, https://github.com/foo-l/Exile-Emporium/blob/master/.github/workflows/zizmor.yml). |
| `dynamic_analysis` | SUGGESTED | Met | Property-based tests with fast-check run in CI: random and damaged text against the item parser and the OCR text reader (`renderer/specs/Parser/properties.test.ts`), and on prices, the config upgrade and the rate limiter. https://github.com/foo-l/Exile-Emporium/blob/master/renderer/specs/Parser/properties.test.ts |
| `dynamic_analysis_unsafe` | SUGGESTED | N/A | The project's own code is TypeScript, Vue and Python. git ls-files has no .c, .cpp, .h, .m or .mm files. The native modules uiohook-napi and electron-overlay-window are third-party dependencies, not produced by this project; a small patch to the macOS code of the second (`main/build/electron-overlay-window+5.0.1.patch`) is compiled at install. |
| `dynamic_analysis_enable_assertions` | SUGGESTED | Met or Unmet | The tests run the unminified source with Vitest `expect` assertions. The production code has no assertions that are switched on for tests, so Unmet is the stricter answer; it is allowed for a SUGGESTED criterion. |
| `dynamic_analysis_fixed` | MUST | Met | The property-based tests run in the required `Tests` check and must pass. None of their findings is open. |
