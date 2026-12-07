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

6. **Experimental transparent OCR fallback (PR 7):** provide a user setting to enable or disable OCR (off by default). When enabled, use the existing item-check/price-check hotkey and invoke local window capture plus OCR only after clipboard item-text acquisition fails. Do not add a separate capture button or a different user journey. Keep this first PR to the shared capture/fallback path, the existing OCR runtime and baseline supported languages, user-facing status/errors, and the tests/docs necessary for that vertical slice.
7. **Multilingual OCR and Italian (PR 8):** bundle pinned language data for the languages that the OCR configuration supports, including Italian, and expose any OCR-specific language choice in the shared settings UI. Treat OCR recognition language support separately from full Italian trade-site, parser, and item-data localization; claim the latter only after it is implemented and tested.
8. **GeForce NOW alternatives and architecture experiments (PR 9):** focus only on GFN. Compare feasible ways to preserve the existing item-check journey despite GFN's clipboard direction and remote-session boundaries: local host window capture plus OCR, clipboard read-back experiments, a provider-neutral capture/input seam, and any supported local/remote integration points. Measure feasibility, permissions, fullscreen behavior, OCR accuracy, latency, and setup friction. Do not add support for other cloud providers in this phase.

OCR remains experimental until tested with real game windows and streaming clients on each operating system. In particular, live GFN capture, fullscreen behavior, permissions, image quality, OCR accuracy, and the host/stream clipboard boundary need runtime validation. Shared features and user journeys remain the same on Windows, macOS, and Linux; only OS-required permission and troubleshooting guidance may differ.

## Follow-up repository work

9. **Fork documentation and identity:** keep release links, setup instructions, badges, issue templates, pages, and product attribution accurate for this fork. Assess whether a distinct product name is useful before changing the app or repository identity.
10. **Upstream pull request review:** inspect each open pull request in `Kvan7/Exiled-Exchange-2`, check for overlap and current relevance, then port sensible fixes to this fork. Update implementations and tests as needed; merge only after fork checks pass.
11. **Upstream issue review:** after the pull request audit, inspect open upstream issues, reproduce or validate reports where practical, and implement confirmed fixes or useful features in this fork in small, reviewed pull requests.
12. **Release validation:** verify Windows, macOS, and Linux builds, tag-triggered publishing, update metadata, and packaged OCR assets without creating an upstream release.
