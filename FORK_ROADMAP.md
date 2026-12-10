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

## Current execution order (updated 2026-12-10)

1. **Blocked on the repository owner:** GitHub has disabled Actions on the fork (see `PROJECT_STATUS.md`). No PR is merged until checks can run again. Twelve PRs are open and validated locally on macOS arm64 only.
2. **Merge when checks run, in this order:** #46 (fork docs and setup), #47 (dependency fixes), #48 (sync with `upstream/dev`), then #49–#57, which are based on the sync branch, and #58 (assessment and audit documents). Each needs a new push or a close/reopen to trigger checks.
3. **Needs the user, with the game:** one live session on macOS, native and through GeForce NOW, following `docs/gfn-feasibility.md`. Record the real window titles, whether the copy chord reaches the game, a captured frame, and the recognized text. Tooltip cropping and image preprocessing are designed from that frame, not before.
4. **Decision for the user:** product identity before the first fork release (`TECHNICAL_ASSESSMENT.md`, appendix 3).
5. **Next code phases, one PR each:** re-detect the game window after start-up (a GeForce NOW window opened later is missed today); a per-session token for the local server; the remaining audit fixes (upstream issues 552/471, 728, 811, 899, 832); tests for config migrations and `createTradeRequest`.
6. **Release validation:** Windows, macOS, and Linux builds, tag workflows, update metadata, and bundled OCR assets. Blocked by item 1.

Completed since 2026-12-07: upstream PR and issue audit (`UPSTREAM_AUDIT.md`), `TECHNICAL_ASSESSMENT.md`, lineage and rebranding evaluation, and a review of the merged OCR, window-targeting, and macOS start-up work. That review found that the OCR fallback returned no modifiers (#54), that a browser tab was detected as the game (#57), and that the app did not start after the first-run Accessibility prompt (#55).

### Security and dependency update policy

- On 2026-12-10 GitHub reports 59 open Dependabot alerts (29 `/main`, 4 `/renderer`, 26 `/docs`). Counts change as alerts update and can include repeated instances.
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

## Execution rules

- Finish and merge the active phase before starting the next branch; each phase starts from the previous merged fork `master`.
- Keep each PR to its named phase. Recheck the fork's open PR list before creating one.
- Required checks must be green before an autonomous merge. Do not merge a PR with a known lint, build, or test failure.
- Keep the original upstream repository read-only. All branches, PRs, merges, Pages, settings, and releases belong to `foo-l/Exiled-Exchange-2`.
- GFN detection is best effort, based on the configured title plus host-visible window titles when safe to enumerate (macOS screen permission must already exist); clipboard failure remains the reliable signal to offer OCR. Do not claim GFN support until live validation.
