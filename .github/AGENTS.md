# .github/

GitHub settings and community files for the fork: contributing guide, security policy, support page, issue and pull request templates, Dependabot, funding, the Copilot agent profile, and the CI in `workflows/`. No app code.

## Key files

- `CONTRIBUTING.md`: setup, commands, tests per package, rules for features and pull requests, upstream changes, dependency updates.
- `SECURITY.md`: supported versions (the newest release only, pre-releases included until v0.17.0) and private vulnerability reports. `SUPPORT.md`: where to get help.
- `pull_request_template.md`: summary, roadmap step, validation, platforms, checklist.
- `ISSUE_TEMPLATE/bug-report.yml`: bug form; its version dropdown is checked against the app version.
- `ISSUE_TEMPLATE/feature-request.yml`: feature form with a required check that the feature sends no automated input to the game.
- `ISSUE_TEMPLATE/config.yml`: contact links to the fork's Discussions and the security policy.
- `dependabot.yml`: weekly updates for npm in `main`, `renderer` and `docs`, and for GitHub Actions.
- `agents/ee2-maintainer.agent.md`: Copilot agent profile that points to the root `AGENTS.md`.

## Rules

- The first entry of the bug-report version dropdown must equal `version` in `main/package.json`, or `scripts/check-versions.py` (root pre-commit hook `check-version-consistency`) fails. Add a new release at the top and raise `default` by one so it still selects "Change me". No other dropdown option may start with a version number.
- Links in issue templates go to `foo-l/Exiled-Exchange-2` and `foo-l.github.io/Exiled-Exchange-2`, not upstream.
- `CONTRIBUTING.md`, the pull request template and `ISSUE_TEMPLATE/feature-request.yml` repeat product rules from the root `AGENTS.md`; change them together.
- A new npm package folder needs its own entry in `dependabot.yml`.
- Keep the agent profile a pointer; put rules in the root `AGENTS.md`.

## Tests

- No tests. From the repo root, `python3 scripts/check-versions.py` checks the version; `pre-commit run --all-files` runs it and `check-yaml` on these files.
