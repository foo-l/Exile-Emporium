# Exiled Exchange 2 fork: project status

Last updated: 2026-12-10

## Purpose

Maintain and improve the user's fork, [`foo-l/Exiled-Exchange-2`](https://github.com/foo-l/Exiled-Exchange-2), with priority on macOS and GeForce NOW compatibility. The original repository, [`Kvan7/Exiled-Exchange-2`](https://github.com/Kvan7/Exiled-Exchange-2), is an upstream reference only and must not be modified.

## Product requirements from the user

1. All product features and user journeys must be shared across Windows, macOS, and Linux. Only platform-required permission and troubleshooting guidance may differ.
2. Setup should require only basic user actions. Automate configuration and bundle OCR/runtime assets where feasible; do not ask users to download or install OCR tools manually.
3. OCR is an experimental feature, disabled by default, and user-disableable.
4. OCR must be transparent in the existing workflow: use the normal item hotkey; try clipboard acquisition first; use OCR automatically only after clipboard failure and only when opted in. Do not add a separate “Capture text” action.
5. If standard item text acquisition fails, inform the user that experimental OCR is available and explain how to enable it. Detect host OS and GeForce NOW where possible, using reusable code. Detection must not prompt for screen recording by itself.
6. OCR should support many languages, including Italian. OCR model support does not imply full Italian parser, trade-site, or item-data support.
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

To keep the work reviewable, the technical OCR work was split further: PR 7 is the opt-in transparent fallback and reusable environment detection; PR 8 bundles multilingual OCR/Italian data; PR 9 began as GFN feasibility research and is being extended with automatic local game/GFN window targeting; PR 10 will initialize only the resolved OCR model plus English. Fork documentation/security setup, upstream Awakened PoE Trade lineage research, upstream PR review, upstream issue review, and release validation remain later phases. The exact ordered queue is in [`FORK_ROADMAP.md`](FORK_ROADMAP.md).

## Original assessment deliverables still required

The first request was a comprehensive technical assessment before implementation. Implementation began after the user's steering, but the assessment still needs to be written as `TECHNICAL_ASSESSMENT.md` against the current fork. It must include:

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

## Blocker (2026-12-10): GitHub Actions is disabled on the fork

- Since 2026-12-07T22:18Z no workflow run has been created on `foo-l/Exiled-Exchange-2`. A push to PR #46 on 2026-12-10 created no runs, a re-run of Build run `47932176708` stays queued with no jobs, and `workflow_dispatch` returns `HTTP 422: Actions has been disabled for this repository`.
- The repository setting still reports `enabled: true` (`GET /repos/foo-l/Exiled-Exchange-2/actions/permissions`); re-applying it and toggling it off/on changed nothing. Other repositories on the same account ran workflows on 2026-12-10, so the restriction is specific to this repository and was applied by GitHub, not by a repository setting.
- **Owner action required:** open the fork's Actions tab and Settings → Actions for a banner or re-enable prompt, check email from GitHub, and contact GitHub Support if neither offers a fix.
- **Effect:** no PR can satisfy "all required checks pass", so nothing is merged until Actions works. Branch protection and release validation also wait. Work continues as locally validated, unmerged PRs; each needs a fresh push or close/reopen to get checks once Actions is back.
- Before that, only 2 of the 40 most recent Build runs on `master` succeeded. All seven failed runs inspected (`19537de1`, `bd38da20`, `a464eb92`, `06b16f5f`, `0e9c2ecc`, `6aa26395`, `91ff50d8`) failed the same way: the `package (macos-15)` job was cancelled with "The job was not acquired by Runner of type hosted even after multiple attempts". Windows and Linux packaging succeeded in those runs; macOS packaging succeeded in the two runs that got a runner (`23c6a329`, `9460b60c`).

## Active phase — fork docs, Pages, security policy, and workflow hardening

