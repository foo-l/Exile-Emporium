# maintainers/

Records for running the fork: the current state, the record of every pull request, the plan, and the procedures for upstream syncs and releases. Nothing here is built or published; player documentation is in `docs/`.

## Checks

- No tests and no link check. From the repository root, `pre-commit run --all-files` checks trailing whitespace and final newlines.

## Which record holds what

- `status.md` is the only file with the current state: the checkpoint, the next steps, what waits for the owner, the last observed state and the known limits.
- `history.md` gets one row per pull request, in the table under "Phases 15 to 17". An upstream sync is also recorded under "Upstream syncs" (`upstream-sync.md`, step 5), a published release under "Releases".
- `roadmap.md` holds what is ahead, in order. Finished work is in `history.md`.
- `prerelease-plan.md` is the plan of the experimental pre-release line: the interface review, the feature research, the steps and the packaging. Its tables stay as written. A merged step gets its row in `history.md` with the step number in the phase column, and the next step is named in `status.md`.
- `feature-plan.md` is the list of the 23 features the owner asked for on 2026-12-24, with the rulings and the state of each. Update a row's state in the pull request that builds or changes the feature.
- `macos-problems.md` records the study of macOS problems reported for the upstream apps (2026-12-11) and the state of each in the fork. Update a row's state when a pull request or a test on a Mac changes it.
- `game-data.md` is the check of the game facts the app depends on (the experience formula, the waystone modifiers, the stash search texts, the item data): what depends on them, where to look, the procedure, and a log with one row per check. The check is due once a week and after every game patch; a row is added also when nothing changed.
- `ocr-benchmark.md` says how the screen read is measured, with one row per measured change and what was tried and rejected. Add a row when a pull request changes what is read.
- `best-practices-badge.md` says what closes each of the two open Scorecard alerts (63, 64), why alert 33 is dismissed, and holds the answers for the OpenSSF Best Practices badge form, which only the owner can send. When a change makes an answer wrong (a new kind of test, a removed check, a change of the security policy), correct its row.
- `poe1-plan.md` and `price-service-plan.md` are plans the owner deferred on 2026-12-11. They are not started; `roadmap.md`, "Deferred plans", lists them. Do not build from them before the owner says so.
- The dependency update policy is not here: it is in `.github/CONTRIBUTING.md`, "Dependency updates".

## Upstream sync

- `.github/workflows/upstream-sync.yml` runs `scripts/upstream_sync.py`, which follows `upstream-sync.md`, pushes a sync branch and opens an issue (no pull request: a person opens it and merges), and reads the list of kept files in `.github/upstream-sync-keep.txt` (the only place that lists them) and the path table in `upstream-sync.md`. Keep the heading of the path table and the row format (`| `old` | `new` | date |`, or `removed`), and the heading "Upstream syncs" in `history.md` with its table, and the `Upstream` line of `status.md`: the script edits them.
- When this fork moves, splits or removes a file that exists upstream, add a row to the path table in `upstream-sync.md`. Files that exist only in the fork need no row.
- `archive/upstream-audit-2026-12-10.md` is no longer appended to. It is only read, to find upstream fixes the fork already took.

## Archive

- `archive/` holds dated reviews, kept as written on their date. Do not rewrite or correct them, not even file names that have moved since.
- A correction or a new finding goes into `status.md` or `roadmap.md`, or into a new file in `archive/` named `<topic>-<YYYY-MM-DD>.md`.

## Traps

- In `status.md`, `history.md` and `roadmap.md`, `#123` is a pull request of the fork. Write an upstream number in words ("upstream issue 123", "upstream PR 123"), as plain text and not as a link.
- Other files link here by path, and nothing checks links: the root `AGENTS.md`, `README.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, files in `.github/`, and `docs/guide/geforce-now.md` on the published site. Before renaming a file, `git grep -n "maintainers/<name>"` and fix every hit.
