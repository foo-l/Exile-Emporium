# Exiled Exchange 2 fork: project status

Last updated: 2026-12-07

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

## Initial plan and how it changed

The first assessment plan was grouped into three phases:

- **Phase 1: macOS item copying.** PR 1 for copy modes and diagnostics; PR 2 for Accessibility permission/setup and release-path review.
- **Phase 2: supported macOS workflow.** PR 3 for compatibility docs/tests; PR 4 for platform input/window/item-text interfaces.
- **Phase 3: GFN feasibility.** PR 5 for manual item-text entry; PR 6 for local capture/OCR prototype.

The user then clarified that all platforms must share features and user journeys, setup should be automatic, OCR must be bundled and optional, and OCR cannot use a separate capture action. This expanded the target from a macOS-only workaround into a shared desktop OCR fallback. The user also asked for Italian and broader OCR language support, a focused GFN architecture study, a fork-correct README, repository setup/Pages/agent guidance, and later review of every upstream PR and issue.

To keep the work reviewable, the technical OCR work was split further: PR 7 is the opt-in transparent fallback and reusable environment detection; PR 8 is multilingual OCR/Italian; PR 9 is GFN-only architecture experiments. Fork documentation/setup, upstream PR review, upstream issue review, and release validation remain later phases. The exact ordered queue is in [`FORK_ROADMAP.md`](FORK_ROADMAP.md).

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

### Active phase — GeForce NOW feasibility

- **Fork PR:** https://github.com/foo-l/Exiled-Exchange-2/pull/9
- **Status:** documentation-only PR open; check the current fork CI before merging. No product behavior changes are included because a live GFN session is unavailable for capture, hotkey, fullscreen, or OCR measurements.
- [x] Research documented GFN clipboard direction, Electron local capture, Chrome tab-capture alternative, permission/setup needs, and relevant integration surfaces in [`docs/gfn-feasibility.md`](docs/gfn-feasibility.md).
- [x] Map the current code path and its limitation: environment detection does not choose the capture source or update overlay attachment; capture still uses the configured title.
- [x] Keep this phase limited to GeForce NOW; no additional providers are proposed.
- [ ] Measure capture, overlay, hotkey, OCR accuracy, latency, and setup friction on a live GFN session. No live session is available in this environment, so do not mark these measurements complete.
- [x] Open a focused feasibility-documentation PR with runtime limitations explicit.
- [ ] Inspect all required PR checks and merge only when green. If live testing remains unavailable, keep the result explicitly unverified and make no GFN product compatibility claim.

### Fork setup and docs

- [ ] Restore and review deferred README/fork link changes from the current local stash; make all release/site/issues links and attribution correct for `foo-l`.
- [ ] Verify Pages configuration/build and fork issue templates.
- [ ] Set up and validate repo agent instructions and checks on the fork.
- [ ] Evaluate rebranding and migration/redirect impact before changing names or identifiers.
- [ ] Split documentation/setup work into its own fork PR if it is not small enough to include with another coherent phase.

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

- [ ] Finish PRs 7–9 and the fork docs/repository setup phases.
- [ ] Write `TECHNICAL_ASSESSMENT.md` covering all original assessment deliverables above.
- [ ] Complete the upstream open-PR audit, then open-issue audit, and record a disposition for every item.
- [ ] Complete platform build/release validation and record what requires live macOS or GFN access.
- [ ] Confirm every user-requested scope constraint is reflected in shipped behavior and repository docs.

## Working notes and limits

- No live GFN test has been performed yet; do not describe GFN OCR as supported until it has.
- macOS screen recording consent and Linux compositor capture behavior cannot be validated by CI alone.
- The project UI currently has no full Italian parser/trade-data localization; adding Italian OCR alone does not solve that separate requirement.
- PR 7 bundled English/Russian baseline OCR data. PR 8 adds models for all current app locales plus Italian.
