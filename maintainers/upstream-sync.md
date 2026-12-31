# Upstream sync

How changes from the original project, [`Kvan7/Exiled-Exchange-2`](https://github.com/Kvan7/Exiled-Exchange-2), come into this fork. The workflow [`upstream-sync.yml`](../.github/workflows/upstream-sync.yml) prepares each sync with [`scripts/upstream_sync.py`](../scripts/upstream_sync.py): it merges all of upstream `master` (step 2's limit does not apply), settles the mechanical part of step 3, writes the records of step 5, pushes the branch and opens an issue. A person or an agent then opens the pull request and does the rest. The workflow starts every 30 minutes (minutes 17 and 47, a poll, because GitHub has no event for a push to a repository one does not own) or by hand (`gh workflow run upstream-sync.yml --repo foo-l/Exile-Emporium`). GitHub disables scheduled workflows of a public repository after 60 days without repository activity, and can delay or drop a scheduled run under load. A person or an agent can follow this file by hand at any time.

## Who does what

The workflow:

- asks the compare endpoint whether upstream `master` has commits that the fork's `master` lacks, the number GitHub shows as "commits behind" on the fork's page. It ends in seconds when there are none, or when a sync is already waiting;
- looks at the fork's own `sync/upstream-*` branches. With none, the way is free, whatever issues or pull requests exist. A branch waits for a person when an open pull request from this repository has its name, when an open issue "Upstream sync ready" written by the workflow names it, or when an open "needs a person" issue written by the workflow exists. Then it stops quietly. Pull requests from other forks and issues opened by other people count for nothing;
- reports a branch with none of these as "left behind" through one "needs a person" issue. While that issue is open, every branch waits, so it is reported once and syncs are held back;
- stops, with a "needs a person" issue, when an upstream commit changes a file under `.github/workflows/`: a push with the workflow token is rejected for those, so the sync is done by hand;
- merges that branch into `sync/upstream-<short sha>`, settles the conflicts that the list in [`.github/upstream-sync-keep.txt`](../.github/upstream-sync-keep.txt) covers by taking the fork's side, and keeps the fork's state for a file that upstream changed and the fork moved or removed (listed in the issue, with the new path from the path table below);
- on any other conflict pushes nothing and opens one "needs a person" issue (or comments on the open one);
- otherwise pushes the branch with two commits (the merge, then the row in `history.md` and the `Upstream` line in `status.md`) and opens the issue "Upstream sync ready: master through <short sha>" with its text (commits, changed files, kept files, old names, dependencies, new host names). If the issue cannot be opened, it deletes the branch again and fails.

The workflow opens no pull request, merges nothing and never runs the merged code. Only the owner, or an agent working for the owner in a session, merges a pull request. A person, or a local agent on the owner's request, does what is left:

- opens the pull request from the branch (the issue has the link and the `gh pr create` command; the body says `Closes #<the issue>`), so that its required checks start by themselves, and puts the pull request number in place of `#?` in the new row of `history.md`;
- reads the diff and the issue text, as in step 6, with the lists in the text as the places to look;
- makes the adaptations the script cannot, such as the list of nameless uniques in the data contract test after a data update, the new keys for `app-i18n-gaps.json`, a change ported to a moved file, and a change that goes against a product rule;
- runs the checks of step 4 that the GitHub checks do not cover;
- merges with a merge commit once the three required checks pass.

To hold syncs back, leave the branch in place and keep the "needs a person" issue open. To have the sync prepared again, delete the branch and close the issue. If the issue is closed and the branch stays, the next run reports the branch again, once, in a new issue.

Read [`AGENTS.md`](../AGENTS.md) first. Its rules apply to every step here.

## Rules that do not bend

- Upstream is read-only. Fetch from it. Never push to it, comment on it, or open an issue or pull request there.
- Changes reach `master` only through a pull request on `foo-l/Exile-Emporium`.
- One sync at a time: a `sync/upstream-` branch on the fork (`git ls-remote --heads origin 'sync/upstream-*'`) holds the workflow back while an open sync pull request from the fork, an own issue "Upstream sync ready" or an open "needs a person" issue goes with it. A branch with none of these is reported once, and syncs stay held back while that issue is open. A person continues the waiting sync instead of starting a second.
- A sync pull request is merged with a merge commit. Never squash or rebase it: the next run knows what is already in the fork from the commit history.
- Merge only when every check on the pull request has passed and the final diff has been read. If anything is unclear, leave the pull request open as a draft with a comment that says what is unclear.
- In pull request text, write "upstream issue 123" or "upstream pull request 123", not `#123`, and do not write `@name`.
- Only the owner, or an agent working for the owner in a session, merges a pull request, after reading the final diff. No workflow, bot or scheduled agent merges or turns auto-merge on.
- Never merge with `--allow-unrelated-histories`. On a shallow clone, run `git fetch --unshallow origin` first.

## Procedure

### 1. Is there anything to do?

```sh
git remote add upstream https://github.com/Kvan7/Exiled-Exchange-2.git 2>/dev/null
git remote set-url --push upstream no-push
git fetch origin master
git fetch --no-tags upstream master
git log --no-merges --reverse --format='%h %ad %an %s' --date=short origin/master..upstream/master
```

The fork follows `upstream/master` only (the owner's decision, 2026-12-11). It is the branch upstream releases from and the one GitHub's "commits behind" counts against. Upstream writes on its `dev` branch and merges it into `master` at each release (most recently in June 2026, in September 2026 and on 2026-12-11), so the fork gets upstream's work when upstream releases it, in one sync, and never its unreleased work. Upstream also puts housekeeping on `master` only (a version bump, its own workflow): those commits change only files of which the fork keeps its side, so that part of a merge changes no file (#217). Until #217 the fork followed `upstream/dev`. `--no-tags` keeps upstream's `v*` tags out: they name upstream's releases and must not mix with the fork's tags of the same form.

- No commits listed: stop. Open nothing and change nothing.
- An open pull request on the fork from a `sync/upstream-` branch: do not open a second. Find it with `gh pr list -R foo-l/Exile-Emporium --state open --json number,headRefName,isDraft --jq '.[] | select(.headRefName | startswith("sync/upstream-"))'`. If it is a draft with a comment that says what is unclear and the owner has not answered, stop: do not change or merge it. Otherwise continue it from step 3 without adding newer upstream commits. The same goes for an open issue "Upstream sync ready": open the pull request from its branch.

### 2. Choose how far to merge

One pull request holds one coherent piece of upstream work. If upstream has more than about 30 new commits, or unrelated pieces of work, merge up to an earlier upstream commit and leave the rest for the next pull request.

```sh
git checkout -b sync/upstream-<short sha> origin/master
git -c merge.renormalize=true merge --no-ff --no-commit <upstream commit>
```

`merge.renormalize=true` is needed because the repository normalizes line endings to LF (`.gitattributes`) while upstream has some files with CRLF (for example `.pre-commit-config.yaml`); without it, a one-line upstream change to such a file conflicts on every line. The workflow merges the same way.

### 3. Decide on every change

Read each upstream commit and its diff. For each one, choose and write down:

- **Taken**: it applies and the fork wants it.
- **Adapted**: the fork wants it, but the code here is different. Port it to the fork's code. Use the path table below for moved files.
- **Left out**: the fork already has it, or does not want it. Keep the fork's side of the merge for those lines.

Check for duplicates before taking a fix: search [`maintainers/archive/upstream-audit-2026-12-10.md`](archive/upstream-audit-2026-12-10.md) and `git log --grep` on the fork for the same issue, and read the fork's current code at that place. If the fork solved the same problem another way, keep the fork's solution and take only the upstream tests that still apply.

Always keep the fork's side for the files in [`.github/upstream-sync-keep.txt`](../.github/upstream-sync-keep.txt). The workflow reads that list; it is the only place that names them. It covers `.github/`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `AI_POLICY.md` (which this fork removed), `maintainers/`, the release and update settings (`main/electron-builder.yml`, `main/src/AppUpdater.ts`) and the fork's dataParser test setup (`conftest.py`, `requirements-dev.txt`). Four files with a leading `~` there settle only their conflicting parts with the fork's side: they hold a version, and upstream's dependency changes in them must still come in. Check them by hand; the issue lists them. The rest cannot be a file list:

- the documentation site's links and names
- every version field that `scripts/check-versions.py` compares (`version` in `main/package.json`, `version` and `packages[""].version` in `main/package-lock.json`, `appVersion` in `docs/.vitepress/config.js`, the README, and the bug form), so an upstream version bump does not change the fork's version
- the `[project]`, `[dependency-groups]` and pytest parts of `dataParser/pyproject.toml`, and the fork's fixes to the dataParser tests (the `gamedata` marker, skips for expected files that were never committed, `os.path.join` paths)
- anything that would go against the product rules in `AGENTS.md` (OCR off by default, no separate capture action, no Italian in parts, GeForce NOW only)
- the fork's name, Exile Emporium, wherever upstream writes "Exiled Exchange 2", "EE2", "exiled-exchange-2" or "流亡交易所" as the app's name: `renderer/public/data/*/app_i18n.json`, `renderer/index.html`, `renderer/src/web/settings/about.vue`, `renderer/src/web/overlay/LoadingAnimation.vue`, `renderer/src/web/price-check/PriceCheckWindow.vue`, `renderer/src/web/library/settings-library.vue`, `main/electron-builder.yml`, `main/package.json`, `renderer/package.json`, the root `package.json`, `main/src/main.ts`, `main/src/AppTray.ts`, `main/src/windowing/OverlayWindow.ts`, `README.md` and `docs/`. Take upstream's change to the rest of those lines. Tests fail when the old name comes back, but only for some of these files. `renderer/specs/app-name.test.ts` reads `renderer/index.html` and the `app_i18n.json` files. `main/specs/app-identity.test.ts` reads `name` in `main/package.json` and `renderer/package.json`, `appId`, `productName` and `repo` in `main/electron-builder.yml`, and `main/src/main.ts`, `main/src/AppTray.ts` and `main/src/windowing/OverlayWindow.ts`. `renderer/e2e/settings.e2e.ts` reads the name on the About page. `LoadingAnimation.vue`, `PriceCheckWindow.vue`, `settings-library.vue`, the root `package.json`, `README.md` and `docs/` have no such test, and upstream can add the name in a file that is not listed here. So, when the merge has no conflicts left, search the lines it adds: `git diff origin/master | grep -E '^\+.*(Exiled Exchange 2|EE2|exiled-exchange-2|流亡交易所)'`. A hit that names upstream's app or repository stays

Look harder at:

- a new dependency or a changed lockfile: what the package is, who publishes it, why it is needed
- a changed `package.json` or lockfile: the keep list settles `main/package-lock.json` by parts (`~`), so the lock file of a sync prepared by the workflow can be inconsistent with `package.json`. Check both by hand; when `package.json` changed, run `npm install --package-lock-only` in `main/` to regenerate the lock. Resolve a conflict done by hand the same way: `package.json` by hand, the fork's lockfile (`git checkout --ours <dir>/package-lock.json`), then `npm install --package-lock-only --prefix <dir>`. List in the PR body every package whose resolved version changed; anything that is not part of upstream's change is Left out
- a new network address, a changed proxy host, or code that reads files or the screen
- game data under `renderer/public/data` and `dataParser/`: take it as a whole, then run `npm test` (the renderer's parser specs are part of it). Then run `python -m pytest` in `dataParser` (see `dataParser/AGENTS.md` for the venv). Tests that need game data are marked `gamedata` and are not run; the `Data parser tests` check runs the rest. If upstream added a test that needs game data or writes files, mark it or stub it the way the fork's tests do

### 4. Check locally

For a sync done by hand, all of these must pass before the branch is pushed. For a sync the workflow prepared, the branch is pushed first, and the checks of the pull request run what they cover; run the rest here. Run them from the repository root; the root `package.json` lists what each command runs in `main` and `renderer`:

```sh
npm run setup
pre-commit run --all-files
npm run lint && npm run check-types && npm run build && npm test && npm run verify:ocr-models --prefix main
(cd renderer && npx playwright install chromium) && npm run test:e2e
```

If upstream added keys to `renderer/public/data/en/app_i18n.json`, `renderer/specs/data/app-i18n-keys.test.ts` fails because the other languages lack them. Add the new keys to the gap lists in `renderer/specs/data/app-i18n-gaps.json` (the test output names them per language), or translate them.

Add a test for every adapted change that alters behaviour. If a check cannot be run where the agent runs, say so in the pull request and rely on the GitHub checks for it.

### 5. Open the pull request

Commit the merge, then record the sync in the same branch: one row per sync in [`maintainers/history.md`](history.md), "Upstream syncs", with the upstream commit merged up to, the checks that were run, and what was not checked. Update the `Upstream` line of [`status.md`](status.md), "Last observed state". After opening the pull request, put its number in the row's PR column and push that commit (the workflow writes `#?` there).

Title: `chore: sync with upstream master through <short sha>`. The body lists the upstream commits (hash and subject), the decision for each group (each change that was adapted or left out, with the reason), the checks that were run, and what could not be checked.

The archived upstream audit is no longer appended to. It stays the reference for the duplicate search in step 3.

### 6. Review and merge

Read the whole diff of the pull request as a reviewer who did not write it: correctness, security, the product rules, tests for new behaviour, nothing from the "always keep the fork's side" list changed by accident.

Wait for the checks. Merge with a merge commit only if all of them passed. Otherwise fix the branch, or leave the pull request as a draft with a comment.

## Path table

When an upstream file is moved, split, or removed in this fork, add a row, so that later upstream changes to the old path are ported to the new one. Files that exist only in the fork need no row.

| Upstream path | Path in this fork | Since |
| ------------- | ----------------- | ----- |
| `AI_POLICY.md` | removed           | 2026-12-10 |
| `renderer/src/web/price-check/trade/artificial-slowdown.ts` | removed (#72: results are shown without the 900/800 ms delay) | 2026-12-10 |
| `versionCheck.py` | `scripts/check-versions.py` | 2026-12-11 |
| `testUpdate.sh` | removed (root `npm run package`) | 2026-12-11 |
| `DEVELOPING.md` | `.github/CONTRIBUTING.md` (rewritten) | 2026-12-11 |
| `exiled-exchange-2.code-workspace` | removed | 2026-12-11 |
| `dataParser/ee2-data-builder.code-workspace` | removed | 2026-12-11 |
| `dataParser/copymain.sh` | removed (copied into the original maintainer's folders) | 2026-12-11 |
| `docs/download.md` | `docs/guide/download.md` | 2026-12-11 |
| `docs/quick-start.md` | `docs/guide/quick-start.md` | 2026-12-11 |
| `docs/price-check.md` | `docs/features/price-check.md` | 2026-12-11 |
| `docs/item-info.md` | `docs/features/item-info.md` | 2026-12-11 |
| `docs/map-check.md` | `docs/features/map-check.md` | 2026-12-11 |
| `docs/stash-search.md` | `docs/features/stash-search.md` | 2026-12-11 |
| `docs/chat-commands.md` | `docs/features/chat-commands.md` | 2026-12-11 |
| `docs/ocr-guide.md` | `docs/features/ocr.md` | 2026-12-11 |
| `docs/widgets.md` | `docs/features/widgets.md` | 2026-12-11 |
| `docs/extra-widgets.md` | `docs/features/widgets.md` (merged after the widget controls) | 2026-12-11 |
| `docs/xp-tracker.md` | `docs/features/xp-tracker.md` | 2026-12-11 |
| `docs/item-data.md` | `docs/features/item-data.md` | 2026-12-11 |
| `docs/client-log-parser.md` | `docs/features/client-log.md` | 2026-12-11 |
| `docs/issues.md` | `docs/troubleshooting/index.md` | 2026-12-11 |
| `docs/invalid-json.md` | `docs/troubleshooting/index.md` (merged as its last section) | 2026-12-11 |
| `docs/nothing-happens.md` | `docs/troubleshooting/nothing-happens.md` | 2026-12-11 |
| `docs/no-item-mods.md` | `docs/troubleshooting/no-stats.md` | 2026-12-11 |
| `docs/failed-load-leagues.md` | `docs/troubleshooting/leagues.md` | 2026-12-11 |
| `docs/private-leagues.md` | `docs/troubleshooting/private-leagues.md` | 2026-12-11 |
| `docs/complex-query.md` | `docs/troubleshooting/complex-query.md` | 2026-12-11 |
| `docs/faq.md` | `docs/troubleshooting/faq.md` | 2026-12-11 |
| `docs/cmd-flags.md` | `docs/reference/command-line.md` | 2026-12-11 |
| `docs/index-page.md` | removed (the sidebar lists every page) | 2026-12-11 |
| `docs/features.md` | removed (a screenshot gallery linking the feature pages) | 2026-12-11 |
| `docs/.vitepress/LargeDemo.csv` | removed | 2026-12-11 |
| `docs/reference-images/*` | `docs/images/*` | 2026-12-11 |
| `docs/reference-images/*.pdn` | removed | 2026-12-11 |
| `docs/reference-images/` (unused images) | removed: `DefaultMapRollSearch`, `DumpSortSettings`, `StashSearch1` to `StashSearch4`, `StashSearchSettings1`, `Stopwatch`, `XpWidget2`, `anoint`, `axeWeapon`, `bulk`, `cheatSheetSynd`, `eleRes`, `example-item`, `example-item-window`, `example-item-2`, `example-item-2-window`, `map`, `minCheatSheet`, `toolbar-config` (all `.png`) | 2026-12-11 |
| `docs/reference-images/HoverImageStrip.png` | removed (it showed the PoE1 Syndicate sheet; `docs/images/SecondImageStrip.png` shows the same hover) | 2026-12-11 |
| `renderer/src/web/overlay/DevWidget.vue` | removed (dead code, no widget used it) | 2026-12-31 |
| `renderer/public/data/tr/` | left out (Turkish: 3 MB of data with an empty interface file, and no language option loads it; every file under `public/` ships) | 2026-12-31 |

## Not covered

Open pull requests and issues of the upstream project are not read by this procedure, only commits on `upstream/master`. `maintainers/archive/upstream-audit-2026-12-10.md` holds the last review of those.
