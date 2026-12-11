# Status

The current checkpoint of the fork, what comes next, what waits for the owner, and the last observed state. Product rules are in [`AGENTS.md`](../AGENTS.md); every merged PR is in [`history.md`](history.md); the plan is in [`roadmap.md`](roadmap.md).

Last updated: 2026-12-11.

## Current checkpoint

- **Phase 15, reports from GitHub: done** (#83 to #89). 2 of 44 reports are open and no code change closes them: Scorecard `Maintained` (alert 63) can close from 2027-03-07, when the repository is 90 days old, if Scorecard still finds recent activity; Scorecard `CII-Best-Practices` (alert 64) needs an OpenSSF Best Practices *Passing* badge (registration on bestpractices.dev and meeting the passing criteria); registration alone gives "in progress" and the alert stays open.
- **Phase 16, repository and folder structure: active.** Step 1 (root commands) merged in #90. Step 8 (documents and scripts) was widened and is done first: #91 moved the maintainer records to `maintainers/`; #94 split this file from `history.md` and left `roadmap.md` with only what is ahead; #95 gives every hand-maintained folder an `AGENTS.md`. Step 2 (main's own test runner) is done (#96). Tests, the owner's request of 2026-12-10: the dataParser tests run in CI (#97), CI has coverage floors (#98), and #99 to #108, #110 and #112 add tests: unit tests went from 656 to 1056 (main 123, renderer 933), and 10 known bugs are recorded as expected fails. Step 8 is done for scripts and contributor files (#109, #111).

- **GGG developer policy: decided.** On 2026-12-10 the owner decided that the screen read moves to the next press of the hotkey and that every feature follows GGG's Terms of Use and developer policy (#93, rule in `AGENTS.md`).

## Next steps

In this order. Details are in [`roadmap.md`](roadmap.md), "Current execution order".

1. GGG developer policy fixes: the item hotkey reads the clipboard once per press (owner chose "wait, then read once" on 2026-12-11; "restore clipboard" goes for that hotkey), and the Heist gem hotkey reads the screen only with experimental OCR on.
2. Fixes for the 10 bugs recorded as expected fails, the trade rate limiter first (it ignores `Retry-After` and the restriction time, and can loop forever on a rule without its limit header), then the config store (saves not serialized, written in place) and the config upgrade gaps. One fix PR each.
3. More tests: the rest of the test plan (main on three systems in CI, trade requests, poe.ninja and leagues, property filters, game files, item editor, then the e2e journeys).
4. The rename, once the owner picks a name: a fork app id, settings folder and installer identity of its own, before the first release.
5. Updates and fullscreen (owner decisions of 2026-12-11): macOS automatic updates through the free ad-hoc signing experiment, with the "Error while checking for updates" bug fixed first; Windows fullscreen measured before anything is promised; the download page says what is tested.
6. A shorter `README.md`, and the documentation site: every page in the sidebar, a real home page, guides and troubleshooting per system and for GeForce NOW, docs built on every pull request.
7. The open items of [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), "Needs a decision": ship the licence texts of bundled code, `LICENSE` and the notices with the app; take the ESLint packages out of the package; libuiohook's LGPL terms; the fonts (owner).
8. The code steps of phase 16: 3, 4, 7a, 5, 6, 7b.
9. Phase 17, refactoring.
10. The first release, v0.17.0, a normal release with notes from `CHANGELOG.md`, following [`release.md`](release.md) (owner decision of 2026-12-11: timing left to the maintainer), with release validation on Windows, macOS, and Linux.
11. A pre-release, experimental phase: interface review, feature plan, pre-release plan.

## Waiting for the owner

- **Product name.** On 2026-12-11 the owner turned down coined names (Cambist and others) and asked for a Path of Exile name in the style of "Exiled Exchange" or "Awakened PoE Trade", with "Exchange" in it; a shortlist (Wraeclast, Sekhema, Divine and Perandus Exchange) was judged better, and names that mix in "exile" are being checked. Nothing is renamed. Phase 16 step 9 runs only if a name is decided. Recommended before the first release: with no release a rename costs little; after one it needs a migration ([assessment, appendix 3](archive/technical-assessment-2026-12-10.md)).
- **`.github/FUNDING.yml`** still points to `patreon: awakened_poe_trade`, the Patreon of Awakened PoE Trade, the project upstream was derived from.
- **Contact for code-of-conduct reports.** `CODE_OF_CONDUCT.md` is added only when the owner chooses one.
- **Right to redistribute two bundled fonts** in `renderer/src/assets/font`: `FrizQuadrataITC-Hinted.ttf` (its metadata names ParaType and the licence at `http://www.paratype.com/eula`, a commercial EULA) and the four Fontin files (`Fontin-Bold-Hinted.ttf`, `Fontin-Italic-Hinted.ttf`, `Fontin-Regular-Hinted.ttf`, `Fontin-SmallCaps-Hinted.ttf`), which have no licence file in the folder.
- **An OpenSSF Best Practices Passing badge**: registration on bestpractices.dev and meeting the passing criteria. Only the Passing badge closes Scorecard alert 64; registration alone does not.
- **A live game session on macOS**, native and through GeForce NOW, following [`docs/gfn-feasibility.md`](../docs/gfn-feasibility.md).
- **Italian**, as one later and complete phase (`AGENTS.md`).
- **The cloud upstream-sync task** (the weekly scheduled agent that follows [`upstream-sync.md`](upstream-sync.md)): whether to remove its two default connectors. Its settings are not visible from the repository.

## Last observed state (2026-12-10)

Read with `gh api` GET on the fork (the upstream comparison on `Kvan7/Exiled-Exchange-2`), except the test counts (#90 row in `history.md`) and the patch (checked locally).

- **`master` at `f51cf1ba`** (merge of #91): Test, CodeQL, GitHub Actions Security (zizmor), OpenSSF Scorecard and Docs passed.
- **Build on `bb58e1d2` (#89), `fd7d6aac` (#86), `27f5a6df` (#90) and `f51cf1ba` (#91):** `renderer`, `package (ubuntu-22.04)` and `package (windows-2025)` passed; `package (macos-15)` was cancelled with no runner assigned, so each run is marked failed. The last Build with a macOS package was on `50d8d6a9` (#87).
- **Tests at #90:** 646 unit tests, 3 build-script tests, 18 interface tests. On `269dee05` (#112, 2026-12-11): main 14 files, 119 passed and 4 expected fails; renderer 43 files, 925 passed, 6 expected fails, 2 skipped.
- **Open reports:** 2 code scanning (Scorecard alerts 63 and 64), 0 Dependabot, 0 secret scanning.
- **Releases:** the fork has 0 releases.
- **Branch protection on `master`:** required checks `Lint & Format`, `Tests` and `Data parser tests` (the third since #97); force pushes and deletion blocked; not enforced for admins.
- **Upstream:** the fork is 0 commits behind `upstream/dev` (`d0cd3edf`).
- **Patch:** `main/build/app-builder-lib+26.18.0.patch` is applied to the installed `app-builder-lib` 26.18.1 (reverse dry run of the patch succeeds).

## Known limits that still hold

- Nothing in the fork has been run against the game on any platform. Hotkeys, the clipboard path, the OCR fallback on a real frame and overlay attachment are covered only by tests with stand-ins (`history.md`, feature review).
- No live GeForce NOW session has been run. The real GeForce NOW window title is unobserved, and capture, overlay, hotkeys and OCR through GeForce NOW are unverified (#9, #10, #61). The full list of what to measure is in [`docs/gfn-feasibility.md`](../docs/gfn-feasibility.md).
- No packaged build has been started on Windows or Linux; CI only builds the packages. Validation so far is macOS arm64 with the development Electron binary or an unsigned package; no macOS signing identity is configured (#8).
- The macOS package has not been built in CI since #87 (`50d8d6a9`), before the tar 8 override of #86: the macOS job found no runner on the merges of #89, #86, #90 and #91. Only #86's macOS package was built and started locally.
- OCR has no tooltip cropping or image preprocessing; misreads on a real frame are expected and the review step is required. Recognition accuracy on game tooltips has not been measured for any language (#8, #54, #65).
- OCR interface strings exist in English only.
- Whether the default `advanced` copy chord still copies in the current game build is unverified; upstream now always sends plain Ctrl+C.
- macOS Screen Recording consent and Linux compositor capture cannot be validated by CI.
- On Linux Wayland, the overlay does not attach to a game window opened after start-up (#61).
- Price data comes from upstream's `api.exiledexchange2.dev` service.
- 10 known bugs are recorded as expected-fail tests (`bug:` comments in `main/specs` and `renderer/specs`; history rows #99 to #107).
- The fork shares its package name, user-data directory, installer identity and bundle id with upstream's build until a rename ([assessment, appendix 3](archive/technical-assessment-2026-12-10.md)).
