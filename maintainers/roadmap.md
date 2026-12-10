# Fork roadmap

## Product constraints

- Keep the same features and user journeys on Windows, macOS, and Linux.
- Use one shared interface and shared workflows. Show platform-specific permission or troubleshooting guidance only where the operating system requires it.
- Keep setup automatic where possible. Bundle required runtime assets and avoid separate downloads or configuration edits for a normal install.
- Maintain this fork's releases, pages, issues, and pull requests in `foo-l/Exiled-Exchange-2`. Keep upstream read-only.
- Detect PoE 1, PoE 2, and GFN host windows automatically where available; keep a manual title override, handle ambiguity safely, and do not request capture permissions just to identify a game.
- Bundle all OCR models, but load only the resolved language plus English at runtime (English alone when selected).
- Maintain actionable dependency/security automation, required CI, branch protection, Pages, and repository agent guidance.
- Preserve upstream attribution. Review upstream patches before adapting them; do not copy changes without checking whether they are current, safe, and complete.
- Run CI and inspect every required check before merging a fork pull request.

## Completed implementation phases

1. **Reliable item copying:** configurable copy modes and diagnostics for native and Wine/CrossOver environments.
2. **macOS onboarding:** Accessibility permission guidance and setup recovery.
3. **Compatibility workflow:** macOS QA notes and repeatable repository checks.
4. **Platform seams:** input, game window, and item text service interfaces.
5. **Manual item text:** explicit paste and price-check path.

## Active phases

## Current execution order (updated 2026-12-10, evening)

The owner accepted the three phases under "Planned phases" on 2026-12-10. They run one PR at a time; each PR has a row in `maintainers/history.md`, "Phases 15 to 17".

