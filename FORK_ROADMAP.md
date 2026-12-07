# Fork roadmap

## Product constraints

- Keep the same features and user journeys on Windows, macOS, and Linux.
- Use one shared interface and shared workflows. Show platform-specific permission or troubleshooting guidance only where the operating system requires it.
- Keep setup automatic where possible. Bundle required runtime assets and avoid separate downloads or configuration edits for a normal install.
- Maintain this fork's releases, pages, issues, and pull requests in `foo-l/Exiled-Exchange-2`. Keep upstream read-only.
- Preserve upstream attribution. Review upstream patches before adapting them; do not copy changes without checking whether they are current, safe, and complete.
- Run CI and inspect every required check before merging a fork pull request.

## Completed implementation phases

1. **Reliable item copying:** configurable copy modes and diagnostics for native and Wine/CrossOver environments.
2. **macOS onboarding:** Accessibility permission guidance and setup recovery.
3. **Compatibility workflow:** macOS QA notes and repeatable repository checks.
4. **Platform seams:** input, game window, and item text service interfaces.
5. **Manual item text:** explicit paste and price-check path.

## Active phases

6. **Experimental transparent OCR fallback (PR 7) — in progress:** OCR is off by default and user-disableable. The existing price-check hotkey tries clipboard first; if that fails and OCR is enabled, capture and OCR the game window, then review the draft in the same price-check window. There is no separate capture action.
   - [x] Add an opt-in setting, default off.
   - [x] Bundle the existing OCR runtime and baseline English/Russian data; remove manual OCR asset installation.
   - [x] Add a review step for OCR text, rarity, and item class inside the normal price-check window.
   - [x] Add reusable host-environment detection (Windows/macOS/Linux plus best-effort GFN detection from configured and host-visible window titles) and expose it through IPC for platform-specific permission hints.
   - [x] If clipboard acquisition fails, tell the user that experimental OCR is available when it is off; when enabled, report capture/no-text failures in the same price-check flow.
   - [x] Add tests for host/provider detection and OCR normalization. Re-run all local test/type/lint/build checks after the current format/detector changes.
   - [x] Fix pre-commit formatting locally; all local pre-commit hooks pass.
   - [x] Push the formatter, environment detector, and OCR-availability notice updates.
   - [ ] Confirm the updated fork CI checks pass and merge PR #7 only after reviewing the final diff and checks.
7. **Multilingual OCR and Italian (PR 8):** bundle pinned language data for the languages OCR supports, including Italian, and expose any OCR-specific language choice in the shared settings UI. Keep OCR recognition support distinct from Italian trade-site, parser, and item-data localization; claim the latter only after implementation and tests.
8. **GeForce NOW architecture experiments (PR 9):** investigate alternatives only for GFN, not additional providers. Compare clipboard read-back experiments, host-side capture/OCR, and supported local/remote integration seams. Measure permission needs, fullscreen behavior, OCR accuracy, latency, and setup friction. Keep the existing item-check journey and identify what can be verified without a live GFN session.

OCR remains experimental until tested with real game windows and streaming clients on each operating system. In particular, live GFN capture, fullscreen behavior, permissions, image quality, OCR accuracy, and the host/stream clipboard boundary need runtime validation. Shared features and user journeys remain the same on Windows, macOS, and Linux; only OS-required permission and troubleshooting guidance may differ.

## Follow-up repository work

9. **Fork documentation and identity:** correct README, release/site links, issue templates, Pages setup, repo agent guidance, and product attribution for this fork; assess rebranding before changing app/repository identity.
10. **Upstream pull request review:** inspect every open upstream PR, avoid duplicates, validate its problem and implementation, then adapt sensible fixes to the fork in small PRs.
11. **Upstream issue review:** after upstream PRs, inspect each open issue, reproduce or validate reports, and resolve confirmed bugs/useful requests on the fork.
12. **Release validation:** verify Windows/macOS/Linux builds, tag-triggered publishing, update metadata, and bundled OCR assets without creating an upstream release.

## Execution rules

- Finish and merge the active phase before starting the next branch; each phase starts from the previous merged fork `master`.
- Keep each PR to its named phase. Recheck the fork's open PR list before creating one.
- Required checks must be green before an autonomous merge. Do not merge a PR with a known lint, build, or test failure.
- Keep the original upstream repository read-only. All branches, PRs, merges, Pages, settings, and releases belong to `foo-l/Exiled-Exchange-2`.
- GFN detection is best effort, based on the configured title plus host-visible window titles when safe to enumerate (macOS screen permission must already exist); clipboard failure remains the reliable signal to offer OCR. Do not claim GFN support until live validation.
