# Exiled Exchange 2 fork: project status

Last updated: 2026-12-10

## Purpose

Maintain and improve the user's fork, [`foo-l/Exiled-Exchange-2`](https://github.com/foo-l/Exiled-Exchange-2), with priority on macOS and GeForce NOW compatibility. The original repository, [`Kvan7/Exiled-Exchange-2`](https://github.com/Kvan7/Exiled-Exchange-2), is an upstream reference only and must not be modified.

## Product requirements from the user

1. All product features and user journeys must be shared across Windows, macOS, and Linux. Only platform-required permission and troubleshooting guidance may differ.
2. Setup should require only basic user actions. Automate configuration and bundle OCR/runtime assets where feasible; do not ask users to download or install OCR tools manually.
3. OCR is an experimental feature, disabled by default, and user-disableable.
4. OCR must be transparent in the existing workflow: use the normal item hotkey and try clipboard acquisition first. When it fails and OCR is opted in, the next press of the same hotkey reads the screen instead. One press never reads both (GGG developer policy, 2026-12-10). Do not add a separate “Capture text” action.
5. If standard item text acquisition fails, inform the user that experimental OCR is available and explain how to enable it. Detect host OS and GeForce NOW where possible, using reusable code. Detection must not prompt for screen recording by itself.
6. OCR should support many languages. Italian was first required here; on 2026-12-10 the owner moved it out of scope: the game has no Italian client, so the Italian OCR model was removed and Italian (interface, OCR, parser, trade site, item data) is to be done together in a later phase.
7. Investigate alternate architectures for GeForce NOW only. Do not add other cloud providers in the current scope.
8. Read and correct the README and all fork-facing links/instructions. Make clear this is the user's fork. Assess rebranding before changing product/repository identity.
9. Inspect upstream open PRs, then upstream open issues, for useful/confirmed work; port sensible resolutions to the fork only, without duplicates.
10. Check CI/build/tag/release behavior. Copy useful GitHub checks and repository setup to the fork. Do not touch upstream settings/releases.
11. The user authorized opening and autonomously merging PRs on the fork after reviewing the diff and confirming all required checks are green.
12. Keep PRs phased and small. Do not accumulate independent features in one PR. Continue e2e through implementation, validation, PR, check review, merge, and next phase.
13. At runtime, load only the resolved OCR language plus English (English only when it is the resolved language). Resolution uses app locale or explicit OCR override; image-language auto-detection is not implemented.
14. Automatically detect and target Path of Exile 1, Path of Exile 2, and GeForce NOW host windows where available. Preserve a manual title override and do not request screen-recording permission solely for detection.
15. Maintain the fork as a serious project with actionable dependency/security bots, CI checks, branch protection, Pages, agent guidance, and accurate setup/release documentation.
16. Review the upstream Awakened PoE Trade codebase as architectural and product lineage when writing the assessment and evaluating rebranding.

## Initial plan and how it changed

The first assessment plan was grouped into three phases:

- **Phase 1: macOS item copying.** PR 1 for copy modes and diagnostics; PR 2 for Accessibility permission/setup and release-path review.
- **Phase 2: supported macOS workflow.** PR 3 for compatibility docs/tests; PR 4 for platform input/window/item-text interfaces.
- **Phase 3: GFN feasibility.** PR 5 for manual item-text entry; PR 6 for local capture/OCR prototype.

The user then clarified that all platforms must share features and user journeys, setup should be automatic, OCR must be bundled and optional, and OCR cannot use a separate capture action. This expanded the target from a macOS-only workaround into a shared desktop OCR fallback. The user also asked for Italian and broader OCR language support, runtime loading limited to the resolved language plus English, automatic PoE 1/2 and GFN window detection, practical GFN implementation, dependency/security bots, a fork-correct README, repository setup/Pages/agent guidance, Awakened PoE Trade lineage research, and later review of every upstream PR and issue.

To keep the work reviewable, the technical OCR work was split further: PR 7 is the opt-in transparent fallback and reusable environment detection; PR 8 bundles multilingual OCR/Italian data; PR 9 began as GFN feasibility research and is being extended with automatic local game/GFN window targeting; PR 10 will initialize only the resolved OCR model plus English. Fork documentation/security setup, upstream Awakened PoE Trade lineage research, upstream PR review, upstream issue review, and release validation remain later phases. The exact ordered queue is in [`maintainers/roadmap.md`](roadmap.md).

## Original assessment deliverables still required

