# Release procedure (draft)

How a release of the fork is made with the files as they are today. **Draft: the fork has 0 releases, so no step below has been run on the fork.** Steps marked *untested* rely on reading the workflow and electron-builder's code, or on upstream's releases. The draft becomes final after the first real release (`roadmap.md`, "The first release").

## First release

Owner decision of 2026-12-11; the owner left the timing to the maintainer.

- The first release is **v0.17.0**, published as a normal GitHub release, not marked as a pre-release. electron-updater (6.8.11) sets `allowPrerelease` only when the running version has a prerelease part, so it would never offer a plain version that is flagged as a pre-release.
- Its notes come from the `[Unreleased]` section of [`CHANGELOG.md`](../CHANGELOG.md), moved to `[0.17.0]`.
- It is published once these are merged:
  1. The rename: the fork's own app id, product name, settings folder and installer identity. Until then the fork installs over upstream's Exiled Exchange 2 and shares its settings.
  2. The GGG policy fixes: the item hotkey reads the clipboard once per press; the Heist gem hotkey works only with OCR on; the trade rate limiter honours `Retry-After` and the restriction time.
  3. The fix for the macOS "Error while checking for updates".
  4. [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), with its "Needs a decision" items settled, the fonts among them.
- Later experimental builds use a prerelease version (for example `0.18.0-beta.1`, tag `v0.18.0-beta.1`) and the GitHub pre-release flag together.

## How the build publishes

- [`.github/workflows/main.yml`](../.github/workflows/main.yml) (Build) runs on pushes to `master` and on `v*` tags. Its `package` job builds on `windows-2025`, `ubuntu-22.04` and `macos-15` and runs `npm run package -- -p onTag` with the workflow's `GITHUB_TOKEN`.
- `main/electron-builder.yml` publishes to GitHub, owner `foo-l`, repository `Exiled-Exchange-2`. The release tag is `v` plus `version` in `main/package.json`.
- With `onTag`, only a build of a `v*` tag publishes. It uploads to the draft release of that tag, or creates a draft when there is none. A `master` build or a manual run builds the packages and the `latest*.yml` files but uploads nothing, so it cannot replace the files of a draft. *(From electron-builder 26.18.1 `PublishManager.js` and `gitHubPublisher.js`; untested on the fork.)*
- The `macos-15` job can wait for a runner. It found none on the merges of #86, #89, #90 and #91; the Build on `616724b8` built all three packages again. A missing runner leaves the draft without the macOS files.
- macOS packages are signed ad hoc (`identity: "-"`), with no Apple Developer ID and no notarization. The `afterSign` hook `main/build/mac-requirement.mjs` re-signs the app with the designated requirement `identifier "<appId>"`. An installed copy accepts an update only if the update meets that requirement, and the macOS updater installs only from the zip.
- A macOS release without that requirement installs as an update once (seen in a local test). The installed copy then has the default ad-hoc requirement, which pins the exact build; in another local test, that requirement rejected the next update. electron-builder only logs a warning when it skips `afterSign`, so step 9 checks the requirement. The requirement names the app id: a change of app id after a release would stop macOS updates of installed copies *(inferred, untested)*.

## Steps

1. **Check the release is ready.** Every item of "First release" is merged, the required checks pass on `master`, and the owner agrees to start.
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
5. **Create the draft release**, so that the three package jobs upload into one release *(untested)*:

   ```sh
   gh release create v0.17.0 --repo foo-l/Exiled-Exchange-2 --draft --title v0.17.0 --target <merge commit> --notes "Draft"
   ```

   Without this, each package job that finds no release creates one; jobs that run at the same time could create two drafts.
6. **Tag the merge commit and push the tag:**

   ```sh
   git tag v0.17.0 <merge commit>
   git push origin v0.17.0
   ```

7. **Wait for the Build of the tag.** All four jobs (`renderer` and three `package` jobs) must pass. A `package (macos-15)` job that waits for a runner holds up the release.
8. **Check the draft's files.** Expected, from the names of upstream's v0.16.3 release and, for the macOS zip, a local build *(untested on the fork)*:

   | System | Files |
   | --- | --- |
   | Windows | `Exiled-Exchange-2-Setup-0.17.0.exe` and its `.blockmap` (installer), `Exiled-Exchange-2-0.17.0.exe` (portable), `latest.yml` |
   | macOS | `Exiled-Exchange-2-0.17.0-universal.dmg` and its `.blockmap`, `Exiled-Exchange-2-0.17.0-universal-mac.zip` and its `.blockmap`, `latest-mac.yml` |
   | Linux | `Exiled-Exchange-2-0.17.0.AppImage`, `latest-linux.yml` |

   The names follow `productName`, so they change with the rename; update this table then. Each `latest*.yml` must give version 0.17.0 and the size and `sha512` of the file uploaded next to it. `latest-mac.yml` must list the zip: the macOS updater installs only from it.
9. **Validate the packages** on each system (`roadmap.md`, "The first release"): install or start the package, check that Settings > About shows 0.17.0, that the `cv-ocr` folder is in the package with its `licenses/`, that the `licenses` folder next to it has the six files named in `THIRD_PARTY_NOTICES.md`, and that an update check reaches the fork's release. On macOS, follow [`macos-qa.md`](macos-qa.md), and check the signature of the app from the dmg: `codesign -d -r- "Exiled Exchange 2.app"` must print `designated => identifier "<appId>"` (today `com.electron.exiled-exchange-2`), not a `cdhash`, and `codesign --verify --deep --strict "Exiled Exchange 2.app"` must pass. Do not publish a macOS build that fails this (see "How the build publishes").
10. **Write the notes.** Replace the draft text with the `[0.17.0]` section of `CHANGELOG.md`. Add what is untested on each system, how to open the app the first time on macOS (it is signed ad hoc, not with an Apple Developer ID), that macOS automatic updates are experimental, a link to `THIRD_PARTY_NOTICES.md`, and the line "This product isn't affiliated with or endorsed by Grinding Gear Games in any way."
11. **Publish only after the owner says so.** Leave "Set as a pre-release" off for v0.17.0 (see "First release"). Publishing makes the tag's release the latest one, which installed copies of the fork look for.
12. **After publishing:** remove the "No fork release has been published yet" note from `README.md`, check the download page of the documentation site against the published files, add the release to `maintainers/history.md` and update `maintainers/status.md`.

## Not yet decided

- A version policy beyond the first release (which changes raise the minor or patch number).
- Developer ID signing and notarization for macOS, and signing for Windows.
