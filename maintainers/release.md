# Release policy and procedure

The rules below apply to every release of the fork. The fork has 0 releases. The dry run of 2026-12-11 ran steps 5 to 9 on a test version; its result is under "Dry run". No release has been published, so steps 10 and 11 have not been run.

## Rules

- **Versions** follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). The version is `version` in `main/package.json`; the tag is `v` plus that version.
- **Below 1.0.0**, a release with any new feature, or with any change that breaks or removes part of the public surface, raises the minor number (0.17.0 to 0.18.0). A release with fixes only raises the patch number (0.17.0 to 0.17.1).
- **The public surface** is: the settings folder and the saved config format (a config saved by an earlier release still loads), the hotkeys and what each one does, the command-line flags `--listen`, `--no-overlay` and `--no-updates`, and the update feed (the GitHub repository and the `latest*.yml` files). The local HTTP and WebSocket endpoints are internal and not part of it.
- **A removal** is listed under "Deprecated" in `CHANGELOG.md` one release before it happens.
- **A published release never changes.** A fix ships as a new release. A release that must be pulled is not deleted; its `CHANGELOG.md` heading gets `[YANKED]`.
- **Tags are annotated**, on the `master` merge commit whose checks passed: `git tag -a vX.Y.Z -m "<name> X.Y.Z" <commit>`. No lightweight tags.
- **Pre-releases** use the version `X.Y.Z-beta.N` and the tag `vX.Y.Z-beta.N`, and are published with "Set as a pre-release" ticked. Installed copies of a plain version read only the latest release, which is never a pre-release; copies of a beta version are also offered pre-releases (electron-updater 6.8.11 sets `allowPrerelease` only when the running version has a pre-release part). electron-builder writes the same `latest*.yml` files for both, so no update channel is set. Never mark a plain `X.Y.Z` as a pre-release: no installed copy of a plain version would be offered it.
- **Every release is a draft first.** The Build of the tag uploads the files into it, the maintainer checks them, and the owner publishes it. The title is `<name> vX.Y.Z`.
- **The notes** follow the template at the end of this file, never a list of commits.
- **A release that fixes a vulnerability** has a GitHub security advisory, and its ID is in the notes. Only the latest release gets fixes ([`.github/SECURITY.md`](../.github/SECURITY.md)).

## First release

Owner decision of 2026-12-11; the owner left the timing to the maintainer.

- The first release is **v0.17.0**, a normal release, not a pre-release. It continues from upstream's 0.16.3, as renamed forks such as Valkey and OpenTofu kept their upstream's numbers; the repository already holds upstream's tags up to `v0.16.3`, `v0.1.0` among them.
- Its notes come from the `[Unreleased]` section of [`CHANGELOG.md`](../CHANGELOG.md), moved to `[0.17.0]`.
- It is published once these are merged:
  1. The rename: the fork's own app id, product name, settings folder and installer identity. Until then the fork installs over upstream's Exiled Exchange 2 and shares its settings.
  2. The GGG policy fixes: the item hotkey reads the clipboard once per press; the Heist gem hotkey works only with OCR on; the trade rate limiter honours `Retry-After` and the restriction time. Merged: #115, #123, #116 to #118.
  3. The fix for the macOS "Error while checking for updates". Merged: #126, then experimental automatic updates in #127.
  4. [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), with its "Needs a decision" items settled, the fonts among them. The licence texts ship with every package since #145; libuiohook's LGPL terms and the fonts remain.
- Before it, the one-time fork settings are done and the dry run has passed (both on 2026-12-11).

## One-time fork settings

Run once by the owner, or by the maintainer with the owner's agreement, before the first release. Immutability applies only to releases published after it is turned on.

- [x] **Immutable releases** (turned on 2026-12-11; the check printed `"enabled":true`): Settings > General > Releases, "Enable release immutability", or `gh api -X PUT repos/foo-l/Exiled-Exchange-2/immutable-releases`. A published release's files and tag can then no longer change. Check: `gh api repos/foo-l/Exiled-Exchange-2/immutable-releases` prints `"enabled":true`.
- [x] **Tag ruleset** (created 2026-12-11 as "Release tags", id 29265735, bypass for the Repository admin role): Settings > Rules > Rulesets > New tag ruleset, enforcement Active, target `refs/tags/v*`, rules "Restrict creations", "Restrict updates" and "Restrict deletions", with the owner (Repository admin) on the bypass list. Check: `gh api repos/foo-l/Exiled-Exchange-2/rulesets` lists it.

