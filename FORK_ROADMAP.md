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

## Current execution order (updated 2026-12-07)

1. Finish fork security automation as a focused PR. Dependabot vulnerability alerts and automated security fixes are enabled; secret scanning and push protection were already enabled. The local branch adds weekly updates for `/main`, `/renderer`, `/docs`, and GitHub Actions, plus Dependency Review, CodeQL, zizmor, and Scorecard workflows. Validate the workflow files and repository hooks, then open a fork-only PR and inspect its checks.
2. Resolve the missing CI on fork PR #11 before considering it merge-ready. Its head is `4479e5a119893d54ab5e3a9eee6433b98e9f0772`; the GitHub API currently returns zero check runs and no Actions workflow run for that PR, even though its base is `master`, Actions are enabled, and a reopen event was recorded. Do not describe this as checks “pending”. Diagnose or manually trigger an actual run and inspect results.
3. Run security/dependency updates in small, testable batches, starting with critical/high production-impact fixes and lockfile-only transitive updates. No auto-merge. Deep-test every dependency PR before approval/merge; isolate major framework/toolchain upgrades.
4. Continue remaining fork documentation/release/agent setup, upstream open-PR audit, then upstream open-issue audit, and final release validation as listed below.

### Security and dependency update policy

- GitHub currently reports 180 open Dependabot alerts at the last inventory (3 critical, 85 high, 75 medium, 17 low). Local audits reported 38 advisory records in `main` and 30 in `renderer`; alert/advisory counts can include repeated packages or instances.
- Keep patch/minor updates grouped by dependency type and keep majors separate. Use focused security PRs when a broad group would make regressions hard to localize.
- For each update, inspect changelogs and lockfile scope; run pre-commit, main and renderer lint/typecheck/build, renderer tests, OCR model verification, and relevant packaging checks. Add platform build checks when runtime or Electron packaging dependencies change.
- Check the GitHub alert again after each merge. Do not approve/merge dependency PRs based on CI alone when the change affects Electron, native modules, packaging, OCR, capture, input, or platform integration.
- Do not enable auto-merge. Configure branch protection only after observing stable check names and successful required workflows.

6. **Experimental transparent OCR fallback (PR 7) — merged:** OCR is off by default and user-disableable. The existing price-check hotkey tries clipboard first; if that fails and OCR is enabled, capture and OCR the game window, then review the draft in the same price-check window. There is no separate capture action.
   - [x] Add an opt-in setting, default off.
   - [x] Bundle the existing OCR runtime and baseline English/Russian data; remove manual OCR asset installation.
   - [x] Add a review step for OCR text, rarity, and item class inside the normal price-check window.
   - [x] Add reusable host-environment detection (Windows/macOS/Linux plus best-effort GFN detection from configured and host-visible window titles) and expose it through IPC for platform-specific permission hints.
   - [x] If clipboard acquisition fails, tell the user that experimental OCR is available when it is off; when enabled, report capture/no-text failures in the same price-check flow.
   - [x] Add tests for host/provider detection and OCR normalization. Re-run all local test/type/lint/build checks after the current format/detector changes.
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
10. **OCR language pairing (next fork PR #11):** retain all ten bundled models, but initialize only the resolved language plus English in the worker (English alone for English selection). Verify and test the active language pair for each locale.
   - [x] Open fork PR #11 (`work/ocr-language-pair`).
   - [ ] Diagnose GitHub creating zero check runs and zero Actions runs for head `4479e5a119893d54ab5e3a9eee6433b98e9f0772`; do not merge until a real run completes and results are reviewed.

Security automation currently takes precedence over PR #11 because the dependency stack has a large backlog of alerts. PR #11 remains open and separate; no changes from it are included in the security-automation branch.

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
