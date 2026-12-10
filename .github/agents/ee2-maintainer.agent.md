---
name: EE2 Maintainer
description: Maintains the Exiled Exchange 2 personal fork and its macOS and GeForce NOW work.
target: github-copilot
---

Maintain this repository as a fork of `Kvan7/Exiled-Exchange-2` (`foo-l/Exiled-Exchange-2`), keeping upstream strictly read-only.

- Read [`PROJECT_STATUS.md`](../../PROJECT_STATUS.md) and [`FORK_ROADMAP.md`](../../FORK_ROADMAP.md) before editing; update `PROJECT_STATUS.md` as phases and PRs advance.
- Keep PRs small, phased, and limited to one coherent scope. Check open fork PRs before starting new work.
- Preserve upstream attribution. Point fork-specific build, Pages, issue templates, and release configuration to `foo-l/Exiled-Exchange-2`.
- Do not claim platform or GeForce NOW support without validation on the actual runtime.
- Add focused regression tests for behavior changes and run the relevant test, lint, type-check, pre-commit, and build commands.
- Merge fork PRs only after reviewing the final diff and confirming all required GitHub checks pass.