## How the build publishes

- [`.github/workflows/main.yml`](../.github/workflows/main.yml) (Build) runs on pushes to `master` and on `v*` tags. Its `package` job builds on `windows-2025`, `ubuntu-22.04` and `macos-15` and runs `npm run package -- -p onTag` with the workflow's `GITHUB_TOKEN`.
- `main/electron-builder.yml` publishes to GitHub, owner `foo-l`, repository `Exiled-Exchange-2`. The release tag is `v` plus `version` in `main/package.json`.
- With `onTag`, only a build of a `v*` tag publishes. It uploads to the draft release of that tag, or creates a draft when there is none. A `master` build or a manual run builds the packages and the `latest*.yml` files but uploads nothing, so it cannot replace the files of a draft. *(From electron-builder 26.18.1 `PublishManager.js` and `gitHubPublisher.js`; seen in the dry run.)*
- The `macos-15` job can wait for a runner. It found none on the merges of #86, #89, #90 and #91; the Build on `616724b8` built all three packages again. A missing runner leaves the draft without the macOS files.
- macOS packages are signed ad hoc (`identity: "-"`), with no Apple Developer ID and no notarization. The `afterSign` hook `main/build/mac-requirement.mjs` re-signs the app with the designated requirement `identifier "<appId>"`. An installed copy accepts an update only if the update meets that requirement, and the macOS updater installs only from the zip.
- A macOS release without that requirement installs as an update once (seen in a local test). The installed copy then has the default ad-hoc requirement, which pins the exact build; in another local test, that requirement rejected the next update. electron-builder only logs a warning when it skips `afterSign`, so step 9 checks the requirement. The requirement names the app id: a change of app id after a release would stop macOS updates of installed copies *(inferred, untested)*.

## Dry run

Before the first release, on the fork only. It runs steps 5 to 9 on a test version and is never published.

