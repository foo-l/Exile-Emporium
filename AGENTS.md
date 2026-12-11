# Agent instructions

Before changing this repository, read [`maintainers/status.md`](maintainers/status.md) and [`maintainers/roadmap.md`](maintainers/roadmap.md). "Product requirements" below is the single list of product rules. `status.md` holds the current checkpoint, open work, and the items waiting for the owner. [`maintainers/history.md`](maintainers/history.md) records every PR with its validation.

## Repository and collaboration rules

- This is the user's fork: `foo-l/Exile-Emporium` (Exile Emporium, a fork of `Kvan7/Exiled-Exchange-2`). Keep `Kvan7/Exiled-Exchange-2` read-only. Create branches, PRs, merges, Pages changes, repo setup, and releases only on the fork.
- Changes from upstream come in only through the procedure in [`maintainers/upstream-sync.md`](maintainers/upstream-sync.md).
- Check the fork's open PRs before opening a PR; avoid duplicate fixes and overlapping work.
- Work one roadmap phase at a time. Finish and merge the active phase before starting the next branch, based on the latest fork `master`.
- The user authorized autonomous merges. Before merging, inspect the final diff and every required check; merge only if all required checks pass.
- Keep PRs small, coherent, and limited to their named phase or step. Do not mix unrelated work, such as a rename, repository setup, and a feature, in one PR.
- Never claim platform or GeForce NOW compatibility without evidence from the relevant runtime. State what was tested and what remains unverified.
- Every hand-maintained folder has a short `AGENTS.md` and a `CLAUDE.md` that only imports it (`@AGENTS.md`). When a change makes a folder's file wrong, fix it in the same PR; a new folder gets both files. Folders whose files ship in the app or hold generated data are covered by their parent's file.
- Keep the dependency and security automation, the required CI checks, branch protection, Pages, agent guidance, and the setup and release documents working and accurate on the fork.

## Product requirements

- Every feature follows Grinding Gear Games' Terms of Use and the "API Policies and Third-Party Requirements" in the [developer docs](https://www.pathofexile.com/developer/docs). Check a feature against them before planning it. In short: a hotkey press is manual, does one function, and sends at most one action to the game; nothing sends input to the game from a timer, a file change, or screen contents; the screen or clipboard is read at most once per key press; users know what the app reads; the app never reads game memory or network traffic and never modifies game files.
- Windows, macOS, and Linux must have the same features and user journeys. Platform-specific guidance may differ only where OS permissions or capture behavior require it.
- Users should need only basic platform actions. Automate setup and bundle required runtime/data where licensing and release size allow.
- OCR is experimental, off by default, user-disableable, and invoked only through the existing item hotkey: when the clipboard read fails and OCR is enabled, the next press of that hotkey reads the screen. One press never reads both the clipboard and the screen. Never add a separate capture-text action or silently enable OCR.
- When the normal clipboard path fails, inform the user that experimental OCR is available. Detect the host OS and detect GeForce NOW on a best-effort basis through reusable shared code; use this for accurate guidance. GFN detection must not itself trigger screen-capture permission prompts.
- Italian is out of scope for now. The game has no Italian client, so Italian (interface, OCR model, parser, trade site, item data) will be done together in a later phase; do not add parts of it piecemeal.
- OCR has a bundled model for every app language. At runtime it loads only the resolved OCR language plus English (English alone when English is resolved). The language comes from the app locale or an explicit OCR override; the image language is not detected.
- Automatically detect and target PoE 1, PoE 2, and GeForce NOW host windows where available, and handle ambiguous matches safely. Keep a manual window-title override. Never request screen-recording permission only for detection.
- Current cloud investigation scope is GeForce NOW only. Explore alternative GFN architectures; do not add support for other cloud providers unless the user changes scope.
- Preserve upstream attribution. Keep repository docs accurate for this fork and avoid AI-generated filler or session transcripts.

## Verification

- Run relevant tests, type checks, lint, and builds for changes. Do not report a check as passing unless its output was observed.
- Record each PR's local validation, live-platform limits, GitHub check results, and merge status as a row in `maintainers/history.md`, and update `maintainers/status.md` when the checkpoint changes.
