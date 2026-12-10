# maintainers/

Records for running the fork: requirements and merged work, the phase plan, the upstream sync procedure and a macOS release checklist. Nothing here is built or published.

## Key files

- `history.md`: canonical record of product requirements, merged pull requests with their checks, and the current checkpoint.
- `roadmap.md`: product constraints, phase plans and execution rules.
- `upstream-sync.md`: the procedure for taking upstream changes, and the path table of files this fork moved.
- `macos-qa.md`: manual macOS checklist for a release.
- `archive/`: dated reviews; see [archive/AGENTS.md](archive/AGENTS.md).

## Rules

- A scheduled cloud agent follows `upstream-sync.md` by path every week; moving or renaming it needs that task updated.
- When a repository file is moved or split, add a row to the path table in `upstream-sync.md`.
- The root `AGENTS.md` and `README.md` link to files here; update them when a file is renamed.

## Tests

- No tests and no link check in CI. Root `pre-commit run --all-files` checks trailing whitespace and final newlines.