1. On a branch `release/dry-run-1` from `master`, set the version `0.17.0-dryrun.1` in the places of step 2, commit, and push the branch to `origin`.
2. Create the draft: `gh release create v0.17.0-dryrun.1 --repo foo-l/Exiled-Exchange-2 --draft --prerelease --title "dry run" --target <commit> --notes "Dry run, do not publish"`.
3. Tag and push: `git tag -a v0.17.0-dryrun.1 -m "dry run" <commit>`, then `git push origin v0.17.0-dryrun.1`.
4. Check as in steps 7 to 9: exactly one draft, with the files of step 8 named with `0.17.0-dryrun.1`; each `latest*.yml` gives that version and the `sha512` of its file; each package starts on its system, with the `licenses` folder inside and an `app-update.yml` that names the fork's repository.
5. Check that a build that is not of a tag uploads nothing: `gh workflow run main.yml --repo foo-l/Exiled-Exchange-2 --ref release/dry-run-1`. After it ends, the file ids and `updated_at` of the draft in `gh api repos/foo-l/Exiled-Exchange-2/releases` are unchanged.
6. Clean up: `gh release delete v0.17.0-dryrun.1 --repo foo-l/Exiled-Exchange-2 --cleanup-tag --yes` (deleting the tag needs the owner's bypass of the tag ruleset), `git tag -d v0.17.0-dryrun.1`, and `git push origin --delete release/dry-run-1`.

### Result, 2026-12-11

Run on branch `release/dry-run-1` (commit `7dcefdcb`, version `0.17.0-dryrun.1`), Build run 48747658826. All four jobs passed.

- **One draft, 11 files:** the installer and its blockmap, the portable `.exe`, the AppImage, the dmg and its blockmap, the macOS zip and its blockmap, and the three `latest*.yml`. GitHub lists the zip's blockmap as `Exiled.Exchange.2-0.17.0-dryrun.1-universal-mac.zip.blockmap`: electron-builder names it after `productName`, and GitHub turns the spaces into dots. Whether the macOS updater finds a blockmap under that name was not tested; without one electron-updater downloads the whole zip.
- **`latest*.yml`:** each gives version `0.17.0-dryrun.1`, and the `sha512` of the installer, the AppImage, the dmg and the zip equals the one computed from the downloaded file. `latest-mac.yml` lists the zip as `path`.
- **Inside the packages** (installer, portable, AppImage, and the app from the dmg and from the zip): the `licenses` folder with its six files, `cv-ocr/licenses` with two (not looked at in the portable `.exe`), and an `app-update.yml` with `owner: foo-l`, `repo: Exiled-Exchange-2`.
- **macOS signature**, for the app from the dmg and from the zip: `codesign -d -r-` prints `designated => identifier "com.electron.exiled-exchange-2"`, `codesign --verify --deep --strict` exits 0, the signature is ad hoc and the binary holds `x86_64` and `arm64`.
- **Started** on an Apple silicon Mac from the zip, with a data folder of its own: the log shows `v0.17.0-dryrun.1` and the overlay page loads. The update check reached the fork and failed with 404 on `latest-mac.yml` of `v0.17.0-dryrun.1`: a build with a pre-release version finds the tag before the draft is published. A plain version asks for the latest published release instead. The Windows and Linux packages were not started: no such machine was at hand.
- **A build that is not of a tag:** a manual Build of the same commit (run 48752014246) passed on the three systems and left the draft as it was: the same 11 file ids and `updated_at` values before and after. Its first `macos-15` job found no runner in 20 minutes ("The job was not acquired by Runner of type hosted even after multiple attempts") and passed when run again.
- **Clean-up:** the draft and its tag were deleted with `gh release delete --cleanup-tag`; the admin account's bypass of the tag ruleset applied without a further step. Then the local tag and the branch were deleted. `gh api repos/foo-l/Exiled-Exchange-2/releases` returns an empty list.

## Steps

1. **Check the release is ready.** Every item of "First release" is merged, the one-time fork settings are done, the dry run has passed, the required checks pass on `master`, and the owner agrees to start.
2. **Bump the version** in one pull request. `scripts/check-versions.py` (pre-commit hook `check-version-consistency`) fails unless all of these match:
   - `version` in `main/package.json`, and `version` and `packages[""].version` in `main/package-lock.json`: `npm version 0.17.0 --no-git-tag-version` in `main/` changes all three.
   - The first entry of the Version dropdown in `.github/ISSUE_TEMPLATE/bug-report.yml`: add `0.17.0` at the top and raise that field's `default` by one, so it still selects "Change me" (`.github/AGENTS.md`).
   - `appVersion` in `docs/.vitepress/config.js`, which builds the download links.
   - The file names in `README.md`, "Install and start" (`Exiled-Exchange-2-Setup-0.17.0.exe` and the others).

   Run `python3 scripts/check-versions.py`.
3. **Move the changelog** in the same pull request. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [0.17.0] - YYYY-MM-DD`, add an empty `## [Unreleased]` above it, and replace the link lines at the bottom:

   ```text
   [Unreleased]: https://github.com/foo-l/Exiled-Exchange-2/compare/v0.17.0...master
   [0.17.0]: https://github.com/foo-l/Exiled-Exchange-2/releases/tag/v0.17.0
   ```

   Change the sentence "The fork has no release yet" in the introduction.
4. **Merge** the pull request after the required checks pass. Wait for its Build on `master`; it publishes nothing.
5. **Create the draft release**, so that the three package jobs upload into one release *(done in the dry run)*:

   ```sh
   gh release create v0.17.0 --repo foo-l/Exiled-Exchange-2 --draft --title "<name> v0.17.0" --target <merge commit> --notes "Draft"
   ```

   Add `--prerelease` for an `X.Y.Z-beta.N` version. Without the draft, each package job that finds no release creates one; jobs that run at the same time could create two drafts.
6. **Tag the merge commit and push the tag:**

   ```sh
   git tag -a v0.17.0 -m "<name> 0.17.0" <merge commit>
   git push origin v0.17.0
   ```

   `git cat-file -t v0.17.0` must print `tag`, not `commit`.
7. **Wait for the Build of the tag.** All four jobs (`renderer` and three `package` jobs) must pass. A `package (macos-15)` job that waits for a runner holds up the release.
8. **Check the draft's files.** Expected, as in the dry run:

   | System | Files |
   | --- | --- |
   | Windows | `Exiled-Exchange-2-Setup-0.17.0.exe` and its `.blockmap` (installer), `Exiled-Exchange-2-0.17.0.exe` (portable), `latest.yml` |
   | macOS | `Exiled-Exchange-2-0.17.0-universal.dmg` and its `.blockmap`, `Exiled-Exchange-2-0.17.0-universal-mac.zip`, its blockmap as `Exiled.Exchange.2-0.17.0-universal-mac.zip.blockmap`, `latest-mac.yml` |
   | Linux | `Exiled-Exchange-2-0.17.0.AppImage`, `latest-linux.yml` |

   The names follow `productName`, so they change with the rename; update this table then. Each `latest*.yml` must give version 0.17.0 and the size and `sha512` of the file uploaded next to it. `latest-mac.yml` must list the zip: the macOS updater installs only from it.
9. **Validate the packages** on each system (`roadmap.md`, "The first release"): install or start the package, check that Settings > About shows 0.17.0, that the `cv-ocr` folder is in the package with its `licenses/`, that the `licenses` folder next to it has every file listed under "Licence texts in the package" in `THIRD_PARTY_NOTICES.md`, and that an update check reaches the fork's release. On macOS, follow [`macos-qa.md`](macos-qa.md), and check the signature of the app from the dmg: `codesign -d -r- "Exiled Exchange 2.app"` must print `designated => identifier "<appId>"` (today `com.electron.exiled-exchange-2`), not a `cdhash`, and `codesign --verify --deep --strict "Exiled Exchange 2.app"` must pass. Do not publish a macOS build that fails this (see "How the build publishes").
10. **Write the notes** from the template below, in place of the draft text.
11. **Publish only after the owner says so.** Leave "Set as a pre-release" off for a plain version such as v0.17.0, and tick it for `X.Y.Z-beta.N`. Publishing a plain version makes it the latest release, which installed copies of the fork look for.
12. **After publishing:** `gh release verify v0.17.0 -R foo-l/Exiled-Exchange-2` and `gh release verify-asset v0.17.0 <downloaded file> -R foo-l/Exiled-Exchange-2` must pass. Then, in one PR: remove the "No fork release has been published yet" note from `README.md`; set `released: true` in the front matter of `docs/guide/download.md` and remove the "no release yet" notes from the other `docs/` pages (`git grep -n -i "no release" docs`); add the release to `maintainers/history.md` and update `maintainers/status.md`. Pages builds only on a push to `master` that changes `docs/`, so the site says there is no release until this PR is merged. Then check the download page of the documentation site against the published files.

## Release notes template

Replace each `<...>` and drop the lines that do not apply.

```markdown
<name> is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) (upstream `dev` up to `<commit>`), itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). It is maintained separately, under the MIT licence. Report issues at https://github.com/foo-l/Exiled-Exchange-2/issues.

## What changed

<the [X.Y.Z] section of CHANGELOG.md, word for word>

Security advisories fixed: <GHSA IDs>.

## Tested

| System | Version and architecture | What was run | Result |
| --- | --- | --- | --- |
| Windows | <...> | <...> | <...> |
| macOS | <...> | <...> | <...> |
| Linux | <...> | <...> | <...> |
| GeForce NOW | - | - | not tested |

Not tested: <everything the table does not cover>.

## Before you start

- Settings: <what the import from Exiled Exchange 2 reads, from which versions; it leaves the Exiled Exchange 2 settings folder unchanged>. Back up your settings folder first.
- <How to open the app the first time on each system: the builds have no Apple Developer ID or Windows signature.> Automatic updates on macOS are experimental.
- Screen OCR is experimental and off by default.

## Verify the download

- Each `latest.yml`, `latest-mac.yml` and `latest-linux.yml` gives the base64 sha512 of its file. Compare with `openssl dgst -sha512 -binary <file> | base64`.
- With the GitHub CLI: `gh release verify vX.Y.Z -R foo-l/Exiled-Exchange-2` checks the release, and `gh release verify-asset vX.Y.Z <file> -R foo-l/Exiled-Exchange-2` checks a downloaded file.

## Licence

MIT: [LICENSE](https://github.com/foo-l/Exiled-Exchange-2/blob/vX.Y.Z/LICENSE). Third-party licences: [THIRD_PARTY_NOTICES.md](https://github.com/foo-l/Exiled-Exchange-2/blob/vX.Y.Z/THIRD_PARTY_NOTICES.md).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
```

## Not yet decided

- Developer ID signing and notarization for macOS, and signing for Windows.
