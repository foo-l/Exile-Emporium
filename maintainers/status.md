# Status

The current checkpoint of the fork, what comes next, what waits for the owner, and the last observed state. Product rules are in [`AGENTS.md`](../AGENTS.md); every merged PR is in [`history.md`](history.md); the plan is in [`roadmap.md`](roadmap.md).

Last updated: 2026-12-11.

## Current checkpoint

- **Phase 15, reports from GitHub: done** (#83 to #89). 2 of 44 reports are open and no code change closes them: Scorecard `Maintained` (alert 63) can close from 2027-03-07, when the repository is 90 days old, if Scorecard still finds recent activity; Scorecard `CII-Best-Practices` (alert 64) needs an OpenSSF Best Practices *Passing* badge (registration on bestpractices.dev and meeting the passing criteria); registration alone gives "in progress" and the alert stays open.
- **Phase 16, repository and folder structure: active.** Step 1 (root commands) merged in #90. Step 8 (documents and scripts) was widened and is done first: #91 moved the maintainer records to `maintainers/`; #94 split this file from `history.md` and left `roadmap.md` with only what is ahead; #95 gives every hand-maintained folder an `AGENTS.md`. Step 2 (main's own test runner) is done (#96). Tests, the owner's request of 2026-12-10: the dataParser tests run in CI (#97), CI has coverage floors (#98), main's unit tests run on Windows, macOS and Linux (#124), and #99 to #108, #110, #112, #128 to #130, #132 to #135 and #144 add tests: unit tests went from 656 to 1247 passing (main 185, renderer 1062). The 10 bugs first recorded as expected fails are fixed (#116 to #119, #138 to #143); the newer tests record 15 others. Step 8 is done for scripts and contributor files (#109, #111).

- **GGG developer policy: done.** On 2026-12-10 the owner decided that the screen read moves to the next press of the hotkey and that every feature follows GGG's Terms of Use and developer policy (#93, rule in `AGENTS.md`). The item hotkey reads the clipboard once per press (#115) and the Heist gem hotkey reads the screen only with screen OCR on (#123).
- **Name: open.** On 2026-12-11 the owner chose "Lioneye Exile Trade" from a shortlist and turned it down the same day. Nothing is renamed. Two parked branches hold the parts that do not depend on the name: a one-time copy of the Exiled Exchange 2 settings into a settings folder of the fork's own, game detection that never picks the app's own window, and a credit with the GGG statement on the About page.
- **Release preparation.** Release files are published only from `v*` tag builds (#121); the version check accepts pre-releases (#122); every package ships the licence texts (#145) and no longer the lint tools (#136); macOS automatic updates are an experiment with ad-hoc signing (#127).

## Next steps

In this order. Details are in [`roadmap.md`](roadmap.md), "Current execution order".

1. The rename, once the owner gives a name: app id, package name and a settings folder of its own, with a one-time copy of the Exiled Exchange 2 settings; the name in the app in every language; then the documentation and repository files. Before the first release.
2. The documentation site: every page in the sidebar, a real home page, guides and troubleshooting per system and for GeForce NOW (in progress), and a shorter `README.md`.
3. Fixes for the 15 bugs recorded as expected fails (`bug:` comments in `main/specs` and `renderer/specs`), the data writer's session-name path first. One fix PR each.
4. The release rules: annotated tags, version and pre-release rules, a notes template, supported versions in `SECURITY.md`; a dry run on a test tag with a draft release on the fork.
5. More tests: the e2e journeys.
6. Fullscreen: Windows fullscreen measured before anything is promised; the download page says what is tested.
7. The open items of [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), "Needs a decision": libuiohook's LGPL terms; the fonts (owner).
8. The code steps of phase 16: 3, 4, 7a, 5, 6, 7b.
9. Phase 17, refactoring.
10. The first release, v0.17.0, a normal release with notes from `CHANGELOG.md`, following [`release.md`](release.md) (owner decision of 2026-12-11: timing left to the maintainer), with release validation on Windows, macOS, and Linux.
11. A pre-release, experimental phase: interface review, feature plan, pre-release plan.

## Waiting for the owner

- **Product name.** Earlier feedback: no coined names; a Path of Exile name in the style of "Exiled Exchange" or "Awakened PoE Trade"; Wraeclast, Sekhema, Divine and Perandus Exchange were judged better than the first list; "Lioneye Exile Trade" was turned down. The rename has to land before the first release: afterwards it needs a migration ([assessment, appendix 3](archive/technical-assessment-2026-12-10.md)).
- **Repository rename.** Whether `foo-l/Exiled-Exchange-2` becomes `foo-l/lioneye-exile-trade` or similar. A rename changes the update feed (`publish.repo`), the documentation address (GitHub does not redirect project Pages) and the cloud upstream-sync task; until then the repository keeps its name.
- **`.github/FUNDING.yml`** still points to `patreon: awakened_poe_trade`, the Patreon of Awakened PoE Trade, the project upstream was derived from.
- **Contact for code-of-conduct reports.** `CODE_OF_CONDUCT.md` is added only when the owner chooses one.
- **Right to redistribute two bundled fonts** in `renderer/src/assets/font`: `FrizQuadrataITC-Hinted.ttf` (its metadata names ParaType and the licence at `http://www.paratype.com/eula`, a commercial EULA) and the four Fontin files (`Fontin-Bold-Hinted.ttf`, `Fontin-Italic-Hinted.ttf`, `Fontin-Regular-Hinted.ttf`, `Fontin-SmallCaps-Hinted.ttf`), which have no licence file in the folder.
- **An OpenSSF Best Practices Passing badge**: registration on bestpractices.dev and meeting the passing criteria. Only the Passing badge closes Scorecard alert 64; registration alone does not.
- **A live game session on macOS**, native and through GeForce NOW, following [`docs/gfn-feasibility.md`](../docs/gfn-feasibility.md).
- **Italian**, as one later and complete phase (`AGENTS.md`).
- **The cloud upstream-sync task** (the weekly scheduled agent that follows [`upstream-sync.md`](upstream-sync.md)): whether to remove its two default connectors. Its settings are not visible from the repository.

## Last observed state (2026-12-11)

Read with `gh api` GET on the fork (the upstream comparison on `Kvan7/Exiled-Exchange-2`), except the test counts (run locally).

- **`master` at `020230c5`** (merge of #145).
- **Build:** a manual Build of the #145 branch (run 48696090170) passed `renderer` and the packages on windows-2025, macos-15 and ubuntu-22.04, and published nothing. The `macos-15` jobs often wait a long time for a runner.
- **Tests on `020230c5`:** main 20 files, 185 passed, 6 expected fails; build-script tests 5 passed, 1 skipped (it needs a renderer build); renderer 54 files, 1062 passed, 9 expected fails, 2 skipped. Both type checks pass.
- **Open reports:** 2 code scanning (Scorecard alerts 63 and 64), 0 Dependabot.
- **Releases:** the fork has 0 releases.
- **Branch protection on `master`:** required checks `Lint & Format`, `Tests` and `Data parser tests`; force pushes and deletion blocked; not enforced for admins. `Main unit tests` (three systems) and `Docs build` run on pull requests but are not required.
- **Upstream:** the fork is 0 commits behind `upstream/dev` (`d0cd3edf`).

## Known limits that still hold

- Nothing in the fork has been run against the game on any platform. Hotkeys, the clipboard path, the OCR fallback on a real frame and overlay attachment are covered only by tests with stand-ins (`history.md`, feature review).
- No live GeForce NOW session has been run. The real GeForce NOW window title is unobserved, and capture, overlay, hotkeys and OCR through GeForce NOW are unverified (#9, #10, #61). The full list of what to measure is in [`docs/gfn-feasibility.md`](../docs/gfn-feasibility.md).
- No packaged build has been started on Windows or Linux; CI only builds the packages. Validation so far is macOS arm64 with the development Electron binary or an unsigned package; no macOS signing identity is configured (#8).
- macOS automatic updates (#127) were tried once with a local test build on Apple silicon, not yet from a GitHub release.
- OCR has no tooltip cropping or image preprocessing; misreads on a real frame are expected and the review step is required. Recognition accuracy on game tooltips has not been measured for any language (#8, #54, #65).
- OCR interface strings exist in English only.
- Whether the default `advanced` copy chord still copies in the current game build is unverified; upstream now always sends plain Ctrl+C.
- macOS Screen Recording consent and Linux compositor capture cannot be validated by CI.
- On Linux Wayland, the overlay does not attach to a game window opened after start-up (#61).
- Price data comes from upstream's `api.exiledexchange2.dev` service.
- 15 known bugs are recorded as expected-fail tests (`bug:` comments in `main/specs` and `renderer/specs`; history rows #128 to #135 and #144).
- The fork shares its package name, user-data directory, installer identity and bundle id with upstream's build until a rename ([assessment, appendix 3](archive/technical-assessment-2026-12-10.md)).
