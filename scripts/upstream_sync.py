#!/usr/bin/env python3
"""Merge upstream's dev branch into a sync branch and open the pull request.

Automates maintainers/upstream-sync.md. Standard library only. The merged tree
is never run: no npm, no tests (the Test workflow does that in its own run).
"""

import argparse
import fnmatch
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
ISSUE_TITLE = "Upstream sync needs a person"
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
        old = cells[0].strip("`")
        if cells[1].startswith("removed"):
            rows.append((old, "removed"))
        elif cells[1].startswith("`"):
            rows.append((old, cells[1].split("`")[1]))
    return rows


def moved_state(path, table):
    for old, new in table:
        if matches(path, [old]):
            return new
    return None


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


def build_pr_body(i):
    groups = group_files(i["files"])
    out = [
        f"Opened by the upstream sync workflow (`scripts/upstream_sync.py`) for upstream `{i['ref']}` "
        f"through `{i['sha8']}`. **Nobody has reviewed this pull request.** The workflow never merges: "
        "a person, or a local agent on the owner's request, reads the diff and merges with a merge "
        "commit (`maintainers/upstream-sync.md`).\n\n"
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
        "### Checks\n\n"
        "A pull request opened with the workflow's token starts no `pull_request` workflows, so the "
        "workflow started the Test workflow on this branch by hand (`workflow_dispatch`); the three "
        "required checks appear on the head commit. If they do not appear, close and reopen the "
        "pull request.\n",
    ]
    return "".join(out)[:MAX_BODY]


def build_issue_text(sha8, ref, conflicts):
    return (
        f"The upstream sync for `{ref}` through `{sha8}` has conflicts that the workflow does not settle. "
        "Nothing was pushed. A person or a local agent must do this sync by hand with "
        "`maintainers/upstream-sync.md`.\n\nConflicting files (untrusted names):\n\n"
        + block(conflicts)
    )


def add_history_row(text, number, sha8, prev, count):
    after = f"`{prev}`" if prev else "the previous sync"
    row = (
        f"| #{number} | `{sha8}`, {count} commits after {after} | the GitHub checks of the pull request "
        "| everything else: opened by the sync workflow, not reviewed when the row was written |"
    )
    lines = text.split("\n")
    start = lines.index("## Upstream syncs")
    last = max(n for n in range(start, len(lines)) if lines[n].startswith("| #") or n == start)
    for n in range(start + 1, len(lines)):
        if lines[n].startswith("## "):
            break
        if lines[n].startswith("| #"):
            last = n
    lines.insert(last + 1, row)
    return "\n".join(lines)


def set_status_line(text, number, sha8, ref, prev):
    new = (
        f"- **Upstream:** the fork is 0 commits behind `upstream/{ref}` once the sync PR "
        f"(#{number}, `{sha8}`) is merged; before it, `{prev or 'the previous sync'}`."
    )
    return re.sub(r"^- \*\*Upstream:\*\*.*$", lambda _: new, text, count=1, flags=re.M)


def self_test():
    whole, hunks = parse_keep("# c\n\n.github/\nREADME.md\n~main/package.json\n*.lock\n")
    assert whole == [".github/", "README.md", "*.lock"] and hunks == ["main/package.json"]
    assert matches(".github/workflows/x.yml", whole) and matches("a/b.lock", whole)
    assert not matches("docs/README.md", whole) and not matches(".githubx/a", whole)
    g = group_files(["renderer/public/data/en/a.json", "dataParser/x.py", "main/src/a.ts", "docs/a.md", "ipc/t.ts"])
    assert g == {"game data": ["renderer/public/data/en/a.json", "dataParser/x.py"], "code": ["main/src/a.ts", "ipc/t.ts"], "other": ["docs/a.md"]}
    table = parse_path_table("| a | b |\n| `docs/a.md` | `docs/f/a.md` (x) | d |\n| `Z.md` | removed (y) | d |\n| `img/*` | `images/*` | d |\n")
    assert moved_state("docs/a.md", table) == "docs/f/a.md" and moved_state("Z.md", table) == "removed"
    assert moved_state("img/x.png", table) == "images/*" and moved_state("q", table) is None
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
    body = build_pr_body({
        "ref": "dev", "sha8": "abcd1234", "commits": [("abc1234", "evil ```\n@everyone")],
        "files": ["a.md"], "kept": [(".github/x", "whole file")], "moved": [("docs/a.md", "docs/f/a.md")],
        "keep_clean": [], "names": [("a.md", "Exiled Exchange 2")], "manifests": ["main/package.json"],
        "hosts": [("h.example", "main/a.ts")],
    })
    assert "Nobody has reviewed" in body and "workflow_dispatch" in body and "close and reopen" in body
    assert body.count("```") % 2 == 0 and "evil '''" in body and "docs/a.md  ->  docs/f/a.md" in body
    assert "None." in body and "abc1234 evil" in body
    assert "abcd1234" in build_issue_text("abcd1234", "dev", ["x/`y"]) and "x/'y" in build_issue_text("a", "dev", ["x/`y"])
    hist = "## Upstream syncs\n\n| PR |\n| -- |\n| #1 | `aaaaaaaa`, x |\n\n## Next\n| #9 |\n"
    out = add_history_row(hist, 5, "bbbbbbbb", "aaaaaaaa", 3)
    assert out.index("| #5 | `bbbbbbbb`, 3 commits after `aaaaaaaa`") == out.index("| #1 |") + len("| #1 | `aaaaaaaa`, x |\n")
    assert "- **Upstream:** the fork is 0 commits behind `upstream/dev` once the sync PR (#5, `bbbbbbbb`)" in set_status_line("a\n- **Upstream:** old\nb", 5, "bbbbbbbb", "dev", "aaaaaaaa")
    print("self-test passed")


