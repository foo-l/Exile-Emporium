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

## Merged fork PRs

| PR | Scope | State |
|---|---|---|
| #1 | Configurable item copy modes and diagnostics | Merged into fork `master` |
| #2 | macOS Accessibility/setup guidance | Merged into fork `master` |
| #3 | macOS compatibility workflow and checks | Merged into fork `master` |
| #4 | Platform input/window/item-text interfaces | Merged into fork `master` |
| #5 | Manual item-text entry path | Merged into fork `master` |
| #6 | Fork build/release/check workflow maintenance | Merged into fork `master` |

The user confirmed PRs #1 and #2 were merged. The remaining merged status is from the project work record; verify against fork GitHub if this table is edited.

## Active checkpoint: PR 7

- **Title:** Add opt-in screen OCR fallback
- **Fork PR:** https://github.com/foo-l/Exiled-Exchange-2/pull/7
- **Branch:** `work/gfn-screen-ocr`
- **Commit on PR at opening:** `6b653d57` (local follow-up changes are not pushed yet)
- **Intended scope:** off-by-default OCR setting, same-hotkey fallback after clipboard failure, in-flow OCR review, bundled baseline OCR assets, cross-platform PNG capture, platform/GFN hinting, tests/docs.
- **Must remain excluded:** Italian/additional language model rollout, non-GFN providers, rebranding/README/site overhaul, upstream issue/PR porting.
- **Local validation observed:** renderer tests 544 passed / 2 skipped; renderer typecheck, lint, and production build passed; main lint and production build passed. These checks were run before the latest host-environment and OCR-availability-notice edits; rerun all affected checks before considering PR ready.
- **GitHub checks at last inspection:** Tests passed. Lint & Format failed because both project format hooks modified files. Format locally, commit/push the fix, and re-check. Do not merge until all required checks are green.
- **Runtime limitation:** no live GeForce NOW session was available for host-window naming, fullscreen, capture permissions, or OCR-accuracy validation. GFN detection is best effort from the configured window title; clipboard failure is the dependable signal to offer OCR.
- **Current uncommitted additions after PR opening:** notification that OCR is available after clipboard failure, reusable host environment detector (`ipc/HostEnvironment.ts`) for OS and best-effort GFN from the configured window title, platform-specific permission guidance, and detector tests. These are intended to remain in PR 7; format and all local pre-commit hooks now pass. Rerun tests/build after these changes, push them, then review the updated GitHub checks.

## Ordered remaining work

### PR 7 — Experimental OCR fallback and environment detection

- [ ] Format all changed files using repo hooks; check the hooks' output and commit formatter changes.
- [ ] Ensure detector tests cover Windows/macOS/Linux/other and GFN/non-GFN title cases.
- [ ] Ensure OCR opt-in defaults off on new installs and upgrades; verify the setting is shared across platforms.
- [ ] On clipboard failure, show an OCR availability message if disabled; show an OS-appropriate hint and GFN-specific message when detected.
- [ ] Ensure environment detection does not call screen capture APIs or trigger screen permission prompts.
- [ ] Verify OCR fallback appears in the standard price-check flow and the OCR result can be corrected before parsing.
- [ ] Run renderer tests/typecheck/lint/build and main lint/build; run `git diff --check`.
- [ ] Inspect final PR diff and all GitHub checks. Fix and rerun any failures.
- [ ] Merge PR #7 only after every required check is green. Record merge SHA and update this file.

### PR 8 — Multilingual OCR including Italian

- [ ] Select and pin compatible Tesseract data for existing app locales plus Italian; verify licenses and checksums.
- [ ] Bundle language models in all release targets without manual user setup.
- [ ] Add a shared OCR-language setting or a predictable automatic mapping; retain an English fallback when a model is unavailable.
- [ ] Test multilingual recognition fixtures. Clearly separate OCR models from app/parser locale support.
- [ ] Update docs and roadmap, open fork PR, inspect checks, merge only when green.

### PR 9 — GeForce NOW architecture experiments only

- [ ] Research GFN clipboard direction, local app/browser capture visibility, OS permissions, fullscreen behavior, and supported integration surfaces.
- [ ] Prototype and measure alternatives: configured-window capture/OCR, clipboard read-back observation, and any supported local/remote bridge or adapter seam.
- [ ] Record what is technically possible, what is blocked by GFN boundaries, measured accuracy/latency/setup cost, and whether a live GFN session was available.
- [ ] Do not add support for Shadow, Boosteroid, Xbox Cloud Gaming, Luna, or other providers in this phase.
- [ ] Open a GFN-only fork PR only if the experiment yields a focused, reviewable implementation; otherwise record the conclusion in docs.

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

## Working notes and limits

- No live GFN test has been performed yet; do not describe GFN OCR as supported until it has.
- macOS screen recording consent and Linux compositor capture behavior cannot be validated by CI alone.
- The project UI currently has no full Italian parser/trade-data localization; adding Italian OCR alone does not solve that separate requirement.
- Current OCR phase uses the existing baseline English/Russian data. Additional OCR languages belong to PR 8.
