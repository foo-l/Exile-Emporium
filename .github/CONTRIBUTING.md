# Contributing

Exile Emporium is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), which was derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Issues and pull requests here are for this fork only. For help with the app, see [SUPPORT.md](SUPPORT.md). Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## How the app is built

- `main/`: the Electron main process. Hotkeys, clipboard, game window tracking, the overlay window, the local server and OCR.
- `renderer/`: the overlay interface, a Vue 3 app that runs inside the Electron window.
- `ipc/`: the types both processes share.
- `docs/`: the documentation site (VitePress).
- `dataParser/`: a Python pipeline that generates the game data in `renderer/public/data`. It is not part of the app build.

`main` and `renderer` depend on each other; one cannot run without the other. Each has its own `package.json` and `node_modules`. The root [`AGENTS.md`](../AGENTS.md) holds the rules of the repository, and of `ipc/` and `scripts/`; `main/`, `renderer/`, `docs/`, `dataParser/`, `maintainers/` and `.github/` each have an `AGENTS.md` with the commands and rules of that part.

## Setup

Use the Node version in [`.nvmrc`](../.nvmrc), then from the root of the repository:

```shell
npm run setup        # npm ci in main and renderer
```

On macOS this compiles the overlay library and needs the Xcode command line tools (`xcode-select --install`).

To run the app in development mode, start the interface first, then the main process in a second shell:

```shell
npm run dev --prefix renderer
npm run dev --prefix main
```

The CI workflows are the reference for every command: [`workflows/test.yml`](workflows/test.yml) and [`workflows/main.yml`](workflows/main.yml).

## Root commands

From the root. Most run the command of the same name in `main` and then in `renderer`; `test:e2e` runs only in `renderer`:

```shell
npm run lint
npm run check-types
npm run format
npm run build
npm test               # unit tests of both
npm run test:coverage  # the same with coverage thresholds, as CI runs them
npm run test:e2e       # interface tests; needs the build, and once `npx playwright install chromium` in renderer
npm run package        # setup, build, then the electron-builder package of main
```

`npm run verify:ocr-models --prefix main` loads every OCR language in the built worker; run the build first. The pre-commit hooks in `.pre-commit-config.yaml` check whitespace, the version fields, lint, format and types (`pre-commit run --all-files`).

## Tests

A pull request that adds or changes behaviour adds or updates automated tests for it: Vitest in `main` and `renderer`, Playwright for the interface, pytest in `dataParser`. A bug fix comes with a test that fails without the fix. Coverage must not drop below the thresholds.

- `main`: `npm test` in `main/` runs the build-script tests with `node --test`, then the vitest tests in `main/specs`. One file: `npx vitest run specs/<name>.test.ts` in `main/`.
- Coverage: `npm run test:coverage` fails when coverage drops below the thresholds in `main/vitest.config.mts` and `renderer/vitest.config.ts`. After adding tests, `COVERAGE_RATCHET=1 npm run test:coverage` in the package raises them; commit that.
- `renderer` unit tests: `npx vitest run` in `renderer/`, or one file with `npx vitest run specs/<path>`.
- `renderer` interface tests: `npm run build --prefix renderer`, then `npm run test:e2e`. They drive the built interface against a fake host with Playwright.
- `dataParser`: pytest from `dataParser/` in a Python 3.12 venv; see [dataParser/AGENTS.md](../dataParser/AGENTS.md). CI runs them in the `Data parser tests` job.
- `docs`: `npm ci`, then `npx vitepress build` in `docs/`. The root `npm run setup` does not install `docs`.

## Building a package

```shell
npm run package
```

It runs `npm run setup` (a clean `npm ci` in `main` and `renderer`), `npm run build`, then `npm run package --prefix main`. The installers are written to `main/dist`. To sign on macOS with a distribution certificate, so that other users can install without errors, set `CSC_NAME="Certificate name in Keychain"` before the command.

The fork's releases so far are pre-releases, the newest v0.17.0-beta.3 of 2026-12-11; releases follow [`maintainers/release.md`](../maintainers/release.md). A `v*` tag runs the Build workflow, which packages on Windows, macOS and Linux and publishes to a draft release. The app version must be the same in `main/package.json`, `main/package-lock.json`, `README.md`, the version list of the bug form and `docs/.vitepress/config.js`; `python3 scripts/check-versions.py` checks it.

## Rules for features

These come from the product rules in [AGENTS.md](../AGENTS.md); read them before planning a change.

- Every feature follows Grinding Gear Games' Terms of Use and the "API Policies and Third-Party Requirements" in the [developer docs](https://www.pathofexile.com/developer/docs). One hotkey press is manual, does one thing and sends at most one action to the game. Nothing sends input to the game from a timer, a file change or the screen contents. The screen or the clipboard is read at most once per press. The app never reads game memory or network traffic and never changes game files.
- Windows, macOS and Linux get the same features.
- OCR is experimental and off by default. It runs only through the existing item hotkey, on the next press after a failed clipboard read. Do not add a separate capture action, and do not turn OCR on for the user.
- Italian is out of scope for now. It will come as one complete phase (interface, OCR model, parser, trade site, item data); do not add parts of it.
- Keep the credit to Exiled Exchange 2 and Awakened PoE Trade in `README.md` and `LICENSE`.

## Pull requests

- Check the open pull requests first, so work is not done twice.
- One small pull request per roadmap phase or step ([`maintainers/roadmap.md`](../maintainers/roadmap.md)). Do not mix a rename, repository setup and a feature in one pull request.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`, `refactor:`, `perf:`.
- The checks `Lint & Format`, `Tests` and `Data parser tests` must pass before a merge.
- Say in the description which commands you ran and on which platforms you tried the change. Do not claim a platform or GeForce NOW works without having run it there.
- When a change makes the root `AGENTS.md` or a part's `AGENTS.md` wrong, fix it in the same pull request. Sub-folders get no `AGENTS.md`.
- The maintainer adds a row for every merged pull request to [`maintainers/history.md`](../maintainers/history.md).

## Changes from upstream

Changes from upstream come in only through the procedure in [`maintainers/upstream-sync.md`](../maintainers/upstream-sync.md). Upstream is read-only: nothing is pushed, opened or commented there. When this fork moves or removes an upstream file, add a row to the path table in that file.

## Dependency updates

- Dependabot may propose major updates. Keep each major framework, runtime or tooling update in its own pull request; read the migration notes and check the app, packaging and the supported Node and Electron versions before merging.
- For each update, read the changelog and the lockfile change, and run pre-commit, lint, type check and build of `main` and `renderer`, the tests, the OCR model check and the relevant packaging checks. Add the Build workflow on the three systems when a runtime or Electron packaging dependency changes.
- Check the GitHub alert again after each merge. Do not merge on CI alone when the change touches Electron, native modules, packaging, OCR, capture, input or platform integration.
- Dismiss an alert only with a written reason in the pull request's row in `maintainers/history.md`; never dismiss to reach zero.
- Auto-merge stays off.
