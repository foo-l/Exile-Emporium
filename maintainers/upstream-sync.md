# Upstream sync

How changes from the original project, [`Kvan7/Exiled-Exchange-2`](https://github.com/Kvan7/Exiled-Exchange-2), come into this fork. A scheduled agent follows this file once a week. A person or an agent can follow it by hand at any time.

Read [`AGENTS.md`](../AGENTS.md) first. Its rules apply to every step here.

## Rules that do not bend

- Upstream is read-only. Fetch from it. Never push to it, comment on it, or open an issue or pull request there.
- Changes reach `master` only through a pull request on `foo-l/Exiled-Exchange-2`.
- A sync pull request is merged with a merge commit. Never squash or rebase it: the next run knows what is already in the fork from the commit history.
- Merge only when every check on the pull request has passed and the final diff has been read. If anything is unclear, leave the pull request open as a draft with a comment that says what is unclear.
- In pull request text, write "upstream issue 123" or "upstream pull request 123", not `#123`, and do not write `@name`.

## Procedure

### 1. Is there anything to do?

```sh
git remote add upstream https://github.com/Kvan7/Exiled-Exchange-2.git 2>/dev/null
git remote set-url --push upstream no-push
git fetch origin master
git fetch upstream dev
git log --no-merges --reverse --format='%h %ad %an %s' --date=short origin/master..upstream/dev
```

The fork follows `upstream/dev`, the branch it already contains.

- No commits listed: stop. Open nothing and change nothing.
- An open pull request on the fork from a `sync/upstream-` branch: continue that one. Do not open a second.

### 2. Choose how far to merge

One pull request holds one coherent piece of upstream work. If upstream has more than about 30 new commits, or unrelated pieces of work, merge up to an earlier upstream commit and leave the rest for the next pull request.

```sh
git checkout -b sync/upstream-<short sha> origin/master
git merge --no-ff --no-commit <upstream commit>
```

### 3. Decide on every change

Read each upstream commit and its diff. For each one, choose and write down:

- **Taken**: it applies and the fork wants it.
- **Adapted**: the fork wants it, but the code here is different. Port it to the fork's code. Use the path table below for moved files.
- **Left out**: the fork already has it, or does not want it. Keep the fork's side of the merge for those lines.

Check for duplicates before taking a fix: search [`maintainers/archive/upstream-audit-2026-12-10.md`](archive/upstream-audit-2026-12-10.md) and `git log --grep` on the fork for the same issue, and read the fork's current code at that place. If the fork solved the same problem another way, keep the fork's solution and take only the upstream tests that still apply.

Always keep the fork's side for:

- `.github/` (workflows, issue templates, funding, dependabot)
- `README.md`, the documentation site's links and names, `AGENTS.md`, `SECURITY.md`, and the fork's status and plan files
- `AI_POLICY.md`, which this fork removed
- release and update settings: `main/electron-builder.yml`, `main/src/AppUpdater.ts`, and the `version` in `main/package.json`
- anything that would go against the product rules in `AGENTS.md` (OCR off by default, no separate capture action, no Italian in parts, GeForce NOW only)

Look harder at:

- a new dependency or a changed lockfile: what the package is, who publishes it, why it is needed
- a new network address, a changed proxy host, or code that reads files or the screen
- game data under `renderer/public/data` and `dataParser/`: take it as a whole, then run the parser tests

### 4. Check locally

All of these must pass before the branch is pushed:

```sh
pre-commit run --all-files
(cd main && npm ci && npm run lint && npm run check-types && npm run build)
(cd renderer && npm ci && npm run lint && npm run build && npx vitest run && npx playwright install chromium && npm run test:e2e)
```

Add a test for every adapted change that alters behaviour. If a check cannot be run where the agent runs, say so in the pull request and rely on the GitHub checks for it.

### 5. Open the pull request

Commit the merge, then record the sync in the same branch:

- [`maintainers/archive/upstream-audit-2026-12-10.md`](archive/upstream-audit-2026-12-10.md): the upstream commit merged up to, and each change that was adapted or left out, with the reason.
- [`maintainers/history.md`](history.md): the pull request, the checks that were run, and what was not checked.

Title: `chore: sync with upstream dev through <short sha>`. The body lists the upstream commits (hash and subject), the decision for each group, the checks that were run, and what could not be checked.

### 6. Review and merge

Read the whole diff of the pull request as a reviewer who did not write it: correctness, security, the product rules, tests for new behaviour, nothing from the "always keep the fork's side" list changed by accident.

Wait for the checks. Merge with a merge commit only if all of them passed. Otherwise fix the branch, or leave the pull request as a draft with a comment.

## Path table

When a file is moved or split in this fork, add a row, so that later upstream changes to the old path are ported to the new one.

| Upstream path | Path in this fork | Since |
| ------------- | ----------------- | ----- |
| `AI_POLICY.md` | removed           | 2026-12-10 |

## Not covered

Open pull requests and issues of the upstream project are not read by this procedure, only commits on `upstream/dev`. `maintainers/archive/upstream-audit-2026-12-10.md` holds the last review of those.
