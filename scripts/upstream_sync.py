#!/usr/bin/env python3
"""Merge an upstream branch (master unless --upstream-ref names another) into a sync branch, push it and open an issue.

Automates maintainers/upstream-sync.md. Standard library only. The merged tree
is never run: no npm, no tests. The script opens no pull request and merges
nothing: a person opens the pull request from the branch, so its checks start.
"""

import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = "foo-l/Exile-Emporium"
UPSTREAM_URL = "https://github.com/Kvan7/Exiled-Exchange-2.git"
BRANCH_PREFIX = "sync/upstream-"
OWNER = REPO.split("/")[0]
# only issues the workflow itself wrote are trusted; without --search, gh finds them under
# this login and not under "app/github-actions"
BOT_AUTHOR = "github-actions[bot]"
ISSUE_TITLE = "Upstream sync needs a person"
READY_TITLE = "Upstream sync ready"
WORKFLOW_DIR = ".github/workflows/"
KEEP_FILE = ROOT / ".github/upstream-sync-keep.txt"
SYNC_DOC = ROOT / "maintainers/upstream-sync.md"
BOT = {
    "GIT_AUTHOR_NAME": "github-actions[bot]",
    "GIT_COMMITTER_NAME": "github-actions[bot]",
    "GIT_AUTHOR_EMAIL": "41898282+github-actions[bot]@users.noreply.github.com",
    "GIT_COMMITTER_EMAIL": "41898282+github-actions[bot]@users.noreply.github.com",
    "GIT_TERMINAL_PROMPT": "0",
}
NO_HOOKS = ["-c", "core.hooksPath=/dev/null"]
OLD_NAME = re.compile(r"Exiled Exchange 2|EE2|exiled-exchange-2|流亡交易所")
CREDIT = re.compile(r"://|Kvan7|SnosMe")  # credit and link places
HOST = re.compile(r"(?:https?|wss?)://([A-Za-z0-9.-]+)")
GAME_DATA = ("renderer/public/data/", "dataParser/")
CODE = ("main/", "renderer/", "ipc/", "scripts/")
MANIFEST = re.compile(r"(^|/)(package\.json|pyproject\.toml|requirements[^/]*\.txt)$")
LOCKFILE = re.compile(r"(^|/)(package-lock\.json|uv\.lock)$")
MAX_LINES = 60
MAX_BODY = 60000


# ---- pure functions -------------------------------------------------------


def clean(text, limit=200):
    """Make untrusted text safe inside a fenced code block of ``` fences."""
    text = "".join(c if c.isprintable() else " " for c in text)
    return text.replace("`", "'")[:limit]


def parse_keep(text):
    whole, hunks = [], []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        (hunks if line.startswith("~") else whole).append(line.lstrip("~"))
    return whole, hunks


def matches(path, patterns):
    return any(
        path.startswith(p) if p.endswith("/") else fnmatch.fnmatchcase(path, p)
        for p in patterns
    )


def group_files(paths):
    groups = {"game data": [], "code": [], "other": []}
    for p in paths:
        key = "game data" if p.startswith(GAME_DATA) else "code" if p.startswith(CODE) else "other"
        groups[key].append(p)
    return groups