1. **Phase 15, reports from GitHub: done on 2026-12-10** (fork PRs #83 to #89). Of 44 reports, 2 are open and cannot be closed by code: the repository age (closes from 2027-03-07) and the best-practices badge (registration, with the first release).
2. **Phase 16, repository and folder structure: active.** Now is the cheapest moment, because the fork is 0 commits behind `upstream/dev`.
3. **Phase 17, refactoring** of the largest files, once they are in their final folders.
4. **Upstream sync** runs every week from now on, next to the phases. The procedure is in `maintainers/upstream-sync.md`.

Still open from the previous order:

- **Needs the user, with the game:** one live session on macOS, native and through GeForce NOW, following `docs/gfn-feasibility.md`.
- **Decision for the user:** the product name. `README.md` has a proposal. If the name is decided before phase 16 ends, the rename is the last step but one of that phase.
- **Release validation:** Windows, macOS, and Linux builds, tag workflows, update metadata, and bundled OCR assets. After phases 15 and 16, so that the first release is built from the final structure.

### Security and dependency update policy

- On the evening of 2026-12-10 GitHub reports 32 open Dependabot alerts (23 `/main`, 0 `/renderer`, 9 `/docs`) and 12 open code scanning alerts. Phase 15 below lists each group and its fix.
- Dependabot may propose major updates. Keep major framework/runtime/tooling updates isolated; inspect migration notes and validate the app behavior, packaging, and supported Node/Electron targets before merging.
- For each update, inspect changelogs and lockfile scope; run pre-commit, main and renderer lint/typecheck/build, renderer tests, OCR model verification, and relevant packaging checks. Add platform build checks when runtime or Electron packaging dependencies change.
- Check the GitHub alert again after each merge. Do not approve/merge dependency PRs based on CI alone when the change affects Electron, native modules, packaging, OCR, capture, input, or platform integration.
- Do not enable auto-merge. Configure branch protection only after observing stable check names and successful required workflows.

6. **Experimental transparent OCR fallback (PR 7) — merged:** OCR is off by default and user-disableable. The existing price-check hotkey tries clipboard first; if that fails and OCR is enabled, capture and OCR the game window, then review the draft in the same price-check window. There is no separate capture action.
   - [x] Add an opt-in setting, default off.
   - [x] Bundle the existing OCR runtime and baseline English/Russian data; remove manual OCR asset installation.
   - [x] Add a review step for OCR text, rarity, and item class inside the normal price-check window.
   - [x] Add reusable host-environment detection (Windows/macOS/Linux plus best-effort GFN detection from configured and host-visible window titles) and expose it through IPC for platform-specific permission hints.
   - [x] If clipboard acquisition fails, tell the user that experimental OCR is available when it is off; when enabled, report capture/no-text failures in the same price-check flow.
   - [x] Add tests for host/provider detection and OCR normalization. (2026-12-10 review: the OCR normalization test used clipboard-format text and did not cover on-screen text; replaced in #54.) Re-run all local test/type/lint/build checks after the current format/detector changes.
   - [x] Fix pre-commit formatting locally; all local pre-commit hooks pass.
   - [x] Push the formatter, environment detector, and OCR-availability notice updates.
   - [x] Confirm final fork CI checks pass and merge PR #7 after reviewing the final diff and checks. Merge commit: `6aa263952391f1e41f2ac016500edbf4f2d5cf34`.
7. **Multilingual OCR and Italian (fork PR #8) — merged:** bundle pinned Tesseract models for all current app locales plus Italian, with a shared OCR-language override and automatic app-language mapping. Keep recognition support distinct from Italian trade-site, parser, and item-data localization; do not imply those are included. Merged as `fd89561ebc206e4a50817f87bd9169c133bb4447`; Lint & Format and Tests passed.
   - [x] Pin compatible `tessdata_fast` models for the nine app locales plus Italian, record hashes, and verify licenses.
   - [x] Bundle models from the normal build; no user-side download or install.
   - [x] Add an OCR-only language override with same-as-app default; preserve Heist OCR language behavior.
   - [x] Verify all ten models initialize in the packaged Tesseract WASM worker and confirm the macOS app package contains all models and notices.
   - [x] Document language coverage, pinned model source/checksums, and Italian OCR-only scope.
   - [x] Pass local pre-commit, main and renderer type/lint/build checks, renderer tests, and all-ten-model worker initialization.
   - [x] Package macOS arm64 app and confirm all ten models, manifest, and notices are present (unsigned local package).
   - [x] Add all-ten-model worker initialization to the fork's pull-request test workflow.
   - [x] Finish independent review, inspect the final diff, open the fork PR, wait for green CI, and merge. PR #8 merged as `fd89561ebc206e4a50817f87bd9169c133bb4447`.
8. **GFN feasibility (fork PR #9) — merged:** source review and documented limits in `docs/gfn-feasibility.md`; clipboard read-back is not supported by public documentation. Live GFN validation remains outstanding.
9. **Automatic game/GFN window targeting (fork PR #10; merged):** select a visible PoE 1, PoE 2, or GFN host window where safely available, preserve the manual title override, and keep the normal OCR/item-check journey. Merged in fork commit `23c6a32951b06d10a267a41ea71ae413d90fc139`. Live GFN capture, overlay, hotkey, and OCR validation remains a user test requirement; do not claim compatibility until it passes.
   - [x] Add shared PoE 1/PoE 2/GFN title resolution and select the target before overlay attach and screenshot capture.
   - [x] Preserve an explicit window-title override and migrate legacy default titles to automatic selection.
   - [x] Avoid macOS source enumeration unless Screen Recording permission is already granted; distinguish permission-required and unavailable scans from “no game found.”
   - [x] Add resolver tests for PoE 1/2, GFN-only, manual override, ambiguity, no match, and gated/unavailable enumeration.
   - [x] Update the GFN guide with the implemented behavior and a concise live-session checklist.
   - [x] Finish review, open the fork PR, inspect CI, and merge only after checks passed.
   - [ ] Ask the user to run the documented live GFN validation. Keep capture, overlay, hotkey, and OCR compatibility marked unverified until results are recorded.
10. **OCR language pairing (fork PR #11) — merged:** retain all ten bundled models, but initialize only the resolved language plus English in the worker (English alone for English selection). Merged as `19537de1aefa6b3abdb9bf4512ee5fc06acef578`; all 8 PR checks passed.
   - [x] Open fork PR #11 (`work/ocr-language-pair`).
   - [x] Sync the branch with current `master` and pass local checks.
   - [x] Confirm fresh GitHub checks on the refreshed head and merge.

OCR remains experimental until tested with real game windows and streaming clients on each operating system. In particular, live GFN capture, fullscreen behavior, permissions, image quality, OCR accuracy, and the host/stream clipboard boundary need runtime validation. Shared features and user journeys remain the same on Windows, macOS, and Linux; only OS-required permission and troubleshooting guidance may differ.

## Follow-up repository work

11. **Fork docs and serious repository setup:** correct README, release/site links, issue templates, Pages, agent guidance, and fork attribution; enable dependency/security automation and required CI branch rules; assess rebranding before changing identity.
12. **Upstream pull request review:** inspect every open upstream PR, avoid duplicates, validate its problem and implementation, then adapt sensible fixes to the fork in small PRs.
13. **Upstream issue review:** after upstream PRs, inspect each open issue, reproduce or validate reports, and resolve confirmed bugs/useful requests on the fork.
14. **Release validation:** verify Windows/macOS/Linux builds, tag-triggered publishing, update metadata, and bundled OCR assets without creating an upstream release.

## Planned phases (written 2026-12-10)

Numbers in these plans were measured on `master` at `2323d0ed`.

### Phase 15: resolve the 44 reports from GitHub

32 Dependabot alerts and 12 code scanning alerts are open. No secret scanning alert is open. Every Dependabot alert is in a package used only to build or lint, not in the shipped app.

| Report                                 | Count | Where                           | How it is resolved                                                                                                                                                                                                                                                                        |
| -------------------------------------- | ----- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| zizmor `dependabot-cooldown`           | 4     | `.github/dependabot.yml`        | Add a `cooldown` to each of the four update entries.                                                                                                                                                                                                                                      |
| zizmor `ref-version-mismatch`          | 3     | `codeql.yml` (2), `scorecard.yml` | Make the version comment name the tag that the pinned commit belongs to.                                                                                                                                                                                                                  |
| Dependabot `tar`                       | 18    | `main`                          | tar 7.5.24 comes in through `app-builder-lib` (its latest release still asks for `^7.5.7`) and `node-gyp`. The fixes are in tar 8.0.2. Add an npm `overrides` entry for tar 8.0.2 or later and prove it by packaging on the three operating systems. If packaging breaks, revert and dismiss with the reason. |
| Dependabot `glob`, `minimatch`         | 3     | `main`                          | They come in through ESLint 8 and `@electron/asar` 3. Move `main` to the ESLint flat config that the renderer already uses, then override what is left.                                                                                                                                     |
| Dependabot `extract-zip`               | 2     | `main`                          | No fixed release exists. It is used once, in `main/build/script.mjs`, to unpack the pinned OCR archive. Replace it with a short extractor on `yauzl` (already installed) that refuses symlinks and paths outside the target folder, and remove the dependency.                               |
| Dependabot `vite`, `esbuild`           | 9     | `docs`                          | VitePress 1.6.4, the latest stable release, needs vite 5; the fixes are in vite 6.4.4. Try VitePress 2 (alpha) on a branch. Take it if the site builds and the pages match. Otherwise dismiss with the reason "development server only; the site is built in CI and served as static files" and look again when VitePress 2 is stable. |
| Scorecard `Vulnerabilities`            | 1     | repository                      | Closes when the Dependabot rows above close.                                                                                                                                                                                                                                              |
| Scorecard `Fuzzing`                    | 1     | repository                      | Property tests with `fast-check` for the item parser and the OCR text reader: any text gives an item or a parse error, never an exception. Read Scorecard's description of the check first, to confirm it counts these tests.                                                              |
| Scorecard `CII-Best-Practices`         | 1     | repository                      | Needs the user: register the project for the OpenSSF best practices badge, after the name is decided.                                                                                                                                                                                     |
| Scorecard `Code-Review`                | 1     | repository                      | It counts pull requests approved by a second person. One maintainer cannot satisfy it. The user decides: add a reviewer, or dismiss with that reason.                                                                                                                                      |
| Scorecard `Maintained`                 | 1     | repository                      | The repository is younger than 90 days. Nothing to change; it closes with time.                                                                                                                                                                                                           |

Of the 44, code changes can close 40 (if the tar override and VitePress 2 work), 1 follows from them, and 3 cannot be closed by a code change.

Order, one PR each:

1. The seven workflow reports.
2. The `extract-zip` replacement.
3. The tar override, with the Build workflow run on the three operating systems.
4. ESLint flat config for `main`, then `glob` and `minimatch`.
5. VitePress.
6. The property tests.
7. The per-session token for the local server (open item from `maintainers/archive/technical-assessment-2026-12-10.md`, A5; not a GitHub report).

After each merge the alert lists are read again from the API and the counts go into `maintainers/history.md`. An alert is dismissed only with a written reason there. Nothing is dismissed to reach zero.

### Phase 16: repository and folder structure

What is wrong today:

- There is no root package. `main`, `renderer` and `docs` are three npm projects with three lockfiles and no common command.
- `ipc/`, the code shared by both processes, is not a package. It is imported by relative path in 16 places and by the `@ipc` alias in 7.
- Seven tests of main-process code live in `renderer/specs` and reach into `../../main/src` and `main/node_modules`. `main` has no test runner of its own.
- `main` is linted with an ESLint 8 legacy config, the renderer with a flat config.
- In `renderer/src/web`, logic and interface are mixed. `price-check` holds 64 files: trade requests, filters and rate limits sit next to the Vue components. Access to the game data lives under `assets/`.
- The root has eight markdown files and two loose scripts. There is no `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, pull request template, `.editorconfig` or `.nvmrc`. `.github/FUNDING.yml` points to the Patreon of Awakened PoE Trade.

Target:

```text
package.json          root commands: lint, check-types, test, build (they call main and renderer)
.editorconfig  .nvmrc
README.md  LICENSE  SECURITY.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  CHANGELOG.md  AGENTS.md
.github/              workflows, issue and pull request templates, dependabot
maintainers/          PROJECT_STATUS, FORK_ROADMAP, TECHNICAL_ASSESSMENT, UPSTREAM_AUDIT, UPSTREAM_SYNC
scripts/              versionCheck.py, testUpdate.sh
docs/                 user documentation site (not moved)
dataParser/           game data generator (not moved)
ipc/                  contract between the two processes, imported only as @ipc/...
main/
  src/
    app/              main.ts, AppTray, AppUpdater, RemoteLogger
    server/           server, proxy, request guards, file uploads
    host-files/ platform/ shortcuts/ vision/ windowing/    (as today)
  specs/              the seven tests now in renderer/specs, with their own vitest config
renderer/
  public/             data and images (not moved)
  specs/  e2e/        (not moved)
  src/
    app/              main.ts, App.vue, i18n.ts
    config/           Config.ts
    host/             connection to the main process (web/background/IPC.ts)
    data/             access to the game data (assets/data)
    parser/           item text to item (as today)
    trade/            trade site requests, results, cache, rate limits (the .ts files of web/price-check/trade)
    filters/          item and stat filters (the .ts files of web/price-check/filters)
    prices/           price service, leagues, trade lists (web/background)
    ui/               shared components (web/ui)
    widgets/          one folder per widget, components only (price-check, item-check, map-check, ...)
```

Steps, one PR each:

1. Root `package.json` with the common commands, `.editorconfig`, `.nvmrc`; CI calls the root commands. The pre-commit hooks keep their per-folder commands, so a change in one folder does not run the other.
2. `main/specs` with a vitest config; move the seven tests; the renderer no longer imports from `main`.
3. `@ipc` alias in `main` as well; replace the 16 relative imports.
4. `main/src/app` and `main/src/server`.
5. Renderer logic out of `web/`: `data`, `config`, `host`, `prices`, then `trade`, then `filters`. One PR per folder.
6. `web/` becomes `widgets/`, `web/ui` becomes `ui/`, the three root files go to `app/`.
7. A lint rule (`no-restricted-imports`) for the boundaries: the logic folders import no `.vue` file and nothing from `widgets/`; `main` and `renderer` never import each other; `ipc` imports neither.
8. `maintainers/` and `scripts/`; `CONTRIBUTING.md` (from `DEVELOPING.md`), `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, pull request template; `AGENTS.md` updated to the new paths. The user decides what `.github/FUNDING.yml` should say.
9. Only if the name is decided: the rename (`README.md`, "Name proposal").
10. Evaluate npm workspaces with one lockfile. Take it only if the packaged builds on the three operating systems are unchanged; native modules and electron-builder are the risk.

Rules for this phase:

- A move PR contains `git mv` and import path changes only. No logic changes, so history follows the files.
- Before each move PR the fork is synced with upstream, so that no upstream change is waiting for the old path.
- Every moved path is added to the path table in `maintainers/upstream-sync.md`.
- Not moved, because upstream changes them most and the fork has no reason to: `renderer/public/data` (802 of the file changes in upstream's last 300 commits), `renderer/public/images`, `dataParser/`, `renderer/specs`.
- The cost: upstream changed files under `web/price-check` 268 times in those 300 commits. A moved file still merges, because git follows renames. A file that phase 17 splits does not, and its upstream changes are then ported by hand.
- Each PR passes the full local checks and the 8 GitHub checks. Steps 1, 2, 4 and 10 also need the Build workflow on the three operating systems.

### Phase 17: refactoring

Where the code stands:

- 636 unit tests. Coverage of the TypeScript files (Vue components are not measured): 62.9 % of lines, 49.6 % of branches.
- 15 TypeScript and Vue files are over 500 lines, 4 are over 800.
- 23 lint suppressions and 33 `TODO`/`FIXME` comments. No use of `any`.

Method, the same for every file:

1. Tests first. Check that the existing tests fix the behaviour; add tests where they do not.
2. Split by moving code unchanged into new files.
3. Only then simplify, one change per PR.
4. Every PR changes no behaviour and does not lower coverage.

Files, in this order:

| File                                             | Lines     | Problem                                                                                  | Change                                                                                                                                                         |
| ------------------------------------------------ | --------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parser/Parser.ts`                               | 2361      | 69 functions, 49 of them section parsers, in one file                                    | One file per item area under `parser/sections/`. `Parser.ts` keeps the pipeline and the table of parsers. 15 test files cover it.                              |
| `trade/pathofexile-trade.ts`                     | 2130      | `createTradeRequest` is one function of about 710 lines; types, request, fetch and result parsing together | `types.ts`, one request builder per filter group, `results.ts`. Before splitting, add a snapshot of the request for every sample item.                         |
| `Config.ts`                                      | 936       | `upgradeConfig` is about 516 lines of migrations up to version 42, without tests; the shape of a loaded config is not checked | `schema.ts` (type and defaults), `migrations.ts` (one entry per version), `store.ts` (load and save). A test per migration; check the shape after migrating.   |
| `filters/create-stat-filters.ts`, `create-item-filters.ts`, `pseudo/item-property.ts`, `pseudo/index.ts` | 983, 720, 725, 635 | Every filter family in one file                                                          | One file per filter family.                                                                                                                                    |
| `data/index.ts`                                  | 678       | Loading, lookups and trade lists in one module                                           | Loaders apart from lookups.                                                                                                                                    |
| `prices/Prices.ts`                               | 572       | Download, parsing and price lookup together                                              | Download and parsing apart from lookup.                                                                                                                        |
| `main/src/shortcuts/Shortcuts.ts`                | 536       | `register()` is about 225 lines and handles every action                                 | One handler per action, chosen from a table.                                                                                                                   |
| Four Vue components over 500 lines               | 515 to 607 | Logic inside the component                                                               | Logic into plain functions next to the component, with tests.                                                                                                  |

Tools:

- One ESLint flat config for `main` and the renderer (step 4 of phase 15). Add `max-lines` (800), `max-lines-per-function` and `complexity` as warnings, and make them errors once the files above are done.
- Coverage thresholds in `vitest.config.ts` at today's values, so coverage cannot drop; raised as files are split. Goal: 80 % of lines in `parser`, `trade`, `filters`, `config` and `prices`.
- One pass with `knip` (run with `npx`, not installed) for unused files, exports and dependencies. Remove the unused strings `widget_menu.capture_*` and `trade_result.getting_price*`.
- Each `TODO`/`FIXME` is fixed, turned into an issue on the fork, or deleted. Each lint suppression gets a reason or is removed.

Not in this phase: changes of behaviour, another framework, another state library.

Done when no source file is over 800 lines, the lint limits are errors, and the coverage goal is met.

## Execution rules

- Finish and merge the active phase before starting the next branch; each phase starts from the previous merged fork `master`.
- Keep each PR to its named phase. Recheck the fork's open PR list before creating one.
- Required checks must be green before an autonomous merge. Do not merge a PR with a known lint, build, or test failure.
- Keep the original upstream repository read-only. All branches, PRs, merges, Pages, settings, and releases belong to `foo-l/Exiled-Exchange-2`.
- GFN detection is best effort, based on the configured title plus host-visible window titles when safe to enumerate (macOS screen permission must already exist); clipboard failure remains the reliable signal to offer OCR. Do not claim GFN support until live validation.