The first request was a comprehensive technical assessment before implementation. It is written as `maintainers/archive/technical-assessment-2026-12-10.md` (fork PR #58, open). Part A holds findings checked by running something; Part B holds source-reading reviews that still need confirmation. The required contents were:

- Architecture overview and data/input flow.
- Bug inventory with reproduction status, severity/impact, source locations, and classification as confirmed bug, environment-specific limitation, or feature request.
- macOS compatibility analysis: permissions, item copying, hotkeys, overlay/focus, packaging/signing/notarization, and real-hardware testing needs.
- GFN feasibility: clipboard direction, text acquisition, input/hotkeys, overlay/capture limitations, screen capture/OCR feasibility, and supported versus unverified behavior.
- Performance, reliability, security, architectural weaknesses, and technical debt.
- UX/trading workflow opportunities and smallest viable architectural changes.
- Prioritized roadmap with impact, complexity, and risks.
- Automated-test gaps and recommended unit/integration/CI/manual validation strategy.
- Traceability from every relevant open upstream issue/PR to current source/tests and the fork's disposition. Avoid duplicate work and unreviewed patch copies.
- Source lineage and UX comparison with [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade), including what EE2 inherited, where it diverged for PoE 2, its current platform/GFN claims, license/attribution, and the practical cost of rebranding.

Make this an evidence report, not marketing copy. Cite source paths, issue/PR URLs, commands, and reproduction evidence. Mark unverified claims and work requiring macOS/GFN runtime access.

## Merged fork PRs

| PR | Scope | State |
|---|---|---|
| #1 | Configurable item copy modes and diagnostics | Merged into fork `master` |
| #2 | macOS Accessibility/setup guidance | Merged into fork `master` |
| #3 | macOS compatibility workflow and checks | Merged into fork `master` |
| #4 | Platform input/window/item-text interfaces | Merged into fork `master` |
| #5 | Manual item-text entry path | Merged into fork `master` |
| #6 | Fork build/release/check workflow maintenance | Merged into fork `master` |
| #7 | Opt-in screen OCR fallback, in-flow review, and OS/GFN environment guidance | Merged into fork `master` (`6aa263952391f1e41f2ac016500edbf4f2d5cf34`) |
| #8 | Multilingual OCR models, including Italian, and CI model initialization | Merged into fork `master` (`fd89561ebc206e4a50817f87bd9169c133bb4447`) |
| #9 | GFN feasibility research | Merged into fork `master` (`0e9c2ecc906681dfc133353a197eb3a908f5c726`) |
| #10 | Automatic PoE 1/2 and GFN host window targeting | Merged into fork `master` (`23c6a32951b06d10a267a41ea71ae413d90fc139`) |
| #11 | Load the resolved OCR language plus English | Merged into fork `master` (`19537de1aefa6b3abdb9bf4512ee5fc06acef578`); all 8 PR checks passed |
| #13–#45 | Dependency and security automation (`#21`) plus Dependabot updates (`#13`–`#20`, `#22`–`#32`, `#34`–`#45` merged; `#12` and `#33` closed) | Merged into fork `master` |

The user confirmed PRs #1 and #2 were merged. The remaining merged status is from the project work record; verify against fork GitHub if this table is edited.

## Completed checkpoint: PR 7

- **Title:** Add opt-in screen OCR fallback
- **Fork PR:** https://github.com/foo-l/Exiled-Exchange-2/pull/7
- **Branch:** `work/gfn-screen-ocr`
- **Merged:** 2026-12-07; merge commit `6aa263952391f1e41f2ac016500edbf4f2d5cf34`.
- **Intended scope:** off-by-default OCR setting, same-hotkey fallback after clipboard failure, in-flow OCR review, bundled baseline OCR assets, cross-platform PNG capture, platform/GFN hinting, tests/docs.
- **Must remain excluded:** Italian/additional language model rollout, non-GFN providers, rebranding/README/site overhaul, upstream issue/PR porting.
- **Local validation:** renderer tests 553 passed / 2 skipped; renderer typecheck, lint, and production build passed; main lint and production build passed; local pre-commit hooks and `git diff --check` passed.
- **GitHub checks:** Final commit passed Lint & Format and Tests. The first commit's Lint & Format failed because hooks modified files; fixes were pushed and CI rerun successfully before merge.
- **Runtime limitation:** no live GeForce NOW session was available for host-window naming, fullscreen, capture permissions, or OCR-accuracy validation. GFN detection is best effort from the configured title and host-visible window titles; clipboard failure is the dependable signal to offer OCR.
- **Follow-up contents:** notification that OCR is available after clipboard failure; reusable host environment detector for OS and best-effort GFN from configured and host-visible window titles; platform-specific permission guidance; detector tests; and project-status documents. macOS source enumeration is skipped until Screen Recording is already granted; Linux source enumeration is skipped until OCR is opted in.

## Active checkpoint: PR 8

- **Title:** Multilingual OCR and Italian
- **Branch:** `work/ocr-languages`, created from fork `master` after PR #7 merge.
- **Fork PR:** https://github.com/foo-l/Exiled-Exchange-2/pull/8
- **Scope:** pin/bundle OCR models for current app locales plus Italian, add OCR-language selection/mapping as needed, and test model loading/normalization. Do not add full Italian parser/trade localization or other cloud providers here.
- **Status:** merged 2026-12-07 as `fd89561ebc206e4a50817f87bd9169c133bb4447`.
- **Local validation:** `pre-commit run --all-files` passed; main typecheck, lint, production build, and ten-model worker initialization passed; renderer tests passed (555 passed, 2 skipped), typecheck, lint, and production build passed. `npm run package -- --dir --mac` succeeded for arm64, and the packaged app contains all ten models, the language manifest, and third-party notices (35 MB OCR resources). macOS code signing was skipped because no signing identity is configured; this is a packaging check, not a signed distribution test.
- **GitHub checks:** Lint & Format passed in 2m02s; Tests passed in 2m28s on final PR head `e85b5154bcacf3e87e5dc1dbd23912900475c191`. Tests included initializing all ten language models in the Tesseract WASM worker.
- **Runtime limitation:** model initialization proves the bundled language data loads. It does not measure recognition accuracy on actual game tooltips. Italian recognition does not add Italian parser/trade-data support.

## Priority update: repository security automation

The user moved fork security automation and dependency maintenance ahead of PR #11. Dependabot vulnerability alerts and automated security fixes are enabled on the fork; secret scanning and push protection were already enabled. Dependabot coverage now includes `/main`, `/renderer`, `/docs`, and GitHub Actions. Fork PR #21 and Dependabot PRs #13–#45 (with `#12` and `#33` closed as superseded/replaced) reduced open Dependabot alerts from 180. The count of 7 recorded on 2026-12-07 was not accurate: on 2026-12-10 GitHub reports 59 open alerts (29 in `/main`, 4 in `/renderer`, 26 in `/docs`; 27 high, 28 moderate, 4 low), nearly all in transitive development dependencies. A lockfile-only fix is tracked as the next maintenance PR.

Fork PR #21 merged as `06b16f5f3c910fd21cbe0672da399a4662a55904`. It adds weekly Dependabot updates for all three npm projects and GitHub Actions, Dependency Review, CodeQL, zizmor, Scorecard, and manual dispatch for the existing test workflow. Do not enable auto-merge. Keep dependency updates separate and test production and development changes deeply before approving or merging.

PR #11 merged into `master` as `19537de1aefa6b3abdb9bf4512ee5fc06acef578` after local `main`/`renderer`/`verify:ocr-models` checks and all 8 GitHub PR checks passed.

## Fork PRs merged on 2026-12-10

GitHub Actions came back on 2026-12-10 (see below). Each PR was merged with a merge commit after its final diff was read and every check on its head had passed. PRs #49–#57, #59 and #61 were retargeted to `master` after #48 merged.

| PR | Scope | Merge commit | Local validation before the PR |
|---|---|---|---|
| #46 | Fork docs, templates, `SECURITY.md`, workflow hardening, this status record | `177c0092` | `actionlint`, `pre-commit run --all-files`, `npx vitepress build` |
| #60 | GeForce NOW checklist starts the stream before EE2; warning on `--listen=0.0.0.0` | `6b7faa61` | Markdown only |
| #48 | Merge of 40 `upstream/dev` commits; config version renumbered to 40 | `8b71d73c` | main `check-types`/`lint`/`build`/`verify:ocr-models`; renderer lint/build, 576 tests; unsigned macOS package |
| #58 | `maintainers/archive/technical-assessment-2026-12-10.md`, `maintainers/archive/upstream-audit-2026-12-10.md` | `334f8176` | n/a |
| #49 | Port of upstream PR 1084 (unrevealed mods) | `7949e9b0` | renderer lint/build/tests |
| #51 | Adapted from upstream PR 1080: input-hook listener errors are logged instead of aborting the process | `2a85d43a` | main checks, 3 new tests |
| #50 | Port of upstream PR 1088 (empty augment sockets) | `ca4b8207` | renderer lint/build/tests |
| #53 | Four small fixes from the upstream issue audit (382, 303, 451, 981) | `01b6e26e` | renderer lint/build/tests |
| #54 | OCR text is located, sectioned, and parsed with modifiers; plain copied text gets its modifiers; item class input removed | `4525dcb9` | renderer lint/build, 595 tests (21 new); text from a real window capture through the bundled Tesseract build; review step exercised in the built renderer |
| #57 | The game's name must be the whole window title for auto-detection | `ebf17ee1` | main checks, 577 tests, running build |
| #52 | Adapted from upstream PR 1078: wait for chat focus on Linux | `5c3a6fe8` | main checks, new test; not run on Linux |
| #55 | `app.whenReady()` so the app starts after the first-run Accessibility prompt | `cfd1e51c` | main checks; Electron 45.6.1 script |
| #56 | Same-origin check on the WebSocket, path containment, 404 for missing files | `679a8685` | main checks, 7 new tests, probes against a running build |
| #59 | About page links point at the fork; upstream's Discord contact removed | `1a04ee5a` | renderer lint/build |
| #47 | `npm audit fix` in `main`, `renderer`, `docs`; vitest `^4.1.12`. `main` keeps 22 advisories (20 moderate, 2 high) that need breaking upgrades | `029cb5eb` | main and renderer lint/build, renderer tests |
| #61 | When no game window is open at start-up, detection repeats every five seconds and the overlay attaches when one opens (not on Linux Wayland) | `a4c025bb` | main checks, 578 tests (1 new); running build with a stand-in window opened after EE2 |
| #62 | Docs site build: empty image placeholders and two dead links removed from `docs/price-check.md` | `01936b43` | `npx vitepress build` |
| #63 | Italian OCR model removed; config version 41 resets a saved Italian OCR language to automatic | `4445f9c1` | main `check-types`/`lint`/`build`/`verify:ocr-models` (9 models); renderer lint/build, 615 tests |
| #64 | Interface tests: Playwright drives the built renderer against a fake host (config request, event socket, network proxy); runs in the Tests job | `ea266b49` | `npm run test:e2e` 7 passed; `vitest run` 615 passed, 2 skipped; `vue-tsc` clean with `e2e/` included. Renderer only: hotkeys, clipboard, window detection, capture and the OCR engine are not exercised |
| #65 | Thai OCR model (`tha`), OCR language option, interface test that every app language is an OCR language | `e52cdc41` | main `check-types`/`lint`/`build`, `verify:ocr-models` all 10 languages; renderer lint/build, 615 unit tests, 8 interface tests. Recognition accuracy on Thai tooltips not measured |
| #66 | Upstream issues 552 and 471: the search range percentage is applied to item text without roll ranges | `9ab68576` | renderer lint/build, 617 unit tests (2 new), 8 interface tests |
| #67 | Upstream issue 728: unrevealed prefix and suffix counts are sent with the total | `5b4a577a` | renderer lint/build, 620 unit tests (3 new), 8 interface tests |
| #68 | Upstream issue 811: French modifier headers give the name, tier and prefix/suffix | `733f7564` | 623 unit tests (3 new), renderer build, 8 interface tests. No text from a running French client |
| #69 | Upstream issue 899: setting for the key that opens chat in game (config version 42) | `a4d7afc6` | main `check-types`/`lint`/`build`; 625 unit tests (2 new); 9 interface tests (1 new). Not tried in the game |
| #70 | Adapted upstream PR 1015 (issue 808): setting to open magic items on the "Base item" filter | `7c798393` | 628 unit tests (3 new), renderer lint/build, 10 interface tests (1 new) |
| #71 | Augment search visits each combination once: 8 values without an answer 491.6 ms to 0.11 ms; also fixes 40 from 20 and 1 giving no augments | `7bef2fa5` | 630 unit tests (2 new cases), renderer lint/build, 10 interface tests |
| #72 | The 900/800 ms display delay on trade results, bulk results, price trend and price prediction is removed: item copy to visible results about 1050 ms to about 190 ms against the fake host | `5e51abdf` | 630 unit tests, renderer lint/type check/build, 10 interface tests |
| #73 | The three price files are requested together: 460 to 476 ms to 153 to 156 ms with 150 ms simulated latency per file. Fake host serves price data and bulk exchange answers | `d330da6c` | 630 unit tests, renderer lint/type check/build, 12 interface tests (2 new) |
| #74 | The OCR worker starts with the first recognition, or at start when OCR is enabled: main process footprint on macOS 99 to 107 MB to 60 to 62 MB with OCR off | `e75da999` | 634 unit tests (4 new), main lint/type check/build, renderer lint; live on macOS for the OCR-off and OCR-enabled start |
| #75 | The 7 day price graph was not drawn in built versions (the chart wrapper's export object was used as the component); fixed, and the chart library is loaded on demand: start bundle 1485.66 kB to 913.40 kB | `754ca1db` | 634 unit tests, renderer lint/type check/build, 12 interface tests (the currency test now requires the drawn graph) |
| #76 | Performance marks are cleared when a parse starts: 79 more marks per price check before, constant after | `463e3b07` | 635 unit tests (1 new), renderer lint/build, 12 interface tests |
| #77 | Start-up no longer waits for the trade site's lists: overlay start about 440 / 950 / 2960 ms to about 450 / 470 / 460 ms with the trade site answering after 0 / 0.5 / 2.5 s | `83e2042d` | 636 unit tests (1 new), renderer lint/type check/build, 13 interface tests (1 new) |
| #78 | Upstream issue 832: hint that a private league needs a sign-in to the trade site; `maintainers/archive/upstream-audit-2026-12-10.md` lists every open upstream item with its reason | `fe967f6c` | 636 unit tests, renderer lint/type check/build, 14 interface tests (1 new) |
| #79 | With a saved config that cannot be used (not JSON, `{}`, no `widgets`, `null`) the overlay never started; it now starts with the defaults and keeps the original file | `9d95510a` | 636 unit tests, renderer lint/type check/build, 17 interface tests (3 new); live on macOS with a config file cut short: the app started and the file was unchanged |

Checks observed on `master` after the wave:

- `a4c025bb`: Test, CodeQL, GitHub Actions Security (zizmor) and Scorecard passed. Build passed with `package (macos-15)`, `package (ubuntu-22.04)` and `package (windows-2025)` all green. This is packaging only: no packaged build was started on Windows or Linux.
- `01936b43`: Docs passed, which confirms #62.
- `4445f9c1`: Test, CodeQL, zizmor and Scorecard passed. The Docs run built the site, then its deploy step found no uploaded artifact while GitHub was returning HTTP 500 on other API calls; it was re-run.

## Open fork PR

None. Every PR up to #82 is merged. From #83 on, each PR is listed in the next section and is merged before the next one starts.

## Phases 15 to 17 (started 2026-12-10)

Plans: `maintainers/roadmap.md`, "Planned phases". Each row is written in the PR itself; the merge commit is in `git log`. "Full local checks" means `pre-commit run --all-files`, lint, type check and build of `main` and the renderer, the unit tests and the interface tests.

| PR  | Phase, step | Change | Validation | Open alerts after |
| --- | ----------- | ------ | ---------- | ----------------- |
| #84 | fix found in CI | The price trend of an item stayed empty when the price files arrived after the item was shown (`Prices.ts` kept them in a plain variable). This made the interface test of the currency stack fail on #83 | Full local checks: 636 unit tests, 18 interface tests (1 new, fails without the fix), price check tests five times in a row | Unchanged |
| #83 | 15, 1 | Dependabot waits 7 days before proposing a new release; the CodeQL action's version comments name the tag of the pinned commit (v4.39.5); the Build workflow can be started by hand on a branch | `pre-commit run --all-files`; workflow files only | The seven workflow reports closed (read on 2026-12-10) |
| none | 15, reports that code cannot close | Scorecard `Code-Review` (alert 62) dismissed on 2026-12-10 as "won't fix": the fork has one maintainer, so no pull request can be approved by a second person. Scorecard `Maintained` (alert 63) is left open: the repository was created on 2026-12-07 and the check needs 90 days, so it can close from 2027-03-07. Scorecard `CII-Best-Practices` (alert 64) is handled with the first release | GitHub API | 43 |
| #85 | 15, 2 | `extract-zip` removed (two advisories, no fixed release). The build script unpacks the pinned OCR archive with a short extractor on `yauzl` that refuses symlinks and entries outside the target folder | `main`: lint, type check, build from an empty OCR folder (18 files unpacked), `verify:ocr-models`, 3 new tests of the extractor (`npm test`, now also in CI) | The two `extract-zip` reports closed (read on 2026-12-10) |
| #86 | 15, 3 | npm overrides in `main`: tar 8.0.2 or later (tar 7.5.24 came in through `app-builder-lib` and `node-gyp`; 18 advisories) and minimatch 11.0.8 or later for the two copies on the 9 and 10 lines (2 advisories). Installed now: tar 8.1.7, minimatch 11.0.12 | `main`: `npm ci`, build, and an unsigned universal macOS package built locally; the packaged app was started in an isolated profile and served its interface. Build workflow started by hand on the branch: result in the PR | The 18 `tar` and 2 `minimatch` reports closed: 0 Dependabot reports open (read on 2026-12-10) |
| none | 15, 5 | The 9 alerts of the documentation site (`vite` 8, `esbuild` 1) dismissed on 2026-12-10 as tolerable risk: every one concerns the development server, and the site is built in CI and served as static files. VitePress 1.6.4, the latest stable release, needs vite 5. VitePress 2.0.0-alpha.21 was tried on a copy of `docs/`: the build fails on `extra-widgets.md` and `features.md`. Look again when VitePress 2 is stable | GitHub API; both builds run locally on a copy | 34 |
| #87 | 15, 7 | The local server makes a key at every start. The overlay and the tray link carry it in the address; the server answers with an `HttpOnly`, `SameSite=Strict` cookie. The WebSocket, `/config`, `/uploads` and `/proxy` ask for the cookie and the same origin; the page answers 403 with an explanation; scripts and images stay open. The proxy no longer forwards the page's `Cookie` header. `docs/cmd-flags.md` and assessment A5 updated. | 6 new unit tests (13 in the file); 642 unit tests pass; lint and type check of `main` and `renderer`. Live on macOS with an isolated profile: without the key `/`, `/config`, `/uploads` (GET, POST), `/proxy` answer 403 and the WebSocket is closed; a script file answers 200; the overlay page (read over the debugging port) is at `/index.html` without the key, gets `/config` 200, uploads a file, gets 200 through the proxy from the trade site, receives a WebSocket message, and its scripts cannot read the cookie. Not run: Windows, Linux, the tray link in a real browser. | No report is tied to this step |
| #88 | fix found in CI | The `Tests` job failed twice on 2026-12-10 (once on `master`, once on #87) before any test ran: `playwright install --with-deps` could not install font packages because the runner had not reached its Ubuntu package mirror. The option is removed. In a passing run it installed only ten font packages; the libraries were already on the image, and no test compares pictures. | `actionlint`; the interface tests ran in this pull request's own `Tests` job without the option | Not changed by this pull request |
| none | 15, 4 | Dependabot alert 162 (`glob`, development scope) dismissed on 2026-12-10 as tolerable risk. `glob` 7 is required by `@electron/asar` 3.4.1, which calls its callback form and is pinned by `app-builder-lib`, and by `rimraf` 2 and 3; the fix is in `glob` 14, which has another interface. The flaw needs an `ignore` pattern and a folder name with braces; the callers pass no `ignore` pattern. The ESLint change of step 4 closes no report and moves to phase 16 | Read from the API after #87 and #88: the seven workflow reports and the two `extract-zip` reports are closed | 24: 20 Dependabot (`tar` 18, `minimatch` 2, closed by the packaging pull request), 4 Scorecard (`Vulnerabilities`, `Fuzzing`, `Maintained`, `CII-Best-Practices`) |
| #89 | 15, 6 | Property tests with `fast-check` for the item parser and the OCR text reader: any text, and real items with lines removed, repeated or replaced, give an item or an error and never an exception. Scorecard's fuzzing check counts `fast-check` (read in its `docs/checks.md` and `checks/raw/fuzzing.go`) | 646 unit tests (4 new), type check of the tests. No input was found that makes the parser throw | The `Fuzzing` report (39) closed at the Scorecard run after the merge |
| none | 15, closing | Scorecard `Vulnerabilities` (alert 41) dismissed on 2026-12-10 as "won't fix". After #86 it listed 11 advisories: the 9 of the documentation site and `glob`, each dismissed above with its reason, and `vue-i18n` GHSA-mp7h-j8pr-w35w, a false match: 11.4.26 is installed, the fix is in 11.4.14, and the OSV record has a range that starts at 7.0.0 and never ends. New advisories still arrive one by one as Dependabot reports. The macOS job of the Build workflow for #86 found no runner (GitHub: capacity); the package was built and started locally on macOS, and the workflow runs again on `master` | GitHub API, OSV API | 2 of 44: `Maintained` (63, closes from 2027-03-07) and `CII-Best-Practices` (64, registration with the first release). 0 Dependabot reports |
| #90 | 16, 1 | Root `package.json` with the common commands (`setup`, `lint`, `check-types`, `format`, `build`, `test`, `test:e2e`); each runs the command of the same name in `main` and `renderer`. It has no dependencies and no workspaces. `.editorconfig`, `.nvmrc` (24). The `Tests` and `Lint & Format` jobs use the root commands; the three workflows read the Node version from `.nvmrc`. The pre-commit hooks keep their per-folder commands, so a change in one folder does not run the other | Every root command run locally with exit 0: 646 unit tests, 3 build-script tests, 18 interface tests; `format` changes no file; `actionlint`. Build workflow on the branch: result in the PR | 2 |
| #91 | 16, 8 (documents, first part) | The maintainer records leave the root: `PROJECT_STATUS.md` becomes `maintainers/history.md`, `FORK_ROADMAP.md` becomes `maintainers/roadmap.md`, `UPSTREAM_SYNC.md` becomes `maintainers/upstream-sync.md`, `docs/macos-qa.md` (a release checklist, not a player page) becomes `maintainers/macos-qa.md`, and the two dated reviews go to `maintainers/archive/` with their date in the name. Renames and path updates only: `AGENTS.md`, `README.md`, the Copilot agent file (now a pointer to `AGENTS.md`), and the links inside the moved files. Old file names inside dated text are left as written. The cloud upstream-sync task is pointed at the new path after the merge | Relative-link check over every Markdown file outside `docs/` (one false match: a regular expression in a table); documentation site build; `pre-commit run --all-files` | 2 |

## Review of the merged OCR, window-targeting, and start-up work (2026-12-10)

Fork PRs #7–#11 were merged with passing checks. They were re-read and exercised without relying on their tests. Details and evidence are in `maintainers/archive/technical-assessment-2026-12-10.md`, Part A.

- **PR #7 did not deliver a usable OCR price check.** Tooltip-format text for a rare item parsed to zero modifiers; whole-window text, which is what the main process sends, failed with `item.unknown`. Its only parser test fed clipboard-format text and asserted the rarity. Addressed by #54. No real game frame has been tried; there is still no tooltip cropping or image preprocessing. A capture of a plain window with clean tooltip-style text, taken with the app's own capture and recognition calls, already came back with two misread lines, so misreads on a real frame are expected and the review step is required, not optional.
- **PR #10 detected a browser tab as the game.** On a running build with no game open, a tab titled after the game was logged as "Auto-detected Path of Exile 2". Addressed by #57. Detection also ran once per process, so a GeForce NOW window opened after EE2 started was not picked up until restart. Addressed by #61; the real GeForce NOW window title is still unobserved.
- **PR #2's first-run flow never started the app** after the Accessibility grant, because the `ready` listener was added after the awaited prompt. The late listener is upstream's; the fork's dialog lengthened the wait. Addressed by #55.
- **PR #8's Italian model cannot affect a price check.** The game has no Italian client and the fork has no Italian item data. It was recognition-only. Removed on 2026-12-10 at the owner's request; Italian is deferred as a whole.
- **OCR interface strings exist in English only.**
- **Held up:** OCR off by default and user-disableable; OCR only in the clipboard-failure branch of the existing hotkey; no capture prompt from macOS detection; only the resolved model plus English is loaded; OCR assets are checksum-verified at build.
- **Inherited from upstream, found during the review:** the local server accepted any WebSocket client and allowed path traversal. Addressed by #56 (origin check, file paths) and #87 (a key per start, asked for by every route that reads or changes something).

## Resolved (2026-12-10): GitHub Actions was disabled on the fork

- From 2026-12-07T22:18Z until the owner re-enabled it on 2026-12-10, no workflow run was created on `foo-l/Exiled-Exchange-2`; `workflow_dispatch` returned `HTTP 422: Actions has been disabled for this repository` while the repository setting still reported `enabled: true`.
- Before that, Build runs on `master` mostly failed because the `package (macos-15)` job never got a runner. The Build run on `a4c025bb` got one and passed on all three platforms.

## Completed on 2026-12-10: feature review, upstream items, performance pass

No phase is active. Phases 15 (the 44 reports from GitHub), 16 (repository and folder structure) and 17 (refactoring) are planned in `maintainers/roadmap.md` and wait for the user to accept the plans. Upstream changes come in through `UPSTREAM_SYNC.md`; on 2026-12-10 the fork is 0 commits behind `upstream/dev` (`d0cd3edf`). What is left besides the plans needs the user:

- A session with the real game, native and through GeForce NOW. Nothing in this fork has been run against the game: hotkeys, the clipboard path, the OCR fallback on a real frame, and overlay attachment are only covered by tests with stand-ins.
- A decision on the product name before a first release, then the first release. The fork has no published release. `README.md` has a name proposal (Cambist, with two alternatives and the checks behind them); nothing is renamed.
- Italian, as one later phase (see `AGENTS.md`).

State of `master` at `9d95510a`: 636 unit tests pass (2 skipped), 17 interface tests pass, renderer and main lint, type check and build pass. The built app was started on macOS in an isolated profile after the last change: the renderer connected to the main process, and the main process used 61 MB with OCR off.

Notes from this phase:


- **Method:** every sample item of the unit tests (29) was price checked through the built renderer; every menu widget, every settings page, the OCR notices for each OS and GeForce NOW, both OCR errors, item check, the six hotkey actions and all nine non-English app languages were opened with console and page errors recorded.
- **Found and fixed:** no OCR model for Thai (#65).
- **Found, not changed:** the translation strings `widget_menu.capture_*` are unused in every language; a saved config that is valid JSON but lacks `widgets` leaves the overlay blank (fixed in #79); two sample items in `specs/Parser/items.ts` use names the current game data no longer has (a tablet base and a waystone modifier), so they parse as unknown against the bundled data.
- **Upstream items done in this round:** #66 to #70 and #78. Left open with reasons in `maintainers/archive/upstream-audit-2026-12-10.md`: chaos damage in weapon DPS (needs a client string per language from the game files), mouse buttons as hotkeys, `@last` anywhere in a chat command.
- **Performance pass:** one measured change per PR: #71 (augment search), #72 (display delay), #73 (price files), #74 (OCR worker), #75 (chart library, and the price graph that was not drawn), #76 (performance marks), #77 (start-up no longer waits for the trade site). Measured and left alone: `loadUltraLateItems()` runs twice at start, at 2.9 ms a run; the OCR capture is encoded to PNG and decoded again, about 55 ms of about 570 ms for a 1920x1080 test capture on macOS. Not changed because it cannot be measured without the game: the 48 ms clipboard poll interval (the gain depends on when the game writes the clipboard, 16 ms on average at most). Not changed because it cannot be checked without real requests: the trade request limiter starts with one request per 5 seconds until the trade site reports its limits, which can delay results 11 to 20 of the first search of a session.
- **Found, not changed (#72):** the strings `trade_result.getting_price` and `getting_price_from` are now unused in every language.
- **Italian:** out of scope as a whole since 2026-12-10 (see `AGENTS.md`).
- **Not yet true:** the fork has zero published releases, so download links resolve only after release validation publishes one.
- **Flaky test:** `specs/Parser/augment.test.ts` "should not infinite loop2" (50 ms limit) failed three times locally under load; its cause was removed by #71.
- **Known gaps:** price data comes from upstream's `api.exiledexchange2.dev` service; no session with the real game or GeForce NOW has been run.

## Ordered remaining work

### PR 7 — Experimental OCR fallback and environment detection

- [x] Format all changed files using repo hooks; check the hooks' output.
- [x] Ensure detector tests cover Windows/macOS/Linux/other and GFN/non-GFN titles, including host source titles alongside configured game title.
- [x] Ensure OCR opt-in defaults off on new installs and upgrades; verify setting is shared across platforms.
- [x] On clipboard failure, show OCR availability when disabled; show OS-appropriate hint and GFN-specific message when detected.
- [x] Avoid source enumeration on Linux until OCR is opted in and on macOS until Screen Recording permission is already granted.
- [x] Verify OCR fallback uses the standard price-check flow and OCR output can be corrected before parsing.
- [x] Run renderer tests/typecheck/lint/build, main lint/build, local pre-commit hooks, and `git diff --check`.
- [x] Inspect the final PR diff and current GitHub checks; resolve failures.
- [x] Merge PR #7 after every required check was green and record its merge SHA.

### PR 8 — Multilingual OCR including Italian

- [x] Verify language model sources, compatible Tesseract version, licenses, and checksums.

- [x] Select and pin compatible Tesseract data for existing app locales plus Italian; verify licenses and checksums.
- [x] Bundle language models in builds without manual user setup; verify macOS package resource inclusion.
- [x] Add a shared OCR-language setting with same-as-app default; retain app-language OCR for Heist gems.
- [x] Initialize every model against the bundled Tesseract WASM core. Clearly separate OCR models from app/parser locale support.
- [x] Update the OCR guide and roadmap; model inventory, Italian scope, licensing/source revision, and current runtime-validation limits are documented.
- [x] Finish independent review, inspect the final diff, and open the fork PR.
- [x] Inspect every required check and merge only when green; record merge SHA and CI result.

### Completed phase — automatic game and GFN window targeting (fork PR #10)

- **PR #9 feasibility merge:** `0e9c2ecc906681dfc133353a197eb3a908f5c726`; Lint & Format and Tests passed on its reviewed head.
- **Status:** merged into fork `master` as `23c6a32951b06d10a267a41ea71ae413d90fc139`.
- [x] Research documented GFN clipboard direction, Electron local capture, Chrome tab-capture alternative, permission/setup needs, and relevant integration surfaces in [`docs/gfn-feasibility.md`](../docs/gfn-feasibility.md).
- [x] Map the code gap: environment detection did not choose the capture source or overlay target; both depended on configured title.
- [x] Keep this phase limited to GeForce NOW plus game-window detection; no additional cloud providers are proposed.
- [x] Resolve a target from visible PoE 1, PoE 2, or GFN host window sources; preserve an explicit title override and avoid enumerating macOS sources before screen permission is already granted.
- [x] Expose detected/ambiguous/fallback/permission-gated status without logging screen contents, item text, or clipboard contents.
- [x] Add tests for PoE 1/PoE 2/GFN title resolution and ambiguous/missing/unavailable source behavior.
- [x] Update the GFN guide with a manual live-session checklist. No live session is available in this environment, so capture, overlay, hotkey, OCR accuracy, latency, and setup friction remain unverified.
- [x] Merge the focused GFN feasibility PR with runtime limitations explicit.
- [x] Finish review, inspect the final diff, and merge fork PR #10 after checks passed.
- [ ] Ask the user to run the documented live GFN validation. Keep capture, overlay, hotkey, and OCR compatibility marked unverified until results are recorded.

### Completed OCR phase — resolved language plus English (fork PR #11)

- [x] Verify bundled Tesseract WASM accepts two languages together: local `Init(null, "ita+eng", ...)` returned success and `GetInitLanguagesAsString()` returned `ita+eng`.
- [x] End the previous recognizer on language changes and initialize only the resolved language plus `eng`; for English, initialize only `eng`.
- [x] Extend the verifier to assert active languages for all ten locale choices sequentially, so it never loads all models at once.
- [x] Document that language resolution comes from app locale or OCR override, not image-language detection.
- [x] Open a separate fork PR after the GFN implementation phase.
- [x] Resolve the docs conflict against current master and validate locally (`pre-commit`, `main` typecheck/lint/build/`verify:ocr-models` all 10 locales, `renderer` lint/build/567 tests passed).
- [x] Inspect fresh PR #11 GitHub checks on the refreshed head (`ff57c45`) and merge (`19537de1aefa6b3abdb9bf4512ee5fc06acef578`).

### Fork setup and docs

- [x] Restore and review deferred README/fork link changes from the local stash; correct fork links and attribution and remove unnecessary manual setup steps.
- [x] Verify Pages configuration/build and fork issue templates.
- [x] Enable Dependabot for `/main`, `/renderer`, `/docs`, and GitHub Actions; merge and validate CodeQL, dependency review, zizmor, and Scorecard workflows on the fork.
- [x] Resolve the initial Dependabot PR backlog (#13–#45 merged, #12 and #33 closed).
- [ ] Clear the Dependabot alerts (32 open on the evening of 2026-12-10, with 12 code scanning alerts: `maintainers/roadmap.md`, phase 15). State at midday on 2026-12-10: 59 open. PR #47 applies the non-breaking fixes. Left after it: 22 in `main` (need major upgrades of electron-builder, eslint, or tar; `extract-zip` has no fix), 0 in `renderer`, 3 in `docs` (vite 5 and esbuild under VitePress 1.x).
- [ ] Validate branch protection. Configured on `master` on 2026-12-10 (required checks `Lint & Format` and `Tests`, both observed passing on PR #11; no force pushes or deletions; admins not enforced). Not validated: no check can run while Actions is disabled.
- [x] Set up and validate repo agent instructions, `SECURITY.md`, and workflow hardening on the fork.
- [x] Evaluate rebranding and migration/redirect impact (`maintainers/archive/technical-assessment-2026-12-10.md`, appendix 3). Recommendation: decide before the first fork release; the fork currently shares its package name, user-data directory, installer identity, and bundle id with upstream's build. No identifier has been changed.
- [x] Review Awakened PoE Trade as the source lineage and record attribution/rebranding implications (`maintainers/archive/technical-assessment-2026-12-10.md`, appendix 3). Open item from it: the in-app About page still points release notes and bug reports at upstream.
- [x] Split documentation/setup work into its own fork PR (`chore/fork-docs-and-setup`).

### Upstream contribution audit

- [x] List every open upstream PR (8) and issue (174); dispositions are in `maintainers/archive/upstream-audit-2026-12-10.md` (PR #58).
- [x] Classify each. PRs: 1 accept, 3 adapt, 1 defer, 3 reject. Issues: 14 fix, 20 already fixed on `upstream/dev`, 18 already addressed, 32 defer, 90 skip. Most were classified from source reading, not reproduced.
- [x] Port useful fixes to fork branches only (PRs #48–#53). Nothing was pushed, commented, or merged upstream.
- [x] Inspect every open upstream issue (see above).
- [ ] Resolve the remaining "fix" items. Done in #53: 382, 303, 451, 981. Covered by #54: 900. Still open: 552/471, 728, 811, 899, 832.

### Release validation

- [ ] Verify builds for Windows, macOS, and Linux.
- [ ] Verify tag-triggered workflows, release artifacts, update metadata, and bundled OCR assets.
- [ ] Check fork Pages and setup instructions against actual published artifacts.
- [ ] Publish only on the fork, after checks pass and release contents are reviewed.

### Final project completion criteria

- [ ] Finish PRs 7–10, automatic game-window detection, and the fork docs/repository setup phases.
- [x] Write `maintainers/archive/technical-assessment-2026-12-10.md` (PR #58). Part B is unexecuted source reading.
- [x] Complete the upstream open-PR audit, then open-issue audit, and record a disposition for every item (`maintainers/archive/upstream-audit-2026-12-10.md`).
- [ ] Complete platform build/release validation and record what requires live macOS or GFN access.
- [ ] Confirm every user-requested scope constraint is reflected in shipped behavior and repository docs.

## Working notes and limits

- No live GFN test has been performed yet; do not describe GFN OCR as supported until it has.
- Nothing has been run against the game on any platform, and nothing has been run on Windows or Linux. All 2026-12-10 validation is macOS arm64 with the dev Electron binary or an unsigned package.
- After #47 and #48 are both merged, re-check `main/build/app-builder-lib+26.18.0.patch` against the installed app-builder-lib version, and remove `npm run make-index-files` from the `DEVELOPING.md` section added by #46 (the script is gone after #48).
- Whether the default `advanced` copy chord still copies in the current game build is unverified; upstream now always sends plain Ctrl+C.
- macOS screen recording consent and Linux compositor capture behavior cannot be validated by CI alone.
- The project UI currently has no full Italian parser/trade-data localization; adding Italian OCR alone does not solve that separate requirement.
- PR 7 bundled English/Russian baseline OCR data. PR 8 adds models for all current app locales plus Italian.
