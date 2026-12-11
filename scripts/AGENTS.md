# scripts/

Repository scripts that are not part of any package build.

## Key files

- `check-versions.py`: checks that the app version is the same in `main/package.json`, `main/package-lock.json`, `README.md`, `.github/ISSUE_TEMPLATE/bug-report.yml` and `docs/.vitepress/config.js`, including a pre-release part such as `0.18.0-beta.1`. Root pre-commit hook `check-version-consistency`; run it with `python3 scripts/check-versions.py` from any folder.

## Rules

- Resolve paths from the repository root (`Path(__file__).resolve().parent.parent`), not from the current folder.
- No tests. Moving or renaming a script needs `.pre-commit-config.yaml`, the folder files that name it and, for a file that came from upstream, the path table in `maintainers/upstream-sync.md` updated.
