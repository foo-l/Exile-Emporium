# Agent instructions

Before changing this repository, read [`maintainers/status.md`](maintainers/status.md) and [`maintainers/roadmap.md`](maintainers/roadmap.md). "Product requirements" below is the single list of product rules. `status.md` holds the current checkpoint, open work, and the items waiting for the owner. [`maintainers/history.md`](maintainers/history.md) records every PR with its validation.

Before changing a part (`main/`, `renderer/`, `docs/`, `dataParser/`, `maintainers/`, `.github/`), read the `AGENTS.md` of that part.

## Repository and collaboration rules

- This is the user's fork: `foo-l/Exile-Emporium` (Exile Emporium, a fork of `Kvan7/Exiled-Exchange-2`). Keep `Kvan7/Exiled-Exchange-2` read-only. Create branches, PRs, merges, Pages changes, repo setup, and releases only on the fork.
- Changes from upstream come in only through the procedure in [`maintainers/upstream-sync.md`](maintainers/upstream-sync.md).
- Check the fork's open PRs before opening a PR; avoid duplicate fixes and overlapping work.
- Work one roadmap phase at a time. Finish and merge the active phase before starting the next branch, based on the latest fork `master`.
- The user authorized autonomous merges. Before merging, inspect the final diff and every required check; merge only if all required checks pass.
- Keep PRs small, coherent, and limited to their named phase or step. Do not mix unrelated work, such as a rename, repository setup, and a feature, in one PR.
- Never claim platform or GeForce NOW compatibility without evidence from the relevant runtime. State what was tested and what remains unverified.
- Agent guidance is this file plus one `AGENTS.md` in each part: `main/`, `renderer/`, `docs/`, `dataParser/`, `maintainers/` and `.github/`. Each stays under 200 lines and has a `CLAUDE.md` beside it that only imports it (`@AGENTS.md`). A rule goes into the file of the part it belongs to; sub-folders get no such files. When a change makes one of these files wrong, fix it in the same PR.
- Once a week, and after every game patch, do the game data check of [`maintainers/game-data.md`](maintainers/game-data.md) and add a row to its log: the experience tracker, the map check, the stash search and the item data rest on game facts that change.
- Keep the dependency and security automation, the required CI checks, branch protection, Pages, agent guidance, and the setup and release documents working and accurate on the fork.

## Product requirements

