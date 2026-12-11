# .github/workflows/

CI for the fork. Branch protection on `master` requires three checks, `Lint & Format`, `Tests` and `Data parser tests`, all jobs of `test.yml`.

## Key files

- `test.yml` (Test): push to `master` or `dev`, pull requests to `master`, `dev` or `work/**`, manual. `Lint & Format` runs the root pre-commit hooks (whitespace, version check, lint, format and type checks of `main` and `renderer`); `Tests` builds, checks the OCR models, and runs the unit tests with the coverage gate and the e2e tests; `Data parser tests` runs `python -m pytest` in `dataParser`; `Main unit tests` runs `npm test` in `main` on windows-2025, macos-15 and ubuntu-latest (not required). A newer push to the same pull request or branch cancels the run of the push before it.
- `main.yml` (Build): push to `master` unless only `docs/` or `README.md` changed, `v*` tags, manual. Lints and builds the renderer, then packages on Windows, Ubuntu and macOS and publishes with `-p onTag`: only a `v*` tag build uploads files. A newer push to `master` cancels the Build of the push before it; a tag build is never cancelled.
- `pages.yml` (Docs): push to `master` that changes `docs/**`. Builds VitePress and deploys GitHub Pages.
- `docs-build.yml` (Docs build): pull requests that change `docs/**` or `docs-build.yml` itself. Runs `npm ci` and `npx vitepress build` in `docs/` with read-only permissions; it does not deploy and is not required.
- `codeql.yml` (CodeQL): push and pull requests to `master`, weekly, manual; JavaScript/TypeScript and Python.
- `dependency-review.yml` (Dependency Review): pull requests to `master`, manual; fails on moderate or higher severity.
- `zizmor.yml` (GitHub Actions Security): push and pull requests to `master`, weekly, manual; audits these workflows.
- `scorecard.yml` (OpenSSF Scorecard): push to `master`, branch protection changes, weekly, manual.

## Rules

- The job names `Lint & Format`, `Tests` and `Data parser tests` are the required check names. Renaming any of them blocks every merge until branch protection is updated.
- `Tests` calls the root `package.json` scripts `setup`, `build`, `test` and `test:e2e`, and `verify:ocr-models` in `main`; `Main unit tests` calls `test` in `main`; renaming them breaks CI.
- Pin each action to a full commit SHA with a version comment, set `permissions: {}` at the top (`scorecard.yml` uses `contents: read`) and grant permissions per job, and check out with `persist-credentials: false`. Dependabot updates the pins.
- Jobs that use Node read the version from `.nvmrc`.

## Tests

- No local runner. `check-yaml` in root pre-commit parses the files; the workflows run on the pull request, and `workflow_dispatch` lets `main.yml` package a branch.