def parse_path_table(text):
    """Rows of the path table of upstream-sync.md as (upstream path, fork state)."""
    rows = []
    for line in text.splitlines():
        if not line.startswith("| `"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        old = cells[0].split("`")[1]
        if cells[1].startswith("removed"):
            rows.append((old, "removed"))
        elif cells[1].startswith("`"):
            rows.append((old, cells[1].split("`")[1]))
    return rows


def moved_state(path, table):
    """Exact paths first, then the rows with a folder or a glob."""
    for old, new in table:
        if old == path:
            return new
    for old, new in table:
        if matches(path, [old]):
            return new
    return None


def workflow_files(paths):
    """Upstream files under .github/workflows/: a push with GITHUB_TOKEN that changes them is rejected."""
    return sorted({p for p in paths if p.startswith(WORKFLOW_DIR)})


def parse_diff(text):
    """Added and removed lines per file of a `git diff -U0` output."""
    added, removed, cur, in_hunk = {}, {}, None, False
    for line in text.splitlines():
        if line.startswith("diff --git"):
            cur, in_hunk = None, False
        elif in_hunk and cur and line[:1] == "+":
            added[cur].append(line[1:])
        elif in_hunk and cur and line[:1] == "-":
            removed[cur].append(line[1:])
        elif line.startswith("@@"):
            in_hunk = True
        elif not in_hunk and line.startswith("+++ b/"):
            cur = line[6:]
            added[cur], removed[cur] = [], []
    return added, removed


def old_name_lines(added):
    return [
        (p, l) for p, ls in added.items() for l in ls if OLD_NAME.search(l) and not CREDIT.search(l)
    ]


def new_hosts(added, removed):
    hosts = {}
    for p, ls in added.items():
        if not p.startswith(CODE):
            continue
        gone = {h for l in removed.get(p, []) for h in HOST.findall(l)}
        for l in ls:
            for h in HOST.findall(l):
                if h not in gone:
                    hosts.setdefault(h, p)
    return sorted(hosts.items())


def block(lines, limit=MAX_LINES):
    lines = [clean(l) for l in lines]
    more = [f"... and {len(lines) - limit} more"] if len(lines) > limit else []
    return "```\n" + "\n".join(lines[:limit] + more) + "\n```\n"


def section(title, lines, empty="None."):
    return f"### {title}\n\n" + (block(lines) if lines else empty + "\n") + "\n"


def build_issue_body(i):
    groups = group_files(i["files"])
    branch, sha8 = i["branch"], i["sha8"]
    out = [
        f"The upstream sync workflow (`scripts/upstream_sync.py`) merged upstream `{i['ref']}` through "
        f"`{sha8}` into the branch `{branch}`. **Nobody has reviewed it.** The workflow opens no pull "
        "request and merges nothing.\n\n"
        "Upstream commit subjects and file names below are untrusted text, shown in code blocks.\n\n",
        section(f"Upstream commits ({len(i['commits'])})", [f"{s} {t}" for s, t in i["commits"]]),
        "### Changed files\n\n",
    ]
    for name, files in groups.items():
        out.append(f"{name} ({len(files)}):\n\n" + (block(files) if files else "None.\n") + "\n")
    out += [
        section("Fork's side kept in a conflict", [f"{p}  ({m})" for p, m in i["kept"]]),
        section(
            "Upstream changed a file this fork moved or removed",
            [f"{p}  ->  {s}" for p, s in i["moved"]],
        ),
        section(
            "Keep-list files that merged without a conflict, so upstream's change came in",
            i["keep_clean"],
        ),
        section("Added lines with an old app name outside credit and link places, to check", [f"{p}: {l.strip()}" for p, l in i["names"]]),
        section("New or changed dependencies (manifests and lock files touched)", i["manifests"]),
        section("New host names in added lines of code", [f"{h}  ({p})" for h, p in i["hosts"]]),
    ]
    compare = f"https://github.com/{REPO}/compare/master...{branch}?expand=1"
    tail = (
        "### What a person does now\n\n"
        f"1. Open the pull request from the branch: {compare}, or\n"
        f"   `gh pr create --repo {REPO} --base master --head {branch} "
        f"--title \"chore: sync with upstream {i['ref']} through {sha8}\"` "
        "with a body that says `Closes #<the number of this issue>`. "
        "Opened by a person, the pull request starts the required checks by itself.\n"
        "2. In `maintainers/history.md`, replace `#?` in the new row of \"Upstream syncs\" by the pull request number.\n"
        "3. Read the diff and follow `maintainers/upstream-sync.md` from step 3.\n"
        "4. Merge with a merge commit, never squash or rebase, once the three required checks pass.\n"
    )
    body = "".join(out)[: MAX_BODY - len(tail) - 5]
    if body.count("```") % 2:  # the cut fell inside a code block
        body += "\n```"
    return body + "\n" + tail


def decide_wait(refs, prs, issues):
    """The way is free ("free"), a sync waits for a person ("waiting"), or branches have nothing
    that waits on them ("stray"). refs: names of the fork's sync branches; prs: (head name, head owner)
    of the open pull requests; issues: (title, body) of the open issues the workflow wrote itself.
    A branch waits when a pull request from the fork has its name, an own "ready" issue names it, or
    an own "needs a person" issue is open (which is how a stray branch is reported once)."""
    held = any(t.startswith(ISSUE_TITLE) for t, _ in issues)
    stray = [
        r for r in refs
        if not (held or (r, OWNER) in prs or any(t.startswith(READY_TITLE) and r in f"{t}\n{b}" for t, b in issues))
    ]
    return ("stray", stray) if stray else ("waiting", refs) if refs else ("free", [])


def build_person_text(sha8, ref, headline, items):
    return (
        f"The upstream sync for `{ref}` through `{sha8}`: {headline} "
        "Nothing was pushed. A person or a local agent must do this sync by hand with "
        "`maintainers/upstream-sync.md`.\n\nFiles (untrusted names):\n\n"
        + block(items)
    )


def add_history_row(text, sha8, prev, count):
    after = f"`{prev}`" if prev else "the previous sync"
    row = (
        f"| #? | `{sha8}`, {count} commits after {after} | the GitHub checks of the pull request "
        "| everything else: prepared by the sync workflow, not reviewed when the row was written |"
    )
    lines = text.split("\n")
    start = lines.index("## Upstream syncs")
    last = start
    for n in range(start + 1, len(lines)):
        if lines[n].startswith("## "):
            break
        if lines[n].startswith("|"):
            last = n
    lines.insert(last + 1, row)
    return "\n".join(lines)


def set_status_line(text, sha8, ref, prev):
    new = (
        f"- **Upstream:** the fork is 0 commits behind `upstream/{ref}` once the sync pull request "
        f"(`{sha8}`) is merged; before it, `{prev or 'the previous sync'}`."
    )
    return re.sub(r"^- \*\*Upstream:\*\*.*$", lambda _: new, text, count=1, flags=re.M)


def self_test():
    whole, hunks = parse_keep("# c\n\n.github/\nREADME.md\n~main/package.json\n*.lock\n")
    assert whole == [".github/", "README.md", "*.lock"] and hunks == ["main/package.json"]
    assert matches(".github/workflows/x.yml", whole) and matches("a/b.lock", whole)
    assert not matches("docs/README.md", whole) and not matches(".githubx/a", whole)
    g = group_files(["renderer/public/data/en/a.json", "dataParser/x.py", "main/src/a.ts", "docs/a.md", "ipc/t.ts"])
    assert g == {"game data": ["renderer/public/data/en/a.json", "dataParser/x.py"], "code": ["main/src/a.ts", "ipc/t.ts"], "other": ["docs/a.md"]}
    table = parse_path_table("| a | b |\n| `docs/a.md` | `docs/f/a.md` (x) | d |\n| `Z.md` | removed (y) | d |\n| `img/*` | `images/*` | d |\n| `img/map.png` | removed | d |\n| `d/` (unused) | removed: `x` | d |\n")
    assert moved_state("docs/a.md", table) == "docs/f/a.md" and moved_state("Z.md", table) == "removed"
    assert moved_state("img/x.png", table) == "images/*" and moved_state("q", table) is None
    assert moved_state("img/map.png", table) == "removed" and moved_state("d/a", table) == "removed"
    diff = (
        "diff --git a/main/a.ts b/main/a.ts\n--- a/main/a.ts\n+++ b/main/a.ts\n@@ -1 +1,2 @@\n"
        "-fetch('https://old.example.com/x')\n+fetch('https://evil.example.org/x')\n+++ not a header\n"
        "+title: Exiled Exchange 2\n+see https://github.com/Kvan7/Exiled-Exchange-2 for EE2\n"
    )
    added, removed = parse_diff(diff)
    assert added["main/a.ts"][1] == "++ not a header" and removed["main/a.ts"] == ["fetch('https://old.example.com/x')"]
    assert old_name_lines(added) == [("main/a.ts", "title: Exiled Exchange 2")]
    assert new_hosts(added, removed) == [("evil.example.org", "main/a.ts"), ("github.com", "main/a.ts")]
    nasty = "fix `x`\n```\n@everyone #1 <b>\u202e" + "a" * 500
    assert "`" not in clean(nasty) and "\n" not in clean(nasty) and len(clean(nasty)) == 200
    body = build_issue_body({
        "ref": "dev", "sha8": "abcd1234", "branch": "sync/upstream-abcd1234", "commits": [("abc1234", "evil ```\n@everyone")],
        "files": ["a.md"], "kept": [(".github/x", "whole file")], "moved": [("docs/a.md", "docs/f/a.md")],
        "keep_clean": [], "names": [("a.md", "Exiled Exchange 2")], "manifests": ["main/package.json"],
        "hosts": [("h.example", "main/a.ts")],
    })
    assert "Nobody has reviewed" in body and "opens no pull request" in body and "workflow_dispatch" not in body
    assert "compare/master...sync/upstream-abcd1234?expand=1" in body and "gh pr create --repo foo-l/Exile-Emporium --base master --head sync/upstream-abcd1234" in body
    assert "Closes #" in body and "merge commit" in body
    assert body.count("```") % 2 == 0 and "evil " + "'" * 3 in body and "docs/a.md  ->  docs/f/a.md" in body
    assert "None." in body and "abc1234 evil" in body
    huge = build_issue_body({**{k: [] for k in ("kept", "moved", "keep_clean", "names", "manifests", "hosts")}, "ref": "dev", "sha8": "a", "branch": "b", "commits": [], "files": ["x" * 190] * 5000})
    assert len(huge) <= MAX_BODY and "What a person does now" in huge
    long = "x" * 190
    cut = build_issue_body({
        "ref": "dev", "sha8": "a", "branch": "b", "commits": [("abc1234", long)] * 100, "files": [long] * 100,
        "kept": [(long, "m")] * 100, "moved": [(long, "m")] * 100, "keep_clean": [long] * 100,
        "names": [(long, "n")] * 100, "manifests": [long] * 100, "hosts": [(long, "h")] * 100,
    })
    head = cut[: cut.index("### What a person does now")]
    assert len(cut) <= MAX_BODY and head.count("```") % 2 == 0 and head.rstrip().endswith("```")
    b = "sync/upstream-aaaaaaaa"
    ready, need = (f"{READY_TITLE}: dev through aaaaaaaa", f"see {b}"), (f"{ISSUE_TITLE}: upstream dev through aaaaaaaa", "x")
    assert decide_wait([], [], [ready]) == ("free", [])
    assert decide_wait([], [(b, "evil")], []) == ("free", [])
    assert decide_wait([b], [], [ready]) == ("waiting", [b])
    assert decide_wait([b], [(b, OWNER)], []) == ("waiting", [b])
    assert decide_wait([b], [(b, "evil")], []) == ("stray", [b])
    assert decide_wait([b], [], []) == ("stray", [b])
    assert decide_wait([b], [], [need]) == ("waiting", [b])
    assert decide_wait([b], [], [(READY_TITLE, "sync/upstream-bbbbbbbb")]) == ("stray", [b])
    assert "abcd1234" in build_person_text("abcd1234", "dev", "h.", ["x/`y"]) and "x/'y" in build_person_text("a", "dev", "h.", ["x/`y"])
    assert workflow_files(["a/b", ".github/workflows/x.yml", ".github/ISSUE_TEMPLATE/a.yml", ".github/workflows/x.yml"]) == [".github/workflows/x.yml"]
    assert workflow_files([]) == [] and workflow_files(["scripts/x.py"]) == []
    hist = "## Upstream syncs\n\n| PR |\n| -- |\n| #1 | `aaaaaaaa`, x |\n\n## Next\n| #9 |\n"
    out = add_history_row(hist, "bbbbbbbb", "aaaaaaaa", 3)
    assert out.index("| #? | `bbbbbbbb`, 3 commits after `aaaaaaaa`") == out.index("| #1 |") + len("| #1 | `aaaaaaaa`, x |\n")
    empty = add_history_row("## Upstream syncs\n\n| PR |\n| -- |\n\n## Next\n| #9 |\n", "bbbbbbbb", None, 3)
    assert empty.index("| #? |") < empty.index("## Next") and empty.index("| -- |") < empty.index("| #? |")
    assert "- **Upstream:** the fork is 0 commits behind `upstream/dev` once the sync pull request (`bbbbbbbb`)" in set_status_line("a\n- **Upstream:** old\nb", "bbbbbbbb", "dev", "aaaaaaaa")
    print("self-test passed")


# ---- git and GitHub -------------------------------------------------------


def run(args, cwd=ROOT, token=None, check=True):
    # the token reaches only the gh calls and the push, as GH_TOKEN; no subprocess sees SYNC_TOKEN
    env = {k: v for k, v in os.environ.items() if k not in ("GH_TOKEN", "GITHUB_TOKEN", "SYNC_TOKEN")}
    env.update(BOT)
    if token:
        env["GH_TOKEN"] = token
    p = subprocess.run(args, cwd=cwd, env=env, text=True, errors="surrogateescape", capture_output=True)
    if check and p.returncode:
        sys.exit(f"command failed ({p.returncode}): {' '.join(args[:4])}\n{p.stderr.strip()}")
    return p


def git(wd, *args, check=True):
    return run(["git", *NO_HOOKS, "-c", "core.quotepath=false", *args], cwd=wd, check=check)


def gh(token, *args):
    return run(["gh", *args], token=token).stdout


def unmerged(wd):
    """Path -> set of stages present, for the files the merge could not settle."""
    found = {}
    for entry in git(wd, "ls-files", "-u", "-z").stdout.split("\0"):
        if entry:
            meta, path = entry.split("\t", 1)
            found.setdefault(path, set()).add(int(meta.split()[2]))
    return found


def settle(wd, path, stages, whole, hunks, table):
    """Settle one conflict. Returns (kept, moved, left) where one entry is set."""
    kept_whole, kept_hunks = matches(path, whole), matches(path, hunks)
    if kept_hunks and stages == {1, 2, 3}:
        parts = []
        for stage in (2, 1, 3):  # ours, base, theirs
            f = tempfile.NamedTemporaryFile("w", errors="surrogateescape", delete=False)
            f.write(git(wd, "show", f":{stage}:{path}").stdout)
            f.close()
            parts.append(f.name)
        merged = run(["git", "merge-file", "-p", "--ours", *parts], cwd=wd, check=False)
        for name in parts:
            os.unlink(name)
        if merged.returncode >= 127:
            sys.exit(f"git merge-file failed for {path}")
        (Path(wd) / path).write_text(merged.stdout, errors="surrogateescape")
        git(wd, "add", "--", path)
        return ("kept", (path, "conflicting parts only"))
    if kept_whole or (stages == {1, 3} and not kept_hunks):
        if 2 in stages:
            git(wd, "checkout", "--ours", "--", path)
            git(wd, "add", "--", path)
        else:
            git(wd, "rm", "-q", "--", path)
        if kept_whole:
            return ("kept", (path, "whole file" if 2 in stages else "fork's deletion"))
        return ("moved", (path, moved_state(path, table) or "no row in the path table"))
    return ("left", path)


def existing_work(token, repo):
    """decide_wait for the fork's own state: its sync branches, its pull requests, the issues the workflow wrote."""
    refs = gh(token, "api", f"repos/{repo}/git/matching-refs/heads/{BRANCH_PREFIX}", "--jq", ".[].ref").split()
    refs = [r.removeprefix("refs/heads/") for r in refs]
    if not refs:
        return decide_wait([], [], [])
    prs = json.loads(gh(token, "pr", "list", "--repo", repo, "--state", "open", "--limit", "100", "--json", "headRefName,headRepositoryOwner"))
    prs = [(p["headRefName"], (p["headRepositoryOwner"] or {}).get("login")) for p in prs]
    issues = json.loads(gh(token, "issue", "list", "--repo", repo, "--author", BOT_AUTHOR, "--state", "open", "--limit", "100", "--json", "title,body"))
    return decide_wait(refs, prs, [(i["title"], i["body"]) for i in issues])


def open_issues(token, repo, prefix):
    jq = f'.[] | select(.title | startswith("{prefix}")) | .number'
    return gh(token, "issue", "list", "--repo", repo, "--author", BOT_AUTHOR, "--state", "open", "--search", f'"{prefix}" in:title', "--json", "number,title", "--jq", jq).split()


def issue_text(token, repo, number):
    return gh(token, "issue", "view", number, "--repo", repo, "--json", "title,comments", "--jq", '[.title, .comments[].body] | join("\n")')


def report_person(token, repo, sha8, ref, headline, items, dry):
    """One issue "needs a person"; a comment on the open one when it does not name sha8 yet."""
    text = build_person_text(sha8, ref, headline, items)
    print(f"--- issue text ---\n{text}")
    if dry:
        return
    issues = open_issues(token, repo, ISSUE_TITLE)
    if not issues:
        gh(token, "issue", "create", "--repo", repo, "--title", f"{ISSUE_TITLE}: upstream {ref} through {sha8}", "--body", text)
    elif sha8 in issue_text(token, repo, issues[0]):
        print(f"issue {issues[0]} already names {sha8}; nothing to add")
    else:
        gh(token, "issue", "comment", issues[0], "--repo", repo, "--body", text)


def last_synced(wd):
    text = (Path(wd) / "maintainers/history.md").read_text()
    section = text.split("## Upstream syncs", 1)[1].split("\n## ", 1)[0]
    rows = [l for l in section.splitlines() if l.startswith("| #")]
    m = re.search(r"`([0-9a-f]{8})`", rows[-1]) if rows else None
    return m.group(1) if m else None


def sync(args):
    dry, ref = args.dry_run, args.upstream_ref
    token = os.environ.get("SYNC_TOKEN")
    repo = os.environ.get("GITHUB_REPOSITORY", REPO)
    if not dry and not token:
        sys.exit("SYNC_TOKEN is not set")
    git(ROOT, "fetch", "-q", "--no-tags", UPSTREAM_URL, ref)
    sha = git(ROOT, "rev-parse", "FETCH_HEAD").stdout.strip()
    sha8 = sha[:8]
    base = git(ROOT, "rev-parse", "HEAD").stdout.strip()
    ahead = int(git(ROOT, "rev-list", "--count", f"{base}..{sha}").stdout)
    if not ahead:
        return print("nothing to sync")
    print(f"upstream {ref} is {ahead} commits ahead, head {sha8}")
    branch = f"{BRANCH_PREFIX}{sha8}"
    kind, items = existing_work(token, repo)
    if kind == "waiting":
        return print(f"a sync is waiting ({', '.join(items)}); stopping")
    if kind == "stray":
        return report_person(
            token, repo, sha8, ref, "a sync branch is left behind and nothing waits on it. Keep the branch "
            "and leave this issue open to hold syncs back; delete the branch and close this issue to have "
            "the sync prepared again.", items, dry,
        )
    touched = workflow_files(git(ROOT, "log", "--name-only", "--format=", f"{base}..{sha}", "--", WORKFLOW_DIR).stdout.splitlines())
    if touched:
        return report_person(
            token, repo, sha8, ref, "upstream commits change workflow files, which a push with the "
            "workflow token cannot carry.", touched, dry,
        )
    whole, hunks = parse_keep(KEEP_FILE.read_text())
    table = parse_path_table(SYNC_DOC.read_text())

    wd = ROOT
    if dry:
        wd = tempfile.mkdtemp(prefix="upstream-sync-")
        git(ROOT, "worktree", "add", "-q", "--detach", wd, base)
    try:
        return merge_and_open(args, wd, base, sha, branch, whole, hunks, table, token, repo)
    finally:
        if dry:
            git(ROOT, "worktree", "remove", "--force", wd)


def merge_and_open(args, wd, base, sha, branch, whole, hunks, table, token, repo):
    dry, ref, sha8 = args.dry_run, args.upstream_ref, sha[:8]
    if not dry:
        git(wd, "switch", "-q", "-c", branch)
    # renormalize: a file whose line endings the fork changed must not conflict line by line
    merge = git(wd, "-c", "merge.renormalize=true", "merge", "--no-ff", "--no-commit", sha, check=False)
    kept, moved, left = [], [], []
    conflicts = unmerged(wd)
    if merge.returncode and not conflicts:
        sys.exit(f"merge failed without conflicts:\n{merge.stdout}{merge.stderr}")
    for path, stages in sorted(conflicts.items()):
        kind, item = settle(wd, path, stages, whole, hunks, table)
        {"kept": kept, "moved": moved, "left": left}[kind].append(item)
    if left:
        git(wd, "merge", "--abort")
        return report_person(
            token, repo, sha8, ref, "there are conflicts that the workflow does not settle.", left, dry,
        )

    git(wd, "commit", "-q", "-m", f"Merge upstream {ref} through {sha8}")
    head = git(wd, "rev-parse", "HEAD").stdout.strip()
    files = git(wd, "diff", "--name-only", "-z", base, head).stdout.split("\0")[:-1]
    added, removed = parse_diff(git(wd, "diff", "-U0", "--no-color", base, head).stdout)
    kept_paths = {p for p, _ in kept} | {p for p, _ in moved}
    commits = [tuple(l.split(" ", 1)) for l in git(wd, "log", "--no-merges", "--reverse", "--format=%h %s", f"{base}..{sha}").stdout.splitlines()]
    body = build_issue_body({
        "ref": ref, "sha8": sha8, "branch": branch, "commits": commits, "files": files, "kept": kept, "moved": moved,
        "keep_clean": [f for f in files if f not in kept_paths and matches(f, whole + hunks)],
        "names": old_name_lines(added),
        "manifests": [f for f in files if MANIFEST.search(f) or LOCKFILE.search(f)]
        + [f"{p}: {l.strip()}" for p, ls in added.items() if MANIFEST.search(p) for l in ls],
        "hosts": new_hosts(added, removed),
    })
    title = f"{READY_TITLE}: {ref} through {sha8}"
    print(f"--- issue: {title} ---\n{body}")

    prev = last_synced(wd)
    count = git(wd, "rev-list", "--count", "--no-merges", f"{prev}..{sha}", check=False).stdout.strip() if prev else ""
    for rel, edit in (
        ("maintainers/history.md", lambda t: add_history_row(t, sha8, prev, count or "some")),
        ("maintainers/status.md", lambda t: set_status_line(t, sha8, ref, prev)),
    ):
        path = Path(wd) / rel
        path.write_text(edit(path.read_text()))
    git(wd, "add", "maintainers/history.md", "maintainers/status.md")
    git(wd, "commit", "-q", "-m", "docs: record the upstream sync")
    print(git(wd, "diff", "--stat", "HEAD~1", "HEAD").stdout)
    if dry:
        return
    git_push(wd, branch, token)
    try:
        body_file = Path(tempfile.mkdtemp()) / "body.md"
        body_file.write_text(body)
        url = gh(token, "issue", "create", "--repo", repo, "--title", title, "--body-file", str(body_file)).strip()
    except SystemExit:
        git_push(wd, branch, token, delete=True)  # no issue, so nothing would tell anyone about the branch
        raise
    print(f"pushed {branch}; opened {url}")


def git_push(wd, branch, token, delete=False):
    helper = ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
    run(["git", *NO_HOOKS, *helper, "push", "origin", *(["--delete"] if delete else []), branch], cwd=wd, token=token, check=not delete)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--dry-run", action="store_true", help="local steps in a temporary worktree; push and write nothing")
    ap.add_argument("--upstream-ref", default="master")
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9._/-]+", args.upstream_ref) or args.upstream_ref.startswith("-"):
        sys.exit("bad --upstream-ref")
    self_test() if args.self_test else sync(args)


if __name__ == "__main__":
    main()