# ---- git and GitHub -------------------------------------------------------


def run(args, cwd=ROOT, token=None, check=True):
    # the token reaches only the calls that push or use the API
    env = {k: v for k, v in os.environ.items() if k not in ("GH_TOKEN", "GITHUB_TOKEN")}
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
    prs = gh(token, "pr", "list", "--repo", repo, "--state", "open", "--limit", "100", "--json", "headRefName", "--jq", ".[].headRefName")
    refs = gh(token, "api", f"repos/{repo}/git/matching-refs/heads/{BRANCH_PREFIX}", "--jq", ".[].ref")
    return [b for b in (prs + refs).split() if BRANCH_PREFIX in b]


def report_conflicts(token, repo, sha8, ref, conflicts, dry):
    text = build_issue_text(sha8, ref, conflicts)
    print(f"--- issue text ---\n{text}")
    if dry:
        return
    issues = gh(token, "issue", "list", "--repo", repo, "--state", "open", "--search", f'"{ISSUE_TITLE}" in:title', "--json", "number,title", "--jq", ".[] | select(.title | startswith(\"" + ISSUE_TITLE + "\")) | .number").split()
    if not issues:
        gh(token, "issue", "create", "--repo", repo, "--title", f"{ISSUE_TITLE}: upstream {ref} through {sha8}", "--body", text)
        return
    seen = gh(token, "issue", "view", issues[0], "--repo", repo, "--json", "title,comments", "--jq", "[.title, .comments[].body] | join(\"\\n\")")
    if sha8 in seen:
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
    if open_work := existing_work(token, repo):
        return print(f"one sync at a time: {', '.join(open_work)} exists; stopping")
    branch = f"{BRANCH_PREFIX}{sha8}"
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
    merge = git(wd, "merge", "--no-ff", "--no-commit", sha, check=False)
    kept, moved, left = [], [], []
    conflicts = unmerged(wd)
    if merge.returncode and not conflicts:
        sys.exit(f"merge failed without conflicts:\n{merge.stdout}{merge.stderr}")
    for path, stages in sorted(conflicts.items()):
        kind, item = settle(wd, path, stages, whole, hunks, table)
        {"kept": kept, "moved": moved, "left": left}[kind].append(item)
    if left:
        git(wd, "merge", "--abort")
        return report_conflicts(token, repo, sha8, ref, left, dry)

    git(wd, "commit", "-q", "-m", f"Merge upstream {ref} through {sha8}")
    head = git(wd, "rev-parse", "HEAD").stdout.strip()
    files = git(wd, "diff", "--name-only", "-z", base, head).stdout.split("\0")[:-1]
    added, removed = parse_diff(git(wd, "diff", "-U0", "--no-color", base, head).stdout)
    kept_paths = {p for p, _ in kept} | {p for p, _ in moved}
    commits = [tuple(l.split(" ", 1)) for l in git(wd, "log", "--no-merges", "--reverse", "--format=%h %s", f"{base}..{sha}").stdout.splitlines()]
    body = build_pr_body({
        "ref": ref, "sha8": sha8, "commits": commits, "files": files, "kept": kept, "moved": moved,
        "keep_clean": [f for f in files if f not in kept_paths and matches(f, whole + hunks)],
        "names": old_name_lines(added),
        "manifests": [f for f in files if MANIFEST.search(f) or LOCKFILE.search(f)]
        + [f"{p}: {l.strip()}" for p, ls in added.items() if MANIFEST.search(p) for l in ls],
        "hosts": new_hosts(added, removed),
    })
    title = f"chore: sync with upstream {ref} through {sha8}"
    print(f"--- pull request: {title} ---\n{body}")

    number = "0"
    if not dry:
        git_push(wd, branch, token)
        body_file = Path(tempfile.mkdtemp()) / "body.md"
        body_file.write_text(body)
        url = gh(token, "pr", "create", "--repo", repo, "--base", "master", "--head", branch, "--title", title, "--body-file", str(body_file)).strip()
        number = url.rsplit("/", 1)[-1]
    prev = last_synced(wd)
    count = git(wd, "rev-list", "--count", "--no-merges", f"{prev}..{sha}", check=False).stdout.strip() if prev else ""
    for rel, edit in (
        ("maintainers/history.md", lambda t: add_history_row(t, number, sha8, prev, count or "some")),
        ("maintainers/status.md", lambda t: set_status_line(t, number, sha8, ref, prev)),
    ):
        path = Path(wd) / rel
        path.write_text(edit(path.read_text()))
    git(wd, "add", "maintainers/history.md", "maintainers/status.md")
    git(wd, "commit", "-q", "-m", "docs: record the upstream sync")
    print(git(wd, "diff", "--stat", "HEAD~1", "HEAD").stdout)
    if not dry:
        git_push(wd, branch, token)
        # a pull request opened with GITHUB_TOKEN starts no pull_request workflows
        gh(token, "workflow", "run", "test.yml", "--repo", repo, "--ref", branch)
        print(f"opened pull request {number} and started the Test workflow on {branch}")


def git_push(wd, branch, token):
    helper = ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
    run(["git", *NO_HOOKS, *helper, "push", "origin", branch], cwd=wd, token=token)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--dry-run", action="store_true", help="local steps in a temporary worktree; push and write nothing")
    ap.add_argument("--upstream-ref", default="dev")
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9._/-]+", args.upstream_ref) or args.upstream_ref.startswith("-"):
        sys.exit("bad --upstream-ref")
    self_test() if args.self_test else sync(args)


if __name__ == "__main__":
    main()
