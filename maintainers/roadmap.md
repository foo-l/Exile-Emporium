# Fork roadmap

What is ahead, in order. Product rules are in [`AGENTS.md`](../AGENTS.md); the current checkpoint and the items waiting for the owner are in [`status.md`](status.md); finished work is in [`history.md`](history.md).

## Current execution order (updated 2026-12-10)

One PR at a time. Each PR has a row in `history.md`. The upstream sync runs every week next to the phases ([`upstream-sync.md`](upstream-sync.md)).

1. **Phase 16, repository and folder structure: active.** Step 1 is merged (#90). Then, in this order:
   1. **Documents and scripts** (step 8, widened and done first):
      - #91, merged: the maintainer records moved to `maintainers/`.
      - #94: `status.md` for the current state, `history.md` as the record, this roadmap with only what is ahead.
      - A concise `AGENTS.md` in every hand-maintained folder, each with a `CLAUDE.md` that imports it (`@AGENTS.md`), and a root `CLAUDE.md`. Folders whose files ship in the app (`renderer/public`, `main/build/cv-ocr`) or that hold generated data or fixtures are covered by their parent's file; the documentation site excludes these files.
      - `CONTRIBUTING.md` from `DEVELOPING.md` (with the security and dependency policy below), `CHANGELOG.md`, a root `scripts/` folder (`versionCheck.py` becomes `scripts/check-versions.py`; `testUpdate.sh` is replaced by `npm run setup && npm run build && npm run package --prefix main` or a root `package` script; both are upstream files, so the pre-commit hook is updated and the path table gets two rows; the two VS Code workspace files and `dataParser/copymain.sh`, a copy script for the original maintainer's folders, are removed), a pull request template, and a better bug form.
      - A shorter `README.md`; the name proposal moves to `maintainers/name-proposal.md`.
      - The documentation site: every page in the sidebar, a real home page, a short GeForce NOW page for players with the research moved to `maintainers/`, and corrections.
      - Before the first release: `THIRD_PARTY_NOTICES.md` and a draft of `maintainers/release.md`.
   2. **Tests** (owner request, 2026-12-10): a plan per area, then small PRs. Code step 2 (main gets its own test runner) comes first, then coverage measurement in CI with a ratchet, the dataParser tests in CI, and tests for the riskiest behaviour: trade requests and rate limits, config migration, the local server guards, the hotkey and OCR decisions, the parser.
   3. **Code steps**, in this order (mapped on 2026-12-10; this list is the only record of the mapping): 2, 3, 4, 7a, 5, 6, 7b, then 9 only if the owner decides a name. Step 10 was evaluated and is not done. Details under "Phase 16".
2. **Phase 17, refactoring** of the largest files, once they are in their final folders.
3. **The first release**, with release validation on Windows, macOS, and Linux.
4. **A pre-release, experimental phase.**

## Planned phases (written 2026-12-10)

Numbers in these plans were measured on `master` at `2323d0ed` unless a step says otherwise.

### Phase 16: repository and folder structure

What is wrong today (read on 2026-12-10, after #91):

- `main`, `renderer` and `docs` are three npm projects with three lockfiles. Since #90 a root `package.json` runs the common commands in `main` and `renderer`.
- `ipc/`, the code shared by both processes, is not a package. It is imported by 16 relative imports in `main/src` (plus one inline type import) and 7 alias imports in `renderer/src`; the tests add 2 relative and 5 alias imports.
- `main` is linted with an ESLint 8 legacy config (`main/.eslintrc.cjs`), the renderer with a flat config. `main` lists its ESLint packages in `optionalDependencies`.
- In `renderer/src/web`, logic and interface are mixed. `price-check` holds 64 files: trade requests, filters and rate limits sit next to the Vue components. Access to the game data lives under `assets/`.
- The root holds two loose scripts (`versionCheck.py`, `testUpdate.sh`) and `DEVELOPING.md`. There is no `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md` or pull request template. `.github/FUNDING.yml` points to the Patreon of Awakened PoE Trade; the owner decides what it should say.

Target:

```text
package.json          root commands (#90): setup, lint, check-types, format, build, test, test:e2e
.editorconfig  .nvmrc
README.md  LICENSE  CONTRIBUTING.md  CODE_OF_CONDUCT.md (if the owner chooses a contact)
SECURITY.md  CHANGELOG.md  AGENTS.md  THIRD_PARTY_NOTICES.md
.github/              workflows, issue and pull request templates, dependabot
maintainers/          status.md, history.md, roadmap.md, upstream-sync.md, macos-qa.md,
                      release.md, name-proposal.md, the GeForce NOW research, archive/
scripts/              check-versions.py
docs/                 user documentation site (not moved)
dataParser/           game data generator (not moved)
ipc/                  contract between the two processes, imported only as @ipc/...
main/
  src/
    app/              main.ts, AppTray, AppUpdater, RemoteLogger
    server/           server, proxy, request guards, file uploads
    host-files/ platform/ shortcuts/ vision/ windowing/    (as today)
  specs/              main's unit tests, with their own vitest config (step 2, done)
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

Steps, one PR each, in the order they run:

- **Step 1, done (#90):** root `package.json` with the common commands, `.editorconfig`, `.nvmrc`; CI calls the root commands.
- **Step 8, documents and scripts:** see "Current execution order".
- **Step 2 (done, #96):** `main/specs` with a vitest config; the nine main tests moved there; the renderer no longer imports from `main`.
- **Step 3:** `@ipc` alias in `main` as well; replace the 16 relative imports, the inline type import, and the relative imports of the tests moved in step 2. Only after step 2.
- **Step 4:** `main/src/app` and `main/src/server`. Rename the coverage threshold keys of moved folders and files in `main/vitest.config.mts`.
- **Step 7a:** `main` on the ESLint 9 flat config. The ESLint packages go to `devDependencies`, not `optionalDependencies`, because the optional dependencies of `main` are packaged with the app.
- **Step 5:** renderer logic out of `web/`: `data`, `config`, `host`, `prices`, one PR per folder; then `trade` and `filters` in one PR. Rename the coverage threshold keys of moved folders in `renderer/vitest.config.ts` (`src/parser/**`, `src/web/price-check/trade/**`, `src/web/price-check/filters/**`).
- **Step 6:** `web/` becomes `widgets/`, `web/ui` becomes `ui/`, the three root files go to `app/`.
- **Step 7b:** a lint rule (`no-restricted-imports`) for the boundaries: the logic folders import no `.vue` file and nothing from `widgets/`; `main` and `renderer` never import each other; `ipc` imports neither.
- **Step 9:** the rename, only if the owner decides a name (`README.md`, "Name proposal").
- **Step 10, decided on 2026-12-10: no npm workspaces.** The three lockfiles stay. Reasons: it is not a move; it needs at least 14 edits that change behaviour; electron-builder would have to package hoisted dependencies; the `patch-package` paths would change; Dependabot's directories would change. This list is the only record of that evaluation.

Rules for this phase:

- A move PR contains `git mv` and import path changes only. No logic changes, so history follows the files.
- Before each move PR the fork is synced with upstream, so that no upstream change is waiting for the old path.
- Every moved or removed upstream path is added to the path table in [`upstream-sync.md`](upstream-sync.md). Files that exist only in the fork need no row.
- Not moved, because upstream changes them most and the fork has no reason to: `renderer/public/data` (802 of the file changes in upstream's last 300 commits), `renderer/public/images`, `dataParser/`, `renderer/specs`.
- The cost: upstream changed files under `web/price-check` 268 times in those 300 commits. A moved file still merges, because git follows renames. A file that phase 17 splits does not, and its upstream changes are then ported by hand.
- Each PR passes the full local checks and the 8 GitHub checks. Steps 2, 4 and 7a also need the Build workflow on the three operating systems.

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

- One ESLint flat config for `main` and the renderer (phase 16, step 7a). Add `max-lines` (800), `max-lines-per-function` and `complexity` as warnings, and make them errors once the files above are done.
- Coverage thresholds in `vitest.config.ts` at today's values, so coverage cannot drop; raised as files are split. Goal: 80 % of lines in `parser`, `trade`, `filters`, `config` and `prices`.
- One pass with `knip` (run with `npx`, not installed) for unused files, exports and dependencies. Remove the unused strings `widget_menu.capture_*` and `trade_result.getting_price*`.
- Each `TODO`/`FIXME` is fixed, turned into an issue on the fork, or deleted. Each lint suppression gets a reason or is removed.

Not in this phase: changes of behaviour, another framework, another state library.

Done when no source file is over 800 lines, the lint limits are errors, and the coverage goal is met.

## The first release

After phases 16 and 17, so that the first release is built from the final structure.

- `maintainers/release.md` finished from the first real release, with the version policy.
- The owner has decided the product name or chosen to release without a rename (a rename after a release needs a migration).
- The OpenSSF Best Practices Passing badge: the owner registers on bestpractices.dev and the passing criteria are met (closes Scorecard alert 64).
- Packaged builds for Windows, macOS, and Linux, each started on its system.
- Tag-triggered workflows, release artifacts, update metadata, and bundled OCR assets checked.
- The documentation site and setup instructions checked against the published artifacts.
- Every product rule in `AGENTS.md` checked against the shipped behaviour and the documents.
- Published only on the fork, after the checks pass and the release contents are reviewed.

## Pre-release, experimental phase

- A review of the interface against three design guides, keeping the current look and feel.
- Feature research: done on 2026-12-10, not yet written down in the repository; the plan is still to be written.
- A plan for the pre-release.

## Backlog

Open leads from the archived reviews, each checked against `history.md` and the current code on 2026-12-10. Not ordered. The other Part B items of the assessment (appendix 1, section 8, and the appendix 2 bug table) are unconfirmed source-reading leads; they are not tracked here.

From [`archive/technical-assessment-2026-12-10.md`](archive/technical-assessment-2026-12-10.md):

- **B6** (appendix 2): a superseded search that fails still writes `error.value`, so its error shows over the current item's results. The catch block in `trade-api.ts` still lacks the search-id check.
- **B13** (appendix 2): HTTP 429 and the restriction time reported by the trade site are ignored; only the hit count is synced (`trade/common.ts`). `renderer/src` has no 429 or `Retry-After` handling.
- **B5** (appendix 2), the part #77 left: a failed first load no longer leaves the lookups as stubs, but `load(true)` always returns counts, so the failure branch of `ReloadTradeData.vue` is unreachable and a failed reload reads as "no new data".
- **B-3 and B-5** (appendix 1), `main/src/host-files/GameLogWatcher.ts`: turning log reading off and on again with the same path does not watch the log again, and a failed open is not retried; a rejected read leaves `isReading` set, and a truncated log is not handled.
- **B7** (appendix 2), `renderer/src/web/background/TradeData.ts`: refreshed trade data is accepted only when both the item count and the stat count grow.
- **B9** (appendix 2), `renderer/src/parser/Parser.ts`: every socket character is replaced with `#` before `W` is counted, so the white-socket count is always 0.
- **B10** (appendix 2), `renderer/src/web/price-check/trade/pathofexile-trade.ts`: the comment says "sort in descending order", the comparator sorts ascending, so the smallest socket count is picked.
- **B-16** (appendix 1), `main/src/host-files/FileWriter.ts`: `openChannel` for the client log is not awaited, so the first event is dropped.
- **B-21** (appendix 1), `main/src/host-files/ConfigStore.ts`: any read error is reported as "no config".
- **B-15** (appendix 1), `main/src/vision/link-main.ts`: OCR start-up errors are swallowed, so the user is told `capture-failed`.
- **B-7** (appendix 1), `main/src/server.ts`: `--listen` without `=` throws and the overlay never loads.
- **B-2** (appendix 1), `main/src/main.ts`: `os.release` is logged without being called. **B-10** (appendix 1), `ipc/HostEnvironment.ts`: `\bgfn\b` matches unrelated window titles.

From [`archive/upstream-audit-2026-12-10.md`](archive/upstream-audit-2026-12-10.md), "Not done, with the reason":

- Upstream issue 471, second symptom: unique stats shown as "Roll is not variable" for text without roll ranges. Needs the roll range of every unique modifier.
- Upstream issue 310: chaos damage is not part of weapon DPS. Needs the game's "Chaos Damage" label in each language, exported with `dataParser`.
- Upstream issue 229: mouse buttons as hotkeys. Needs a new hotkey model.
- Upstream issue 367: `@last` anywhere in a chat command.

From the feature review (`history.md`):

- Two sample items in `renderer/specs/Parser/items.ts` use names the current game data no longer has (a tablet base and a waystone modifier), so they parse as unknown.

Already planned elsewhere, so not listed: tests for the config migrations (phase 17, `Config.ts`), the unused translation strings (phase 17, `knip` pass). Unit tests of `createTradeRequest` (`pathofexile-trade.ts`) came from upstream and were extended in #49 and #67; `Parser/ocr-text.test.ts` (#54) calls it too.

## Security and dependency update policy

Moves to `CONTRIBUTING.md` in the next documents PR.

- Dependabot may propose major updates. Keep major framework/runtime/tooling updates isolated; inspect migration notes and validate the app behavior, packaging, and supported Node/Electron targets before merging.
- For each update, inspect changelogs and lockfile scope; run pre-commit, main and renderer lint/typecheck/build, renderer tests, OCR model verification, and relevant packaging checks. Add platform build checks when runtime or Electron packaging dependencies change.
- Check the GitHub alert again after each merge. Do not approve/merge dependency PRs based on CI alone when the change affects Electron, native modules, packaging, OCR, capture, input, or platform integration.
- Dismiss an alert only with a written reason in the PR row in `history.md`; never dismiss to reach zero.
- Do not enable auto-merge.
