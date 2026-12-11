# maintainers/

Records for running the fork: the current state, every merged PR, the plan, the upstream sync procedure, the release policy and procedure, a macOS release checklist and the GeForce NOW feasibility notes. Nothing here is built or published.

## Key files

- `status.md`: the current checkpoint, the next steps, what waits for the owner, the last observed state and known limits.
- `history.md`: one row per pull request with its checks, and the owner's requests up to 2026-12-10. Product rules are in the root `AGENTS.md`.
- `roadmap.md`: the execution order, phases 16 and 17 and the backlog. The dependency update policy is in `../.github/CONTRIBUTING.md`.
- `upstream-sync.md`: the procedure for taking upstream changes, and the path table of files this fork moved.
- `release.md`: the release rules (versions, annotated tags, pre-releases, drafts), the first release (the pre-release v0.17.0-beta.1) and what v0.17.0 waits for, the one-time fork settings, the dry run, the steps and the notes template. Steps marked *untested* have not been run on the fork.
- `macos-qa.md`: manual macOS checklist for a release.
- `name-proposal.md`: the fork's name, Exile Emporium (decided 2026-12-11): the checks made, what was renamed, what keeps the old name, what is still open, and the names proposed before.
- `gfn-feasibility.md`: what is known and unverified about running the app with GeForce NOW, and what a live session must measure. Moved here from `docs/`; it is not a player page.
- `archive/`: dated reviews; see [archive/AGENTS.md](archive/AGENTS.md).

## Rules

- Two scheduled cloud agents follow `upstream-sync.md` by path, one every day and one every 2 hours in the launch week (up to 2026-12-18); moving or renaming it needs both tasks updated.
- When a repository file is moved or split, add a row to the path table in `upstream-sync.md`.
- The root `AGENTS.md` and `README.md` link to files here; update them when a file is renamed.

## Tests

- No tests and no link check in CI. Root `pre-commit run --all-files` checks trailing whitespace and final newlines.