- **Branch:** `chore/fork-docs-and-setup`
- **Scope:** restore fork README/issue-template/VitePress docs links (`foo-l/Exiled-Exchange-2` and `foo-l.github.io/Exiled-Exchange-2`), remove upstream Google site verification tag, fix release asset filename capitalization in `docs/download.md`, update `DEVELOPING.md` and `.github/agents/ee2-maintainer.agent.md`, add `SECURITY.md`, harden `.github/workflows/{test,pages,main}.yml` and `testUpdate.sh` (SHA-pinned actions, least-privilege permissions, `npm ci`), verify VitePress build, and configure branch protection on `master`.
- **Fork PR:** https://github.com/foo-l/Exiled-Exchange-2/pull/46 (open). Head `192a8db4` passed Lint & Format, Tests, CodeQL, Dependency Review, and the zizmor workflow, but the zizmor code-scanning check failed on three `cache-poisoning` errors (`setup-node` caching in `main.yml` and `pages.yml`). The follow-up commit sets `package-manager-cache: false` there and states in README and `docs/download.md` that no fork release exists yet. No check has run on that commit (see blocker above).
- **Local validation of the follow-up:** `actionlint`, `pre-commit run --all-files`, and `npx vitepress build` passed.
- **Not yet true:** the fork has zero published releases, so download links resolve only after release validation publishes one.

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
- [x] Research documented GFN clipboard direction, Electron local capture, Chrome tab-capture alternative, permission/setup needs, and relevant integration surfaces in [`docs/gfn-feasibility.md`](docs/gfn-feasibility.md).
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
- [ ] Clear the 59 Dependabot alerts still open on 2026-12-10 with lockfile updates; record which need a major upgrade.
- [ ] Configure and validate branch protection after confirming the actual check names and successful workflow runs. Do not require checks that have not been observed.
- [x] Set up and validate repo agent instructions, `SECURITY.md`, and workflow hardening on the fork.
- [ ] Evaluate rebranding and migration/redirect impact before changing names or identifiers.
- [ ] Review Awakened PoE Trade as the source lineage, compare inherited architecture and UX, and record attribution/rebranding implications.
- [x] Split documentation/setup work into its own fork PR (`chore/fork-docs-and-setup`).

### Upstream contribution audit

- [ ] After current product phases and fork setup are complete, list every open upstream PR.
- [ ] For each: inspect the reported problem, compare against fork code/open PRs, review code/tests/security, reproduce where feasible, and classify as accept/adapt/reject/defer.
- [ ] Port useful fixes to fork branches only; never push, comment, or merge upstream.
- [ ] Then inspect every open upstream issue using the same classification and reproduction process.
- [ ] Resolve confirmed bugs and useful requests in small fork-only PRs; skip duplicates and unsupported reports with a documented reason.

### Release validation

- [ ] Verify builds for Windows, macOS, and Linux.
- [ ] Verify tag-triggered workflows, release artifacts, update metadata, and bundled OCR assets.
- [ ] Check fork Pages and setup instructions against actual published artifacts.
- [ ] Publish only on the fork, after checks pass and release contents are reviewed.

### Final project completion criteria

- [ ] Finish PRs 7–10, automatic game-window detection, and the fork docs/repository setup phases.
- [ ] Write `TECHNICAL_ASSESSMENT.md` covering all original assessment deliverables above.
- [ ] Complete the upstream open-PR audit, then open-issue audit, and record a disposition for every item.
- [ ] Complete platform build/release validation and record what requires live macOS or GFN access.
- [ ] Confirm every user-requested scope constraint is reflected in shipped behavior and repository docs.

## Working notes and limits

- No live GFN test has been performed yet; do not describe GFN OCR as supported until it has.
- macOS screen recording consent and Linux compositor capture behavior cannot be validated by CI alone.
- The project UI currently has no full Italian parser/trade-data localization; adding Italian OCR alone does not solve that separate requirement.
- PR 7 bundled English/Russian baseline OCR data. PR 8 adds models for all current app locales plus Italian.