- Every feature follows Grinding Gear Games' Terms of Use and the "API Policies and Third-Party Requirements" in the [developer docs](https://www.pathofexile.com/developer/docs). Check a feature against them before planning it. In short: a hotkey press is manual, does one function, and sends at most one action to the game; nothing sends input to the game from a timer, a file change, or screen contents; the screen or clipboard is read at most once per key press; users know what the app reads; the app never reads game memory or network traffic and never modifies game files.
- Windows, macOS, and Linux must have the same features and user journeys. Platform-specific guidance may differ only where OS permissions or capture behavior require it.
- Users should need only basic platform actions. Automate setup and bundle required runtime/data where licensing and release size allow.
- OCR is experimental, off by default, user-disableable, and invoked only through the existing item hotkey: when the clipboard read fails and OCR is enabled, the next press of that hotkey reads the screen. One press never reads both the clipboard and the screen. Never add a separate capture-text action or silently enable OCR. The one other way in is a picture the player pastes or drops into the menu's paste box: it reads no screen and needs no screen permission, works only while OCR is on, and one paste reads one picture. A screen read looks first for a QR code drawn by the fork's own bridge page (`docs/`): if one is on the screen, its text is the item text and no OCR runs. It is the same press and the same single read.
- A console stream (the picture of a PS5 or Xbox in a window on the computer; the `consoleStream` setting, off by default, with the window title set by hand) is the one exception to the failed copy first: nothing can be copied there, so every press of the item hotkey reads the screen, still once per press and only with OCR on. The app sends no keys at all to such a window: stream clients turn keys into controller buttons. Console stream windows are never detected by title, because none of them names the game.
- The loot filter check reads the one `.filter` file whose path the user typed, only while that path is set and only when the settings arrive or an item is checked. It never writes, renames or creates a file there, and the file is not watched.
- A controller button, or two held together, can stand for the price check hotkey (the `gamepadPriceCheck` setting, off by default, experimental). The overlay polls the Gamepad API only to notice the press; a press does the same one function as the key, and the timer sends nothing by itself. The app cannot keep the button from the game.
- When the normal clipboard path fails, inform the user that experimental OCR is available. Detect the host OS and detect GeForce NOW on a best-effort basis through reusable shared code; use this for accurate guidance. GFN detection must not itself trigger screen-capture permission prompts.
- Italian is out of scope for now. The game has no Italian client, so Italian (interface, OCR model, parser, trade site, item data) will be done together in a later phase; do not add parts of it piecemeal.
- OCR has a bundled model for every app language. At runtime it loads only the resolved OCR language plus English (English alone when English is resolved). The language comes from the app locale or an explicit OCR override; the image language is not detected.
- Automatically detect and target PoE 1, PoE 2, and GeForce NOW host windows where available, and handle ambiguous matches safely. Keep a manual window-title override. Never request screen-recording permission only for detection.
- Current cloud investigation scope is GeForce NOW, and since 2026-12-24 (owner's request) console streams as above. Explore alternative GFN architectures; do not add support for other cloud providers unless the user changes scope.
- Preserve upstream attribution. Keep repository docs accurate for this fork and avoid AI-generated filler or session transcripts.

## Shared code and scripts

`ipc/` and `scripts/` are small and have no `AGENTS.md`; their rules are here.

- `ipc/` holds the types and small pure functions shared by `main/` and `renderer/`. It is not a package and runs in both Node and the browser: its files import only from each other, never `electron`, Node built-ins, npm packages, `main/` or `renderer/`.
- Both processes import it as `@ipc/...`. The alias is set in `main/tsconfig.json`, `main/vitest.config.mts`, `renderer/tsconfig.json` and `renderer/vite.config.mts`. One file imports it by relative path instead: `renderer/e2e/fake-host.ts`.
- Every message on the `/events` WebSocket is a member of the `IpcEvent` union in `ipc/types.ts`. Its name starts with its direction: `MAIN->CLIENT::`, `CLIENT->MAIN::`, `MAIN->OVERLAY::` or `OVERLAY->MAIN::`.
- A new `HostConfig` field must be filled in `getConfigForHost` (`renderer/src/web/Config.ts`) and read in the `CLIENT->MAIN::update-host-config` handler (`main/src/main.ts`).
- No lint or format script covers `ipc/`, and the lint, format and type-check hooks of pre-commit start only for files under `main/` or `renderer/`. After a change in `ipc/`, run `npm run check-types` from the root: each type check covers the `ipc/` files its package imports.
- The tests of `ipc/` code are in `renderer/specs` and, for `OcrLanguage.ts`, in `main/specs`. Only the renderer's coverage run counts `ipc/` (`renderer/vitest.config.ts`).
- `scripts/` holds repository scripts that belong to no package build. `scripts/check-versions.py` (pre-commit hook `check-version-consistency`) fails unless the app version, with its pre-release part, is the same in `main/package.json`, `main/package-lock.json`, the installer file name in `README.md`, the first version of the dropdown in `.github/ISSUE_TEMPLATE/bug-report.yml` and `appVersion` in `docs/.vitepress/config.js`. Run it with `python3 scripts/check-versions.py`.
- A script resolves its paths from the repository root (`Path(__file__).resolve().parent.parent`), not from the current folder. Moving or renaming one needs `.pre-commit-config.yaml` and every document that names it updated, and a row in the path table of `maintainers/upstream-sync.md` when the file came from upstream.

## Verification

- Run relevant tests, type checks, lint, and builds for changes. Do not report a check as passing unless its output was observed.
- A PR that changes what users see or get (the app, its data, its documentation site, where upstream's changes come from) adds a line that ends with its number to `## [Unreleased]` of `CHANGELOG.md`, in the same PR.
- Record each PR's local validation, live-platform limits, GitHub check results, and merge status as a row in `maintainers/history.md`, and update `maintainers/status.md` when the checkpoint changes.
