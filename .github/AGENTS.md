# .github/

GitHub settings and community files of the fork: the contributing guide, the security and support pages, the issue and pull request templates, Dependabot, the Copilot agent profile, and the CI in `workflows/`. No app code.

## Checks

- No tests and no local runner for the workflows. From the repository root, `pre-commit run --all-files` runs `check-yaml` on the YAML files, and `python3 scripts/check-versions.py` checks the version in the bug form.
- A workflow is first run by GitHub. Those with a `pull_request` trigger run on the pull request that changes them. `main.yml`, `pages.yml` and `scorecard.yml` have none, so no pull request runs them: a change to `scorecard.yml` first runs on the merge, a change to `pages.yml` on the next push to `master` that changes `docs/**`. `main.yml` (Build) can be started by hand on the branch (`workflow_dispatch`), which packages it on the three systems before the merge.

## Required checks

- Branch protection on `master` requires `Lint & Format`, `Tests` and `Data parser tests`. These are job names in `workflows/test.yml`: renaming one blocks every merge until branch protection is changed.
- `Main unit tests` (three systems, `test.yml`) and `Docs build` (`docs-build.yml`) run on pull requests and are not required. Look at them before a merge all the same: #206 was merged with a failed Windows job that nobody had read.
- The repository allows auto-merge. After reading the final diff, `gh pr merge <number> --auto --merge` merges the pull request by itself once the three required checks pass; a later push needs the diff read again.
- CI calls scripts by name; renaming one breaks it. `Lint & Format` runs `setup` and the root pre-commit hooks. `Tests` runs the root scripts `setup`, `build`, `test:coverage` and `test:e2e`, and `verify:ocr-models` in `main`. `Main unit tests` runs `test` in `main`.

## Who merges

- Only the owner, or an agent working for the owner in a session, merges a pull request, approves one or turns auto-merge on, after reading the final diff. No workflow, bot or scheduled agent does. No workflow has the `pull-requests: write` permission, and none runs `gh pr merge`, `gh pr review` or the equivalent API calls.
- The pre-commit hook `no-merge-approve-in-automation` fails on a merge command, an auto-merge call, a `pulls/<n>/merge` or `pulls/<n>/reviews` path, `gh pr review`, `addPullRequestReview`, `write-all` or the `pull-requests: write` permission in `.github/workflows/`, `.github/actions/` or `scripts/`.

## Workflows

- Pin every action to a full commit SHA with the version in a comment. Dependabot updates the pins.
- Start each workflow with `permissions: {}` and grant permissions per job; `scorecard.yml` starts with `contents: read`. Check out with `persist-credentials: false`.
- Jobs that use Node read the version from `.nvmrc`.
- `main.yml` packages with `-p onTag`: only the Build of a `v*` tag uploads files to a release. A Build of `master` or a manual run publishes nothing.
- After packaging, `main.yml` starts the unpacked app on Windows and Ubuntu (`main/build/start-test.mjs`) and fails when it does not come up. The installer, the portable exe and the AppImage are not started, and macOS is skipped: the app waits there in a dialog for the Accessibility permission. `fail-fast: false`: a failed system does not cancel the other two.
- A newer push to `master` cancels the Build of the push before it. A tag Build is never cancelled.
- `timeout-minutes` limits a job that runs. It does not count the wait for a runner: on 2026-12-11 four `macos-15` jobs with a limit of one minute waited 11 to 19 minutes (run 48851058671). One then got a runner and passed; GitHub ended the other three itself, with "The job was not acquired by Runner of type hosted even after multiple attempts". From about 13:00 UTC that day GitHub ended the jobs that no hosted runner took in that way, 15 to 20 minutes after their creation, a job with a limit and one without alike (the message was read on seven of them). GitHub documents no such time: that morning jobs waited longer, and one got a runner after 20 minutes.
- `macOS runner watchdog` in `test.yml` ends that wait sooner for `Main unit tests (macos-15)`. When that job is still queued 6 minutes after the watchdog started and every other job of the run has finished, it cancels the run, because one job of a run cannot be cancelled alone. The macOS check and the watchdog then show as cancelled, and the finished checks keep their results. A runner that would have come later is given up: of the 13 macOS jobs seen to get a runner that day, 3 got it later than that. It finds both jobs by name (`WATCHED_JOB`, `SELF_JOB`): a rename must change those too. On a pull request from another fork the token cannot cancel *(from GitHub's documentation, not tried)*, and the job waits as before. `main.yml` has no watchdog; `maintainers/release.md`, step 7, says what to do there.
- `upstream-sync.yml` (`scripts/upstream_sync.py`, procedure in `maintainers/upstream-sync.md`) polls upstream `dev`, and then upstream `master`, every 30 minutes, at minutes 17 and 47, and on `workflow_dispatch`. It runs only in `foo-l/Exile-Emporium`, one run at a time, and its job token has `contents: write` (push the `sync/upstream-<sha>` branch), `issues: write` and `pull-requests: read` (list open sync pull requests), no `pull-requests: write` and no `actions` permission. It opens an issue "Upstream sync ready" (or "Upstream sync needs a person" on a conflict), never a pull request and never a merge: a person opens the pull request from the branch, so the required checks start by themselves. The repository setting "Allow GitHub Actions to create and approve pull requests" stays off. A push with `GITHUB_TOKEN` cannot carry changes to files under `.github/workflows/`; the script then reports instead of pushing. `.github/upstream-sync-keep.txt` is the list of files kept on the fork's side.
- `pages.yml` deploys the documentation site on every push to `master` that changes `docs/**`: a merged change to `docs/` is public at once. `docs-build.yml` only builds, on pull requests.

## Issue forms and community files

- The first entry of the Version dropdown in `ISSUE_TEMPLATE/bug-report.yml` must equal `version` in `main/package.json`, or `scripts/check-versions.py` (pre-commit hook `check-version-consistency`) fails. For a release, add the version at the top and raise that field's `default` by one, so it still selects "Change me".
- The script takes the first list line of the file that starts with a version number. No option above the Version dropdown may start with one.
- Links in the issue forms go to `foo-l/Exile-Emporium` and `foo-l.github.io/Exile-Emporium`, not upstream.
- `CONTRIBUTING.md`, `pull_request_template.md` and `ISSUE_TEMPLATE/feature-request.yml` repeat product rules from the root `AGENTS.md`. Change them in the same pull request as the rule. Keep the required "Game input" checkbox of the feature form: it states that the feature sends no automated input to the game.
- `SECURITY.md` names the newest release. After each release, correct it and every other sentence here that the release made false (`maintainers/release.md`, step 12).
- The dependency update policy is in `CONTRIBUTING.md`, "Dependency updates"; `maintainers/roadmap.md` points to that heading.

## Dependabot and the agent profile

- `dependabot.yml` has one entry per npm folder (`main`, `renderer`, `docs`) and one for GitHub Actions. A new npm package folder needs its own entry.
- `agents/maintainer.agent.md` is the Copilot agent profile. Keep it a pointer to the root `AGENTS.md`; rules go there.
