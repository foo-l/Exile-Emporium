# Fork roadmap

What is ahead, in order. Product rules are in [`AGENTS.md`](../AGENTS.md); the current checkpoint and the items waiting for the owner are in [`status.md`](status.md); finished work is in [`history.md`](history.md).

## Current execution order (updated 2026-12-11)

One PR at a time. Each PR has a row in `history.md`. The upstream sync is prepared next to the phases by the workflow `upstream-sync.yml` every 30 minutes: it pushes a branch and opens an issue, and a person opens the pull request ([`upstream-sync.md`](upstream-sync.md)).

1. **Phase 16, repository and folder structure: active.** Step 1 is merged (#90). Then, in this order:
   1. **Documents and scripts** (step 8, widened and done first):
      - #91, merged: the maintainer records moved to `maintainers/`.
      - #94: `status.md` for the current state, `history.md` as the record, this roadmap with only what is ahead.
      - Agent guidance: the root `AGENTS.md` and one `AGENTS.md` in each part (`main`, `renderer`, `docs`, `dataParser`, `maintainers`, `.github`), each with a `CLAUDE.md` that imports it (`@AGENTS.md`), and none in sub-folders (#95 had put one in every hand-maintained folder). The documentation site excludes these files.
      - Done: a shorter `README.md`; the name proposal moved to `maintainers/name-proposal.md`.
      - The documentation site, merged (#158 to #160, #162): every page in the sidebar, a real home page, setup pages per system and for GeForce NOW with the research moved to `maintainers/`, troubleshooting, and corrections.
      - Before v0.17.0: the "Needs a decision" items of `THIRD_PARTY_NOTICES.md` (licence texts and lint tools done in #145 and #136, Friz Quadrata removed in #185, the notices of the OCR runtime shipped since #186; the open items are listed in that file). The dry run of `maintainers/release.md` and its one-time fork settings were done before the first release (2026-12-11).
   2. **Tests** (owner request, 2026-12-10): a plan per area, then small PRs. Code step 2 (main gets its own test runner) comes first, then coverage measurement in CI with a ratchet, the dataParser tests in CI, and tests for the riskiest behaviour: trade requests and rate limits, config migration, the local server guards, the hotkey and OCR decisions, the parser.
   3. **Code steps**, in this order (mapped on 2026-12-10; this list is the only record of the mapping): 2, 3, 4, 7a, 5, 6, 7b. Step 9 (the rename) was moved ahead of them and is done: the fork is called Exile Emporium since 2026-12-11. Step 10 was evaluated and is not done. Details under "Phase 16".
2. **Phase 17, refactoring** of the largest files, once they are in their final folders.
3. **v0.17.0, the first normal release**, with release validation on Windows, macOS, and Linux. The rename is done, and v0.17.0-beta.2, the first release under the new name, was published on 2026-12-11, and v0.17.0-beta.3, with the game data for version 1.0, the same day. The first release, the pre-release v0.17.0-beta.1, was published on 2026-12-11 under the old name and deleted the same day, after v0.17.0-beta.2 was published (see "The first release").
4. **A pre-release, experimental phase.** The interface review, the feature research and the plan are written ([`prerelease-plan.md`](prerelease-plan.md)). Its steps are small pull requests in the renderer and the documentation; they do not wait for the code steps of phase 16 or for phase 17, and are worked on from 2026-12-11. Which release carries them is question 1 of the plan's section 7; The code of `master` at `d26bf0fb` has none of them.

5. **The 23 features of 2026-12-24** ([`feature-plan.md`](feature-plan.md)): the owner asked for all of them on that day. They are built in batches next to the items above, one pull request per batch.

## Planned phases (written 2026-12-10)

Numbers in these plans were measured on `master` at `2323d0ed` unless a step says otherwise.

### Phase 16: repository and folder structure

What is wrong today (read on 2026-12-10, after #91):

- `main`, `renderer` and `docs` are three npm projects with three lockfiles. Since #90 a root `package.json` runs the common commands in `main` and `renderer`.
- `ipc/`, the code shared by both processes, is not a package. Since #178 both processes import it only as `@ipc/...`.
- `main` is linted with an ESLint 8 legacy config (`main/.eslintrc.cjs`), the renderer with a flat config.
- In `renderer/src/web`, logic and interface are mixed. `price-check` holds 64 files: trade requests, filters and rate limits sit next to the Vue components. Access to the game data lives under `assets/`.
- There is no `CODE_OF_CONDUCT.md`. `.github/FUNDING.yml` points to the Patreon of Awakened PoE Trade; the owner decides what it should say.

Target:

```text
package.json          root commands (#90): setup, lint, check-types, format, build, test, test:coverage, test:e2e, package
.editorconfig  .nvmrc
README.md  LICENSE  CHANGELOG.md  AGENTS.md  CLAUDE.md  THIRD_PARTY_NOTICES.md
.github/              workflows, issue and pull request templates, dependabot, CONTRIBUTING.md,
                      SECURITY.md, SUPPORT.md, CODE_OF_CONDUCT.md (if the owner chooses a contact)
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
- **Step 3 (done, #178):** `@ipc` alias in `main` as well; it replaced the relative imports in `main/src` and `main/specs`.
- **Step 4:** `main/src/app` and `main/src/server`. Rename the coverage threshold keys of moved folders and files in `main/vitest.config.mts`.
- **Step 7a:** `main` on the ESLint 9 flat config. The ESLint packages stay in `devDependencies`: electron-builder packages the optional dependencies of `main` with the app.
- **Step 5:** renderer logic out of `web/`: `data`, `config`, `host`, `prices`, one PR per folder; then `trade` and `filters` in one PR. Rename the coverage threshold keys of moved folders in `renderer/vitest.config.ts` (`src/parser/**`, `src/web/price-check/trade/**`, `src/web/price-check/filters/**`).
- **Step 6:** `web/` becomes `widgets/`, `web/ui` becomes `ui/`, the three root files go to `app/`.
- **Step 7b:** a lint rule (`no-restricted-imports`) for the boundaries: the logic folders import no `.vue` file and nothing from `widgets/`; `main` and `renderer` never import each other; `ipc` imports neither.
- **Step 9 (done):** the rename to Exile Emporium, the name the owner chose on 2026-12-11 after turning down "Lioneye Exile Trade", in three PRs: app id, package name and settings folder with a one-time copy of the old settings (the copy was merged before, #179); the name in the app in every language; the documentation and repository files. The repository is renamed to `foo-l/Exile-Emporium`. The record is in [`name-proposal.md`](name-proposal.md).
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
- A second pass with `knip` (run with `npx`, not installed) when the files above are split; the first one was #273.
- Each `TODO`/`FIXME` is fixed, turned into an issue on the fork, or deleted. Each lint suppression gets a reason or is removed.

Not in this phase: changes of behaviour, another framework, another state library.

Done when no source file is over 800 lines, the lint limits are errors, and the coverage goal is met.

## The first release

The first release was the pre-release v0.17.0-beta.1, published on 2026-12-11, the day the game launched. The owner set that date, so it came before phases 16 and 17 were finished, and under the old name, because no name was picked in time (`maintainers/release.md`, "First release"). It was not run against the game, its Windows and Linux packages were not started, and no update from a published release was run. The owner had it deleted on 2026-12-11, after v0.17.0-beta.2 was published; its tag is kept.

What v0.17.0, the first normal release, needs. It waits for these, not for the remaining code steps of phase 16 or for phase 17:

- The rename: done on 2026-12-11, the fork is called Exile Emporium ([`name-proposal.md`](name-proposal.md)). The beta went out without it, so the rename came with a migration: the app copies the old settings once (#179), and copies of the beta are expected not to update in place across the change of app id on macOS and Windows (inferred, not tested). v0.17.0-beta.2, the first release under the new name, was published on 2026-12-11 ([`release.md`](release.md), "Result of v0.17.0-beta.2").
- The "Needs a decision" items of `THIRD_PARTY_NOTICES.md` settled (`maintainers/release.md`, "First release").
- The OpenSSF Best Practices Passing badge: the owner registers on bestpractices.dev and the passing criteria are met (closes Scorecard alert 64).
- Packaged builds for Windows, macOS, and Linux, each started on its system.
- Tag-triggered workflows, release artifacts, update metadata, and bundled OCR assets checked.
- The documentation site and setup instructions checked against the published artifacts.
- Every product rule in `AGENTS.md` checked against the shipped behaviour and the documents.
- Published only on the fork, after the checks pass and the release contents are reviewed.

## Pre-release, experimental phase

The interface review, the feature research, the steps and the packaging of the pre-release are in [`prerelease-plan.md`](prerelease-plan.md), written on 2026-12-11. The review keeps the current look and feel. Open: the owner's answers to the questions of its section 7. The steps that wait for one of those answers are named there.

## Deferred plans

Written on 2026-12-11 at the owner's request and not started. Each names what was done in its place and when to take it up.

- **Path of Exile 1 support**: [`poe1-plan.md`](poe1-plan.md). Full support is about 9 to 18 person-weeks plus a lasting cost on every upstream sync. In its place the app says that it prices Path of Exile 2 items only when it finds a Path of Exile 1 window.
- **An own price service**: [`price-service-plan.md`](price-service-plan.md). About 2 to 4 days of work, then uptime, poe.ninja's terms and a public contact are the fork's. In its place the price check window says when no price could be loaded.

## Backlog

Open leads from the archived reviews, each checked against `history.md` and the current code on 2026-12-10. Not ordered. The other Part B items of the assessment (appendix 1, section 8, and the appendix 2 bug table) are unconfirmed source-reading leads; they are not tracked here.

From [`archive/technical-assessment-2026-12-10.md`](archive/technical-assessment-2026-12-10.md): every lead is fixed. B5, B6, B7, B9, B-2, B-3, B-5, B-7, B-10, B-16 and B-21 were checked against the code on 2026-12-17 (#272 and #273); B10 is fixed in #297 and B-15 in #298.

From [`archive/upstream-audit-2026-12-10.md`](archive/upstream-audit-2026-12-10.md), "Not done, with the reason":

- Upstream issue 471, second symptom: unique stats shown as "Roll is not variable" for text without roll ranges. Needs the roll range of every unique modifier.
- Upstream issue 310: chaos damage is not part of weapon DPS. Needs the game's "Chaos Damage" label in each language, exported with `dataParser`.
- Upstream issue 229: mouse buttons as hotkeys. Needs a new hotkey model.
- Upstream issue 367: `@last` anywhere in a chat command.

From the work log of the pass on all code (issue 278, closed on 2026-12-24; the pass itself is #272 to #276):

- `dataParser`: `#% increased Strength Requirement` and its siblings say that higher is better in `stats.ndjson`. The renderer corrects only the flat requirement modifiers (`betterOf` in `renderer/src/web/price-check/filters/common.ts`).
- A few interface keys are used nowhere, some older tips quote English button names, and the tray menu is English only.
- A missing or damaged OCR language file still shows as a failed capture: it loads after the worker has started (#298 covers only the start).
- Not tested: a capture on Windows and Linux with raw pixels (#272).

From the work log of the buying experience (issue 279, closed on 2026-12-24; built in #275, #277, #284 to #286):

- Maximum price with "any currency": the app sends the number without a currency. That the trade site then compares in Exalted Orbs was not checked on the live site.
- Listings are not compared by DPS and defences: the listing's numbers and the item's can be based on different quality.
- The comparison adds up several lines of one modifier; hybrid modifiers were tested with made-up listings only.
- A saved search by name keeps the name of the language it was saved in and fails after a change of language.
- Seen in the game on 2026-12-17 and not changed: a modifier with a range shows as "Adds 8 to 8 Physical Damage"; the "Insta…" label of the listing type is cut off; the "No item text was copied" panel covers the game's tooltip.
- Left as it is after the audit of #286: `Edit` on a Map check opens the Item info page first; the Delve grid's Hide button never shows in the overlay window; a deleted default stash search cannot be brought back.

From upstream's bug reports of 2026-12-17 to 2026-12-22, read on 2026-12-24 and checked against the fork (#301 fixes upstream issues 1133, 1135 and 1136; upstream issues 1123, 1124 and 1125 were already fixed by the revert the fork took in #282):

- Upstream issue 1138: Headhunter's "When stealing #, instead…" corruptions are not recognized. The five stats exist with trade ids, but `#` is a monster modifier name and the parser fills in numbers only. `dataParser` has to write one matcher per name with its option value, as for "Allocates #"; it needs the name table of the game export and the option values of the trade site.
- Upstream issue 1140: a price check of Kurgal's Leash shows `Can't find "Techrod's Revenge"`. The app downloads `item-drop.json` from upstream's server (`renderer/src/web/background/Prices.ts`), so the names corrected in the repository's copy (#301) do not reach it. One unknown name makes the whole related-items block show the error. Six names of the copy match no item (`renderer/specs/data/item-drop.test.ts` lists them). This goes with [`price-service-plan.md`](price-service-plan.md).
- Augments in the item editor, left after #301: "ve(shouldn't see this)" for Legacy of Erian's Cobble, Idol of the Pharisee and Legacy of Hoghunt in every language (`zipHashAndValues` in `augment-builder.ts`); texts missing from some languages' data (the maximums are pinned in `renderer/specs/Parser/augment.test.ts`); a negative value for Stone Runes on bows and maces (Russian), Xipocado's Soul Core of Dominion (German, Spanish, Korean), Carved Cunning (Japanese, Traditional Chinese) and Rune of Consistency (Thai).
- The modifier header line with "fractured" or "desecrated" after the modifier name: Thai (#301) and Spanish accept it. Russian, German, Portuguese, Korean, Traditional Chinese, Japanese and French accept such words before the name only; where their clients put them is not known, and one real advanced copy of such an item per language would settle it. `dataParser` builds neither the Thai file nor the Spanish form of the line (`client_string_data.py` overrides `MODIFIER_LINE` for French only), so a regeneration of the Spanish client strings would lose it.
- A trap skill that is missing from the stat data is hidden without a warning since #301; a new searchable one needs its data entry.
- Upstream issue 1127: Windows 11 Smart App Control blocks the unsigned app. It needs a code-signing certificate; `docs/guide/windows.md` says the packages are unsigned but does not name Smart App Control.
- Upstream issue 1139: the price check circle is away from the cursor on Linux (Hyprland, XWayland). Not checked: it needs a Linux machine. The fork has Electron 45, which the reporter says fixes it.
- Upstream issue 1129: crash dumps on Windows 10 while the app seems fine. It may be the abort on quit that #293 fixed; the report has no stack.
- Upstream issue 1122 (title only, "Update FilterBlade text to be full length"): the button in `ItemCheckLinks.vue` is labelled `filter`.

From the feature review (`history.md`):

- Two sample items in `renderer/specs/Parser/items.ts` use names the current game data no longer has (a tablet base and a waystone modifier), so they parse as unknown.

Already planned elsewhere, so not listed: tests for the config migrations (phase 17, `Config.ts`), the unused translation strings (phase 17). Unit tests of `createTradeRequest` (`pathofexile-trade.ts`) came from upstream and were extended in #49 and #67; `Parser/ocr-text.test.ts` (#54) calls it too.

## Security and dependency update policy

In [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md), "Dependency updates".
