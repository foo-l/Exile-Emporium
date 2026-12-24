# Release policy and procedure

The rules below apply to every release of the fork. Its first release, the pre-release v0.17.0-beta.1, was published on 2026-12-11 and deleted the same day (see "First release"). The first release under the name Exile Emporium is v0.17.0-beta.2 (see "Result of v0.17.0-beta.2"). The dry run of the same day ran steps 5 to 9 on a test version; its result, and that of a second dry run under the new name, are under "Dry run".

## Rules

- **Versions** follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). The version is `version` in `main/package.json`; the tag is `v` plus that version.
- **Below 1.0.0**, a release with any new feature, or with any change that breaks or removes part of the public surface, raises the minor number (0.17.0 to 0.18.0). A release with fixes only raises the patch number (0.17.0 to 0.17.1).
- **The public surface** is: the settings folder and the saved config format (a config saved by an earlier release still loads), the hotkeys and what each one does, the command-line flags `--listen`, `--no-overlay` and `--no-updates`, and the update feed (the GitHub repository and the `latest*.yml` files). The local HTTP and WebSocket endpoints are internal and not part of it.
- **A removal** is listed under "Deprecated" in `CHANGELOG.md` one release before it happens.
- **A published release never changes.** A fix ships as a new release. A release that must be pulled is not deleted; its `CHANGELOG.md` heading gets `[YANKED]`. One exception: v0.17.0-beta.1 was deleted on 2026-12-11, by the owner's decision, because it carried another project's name and app id. Its tag is kept and its notes are in [`archive/release-notes-v0.17.0-beta.1.md`](archive/release-notes-v0.17.0-beta.1.md) (see "First release").
- **Tags are annotated**, on the `master` merge commit whose checks passed: `git tag -a vX.Y.Z -m "Exile Emporium X.Y.Z" <commit>`. No lightweight tags.
- **Pre-releases** use the version `X.Y.Z-beta.N` and the tag `vX.Y.Z-beta.N`, and are published with "Set as a pre-release" ticked. Installed copies of a plain version read only the latest release, which is never a pre-release; copies of a beta version are also offered pre-releases (electron-updater 6.8.11 sets `allowPrerelease` only when the running version has a pre-release part). electron-builder writes the same `latest*.yml` files for both, so no update channel is set. Never mark a plain `X.Y.Z` as a pre-release: no installed copy of a plain version would be offered it.
- **A pre-release carries the three `latest*.yml` files**, like every release. A copy of a beta version asks for `beta.yml`, `beta-mac.yml` or `beta-linux.yml` first, gets 404, and falls back to `latest.yml`, `latest-mac.yml` or `latest-linux.yml`. Without them its update check fails. *(Read from electron-updater 6.8.11 `GitHubProvider.js`, not run.)*
- **Never push a `v*` tag that does not get a published release.** A copy of a beta version does not ask for the latest release: it reads the repository's `releases.atom` feed, which also lists tags, and takes the newest tag that is a plain or a beta version *(same source, not run)*. When that tag has no published release, the request for its `latest*.yml` answers 404 and the update check of every beta copy fails; the dry run showed this with a copy of its test version, which found its own tag while the release was a draft. So the time between step 6 and step 11 is kept short, and an abandoned draft is deleted together with its tag, with `gh release delete --cleanup-tag` as in step 6 of the dry run. Since 2026-12-11 the tag `v0.17.0-beta.1` has no release (see "First release"); the newest tag, `v0.17.0-beta.2`, has one, so beta copies are expected to take that one *(inferred from the same source, not run)*.
- **Every release is a draft first.** The Build of the tag uploads the files into it, the maintainer checks them, and the owner publishes it. The title is `Exile Emporium vX.Y.Z`.
- **The notes** follow the template at the end of this file, never a list of commits.
- **A release that fixes a vulnerability** has a GitHub security advisory, and its ID is in the notes. Only the newest release gets fixes ([`.github/SECURITY.md`](../.github/SECURITY.md)).
- **Never create a repository named `Exiled-Exchange-2` under this account.** The repository was renamed to `foo-l/Exile-Emporium` on 2026-12-11. Old links to `foo-l/Exiled-Exchange-2` and the update feed of installed v0.17.0-beta.1 copies work only through GitHub's redirect from the old repository name, and a new repository with the old name ends that redirect. The old documentation address, `foo-l.github.io/Exiled-Exchange-2/`, is not redirected. Checked on 2026-12-11, after the rename and before v0.17.0-beta.1 was deleted: the release page, the feed (`releases.atom`) and a release file under the old name answered 301 to the new one; `gh release verify v0.17.0-beta.1` passed under both names; the packaged v0.17.0-beta.1 macOS app, started from the published zip, logged "Update for version 0.17.0-beta.1 is not available (latest version: 0.17.0-beta.1, downgrade is disallowed)". The update check on Windows and Linux was not run.

## First release

- The first release was the pre-release **v0.17.0-beta.1**, published on 2026-12-11, the day the game launched. The owner set that date. No name of the fork's own had been picked by then, so it was published under the old name: product name "Exiled Exchange 2", app id `com.electron.exiled-exchange-2`, settings folder `exiled-exchange-2`. With that identity a copy installs over upstream's Exiled Exchange 2 and shares its settings *(not tried)*.
- Its title was "Exiled Exchange 2 (fork) v0.17.0-beta.1" and it had the 11 files of step 8, under the old name (`Exiled-Exchange-2-...`) and with `0.17.0-beta.1`. A pre-release is never the latest release: until a plain version is published, the API's `releases/latest` answers 404 and the web address `/releases/latest` redirects to the list of releases, so links name the tag.
- Not tested before it was published: the app against the game, a start of the Windows and Linux packages, an update from a published release, GeForce NOW. What was checked is under "Result of the first release".
- **It was deleted on 2026-12-11** at about 18:18 UTC, a minute after v0.17.0-beta.2 was published, with `gh release delete v0.17.0-beta.1 --repo foo-l/Exile-Emporium --yes` (no `--cleanup-tag`). The owner decided so because it carried another project's name and app id; this is the one exception to the rule on pulled releases (see "Rules"). The release and its 11 files are gone. The tag `v0.17.0-beta.1` (tag object `95dbbce1`, commit `37b03e77`) is kept; deleting it would be a separate decision of the owner. With immutable releases, the tag name can never be used for a release again. Before the deletion its notes, its file list and the download counts were saved: [`archive/release-notes-v0.17.0-beta.1.md`](archive/release-notes-v0.17.0-beta.1.md). The notes of v0.17.0-beta.2 say what a copy of 0.17.0-beta.1 does and how to move to Exile Emporium.
- **Seen after the deletion:** `gh release list` shows only v0.17.0-beta.2; the 11 download addresses of v0.17.0-beta.1 answer 404; `https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.1` answers 200 and shows the tag; `gh release verify v0.17.0-beta.1` prints "no attestations for tag v0.17.0-beta.1". `releases.atom`, read seconds after the deletion, still listed "Exiled Exchange 2 (fork) v0.17.0-beta.1" second, as the feed lists tags; it was not read again later.
- **v0.17.0** is the first normal release. It follows the rename to Exile Emporium, done on 2026-12-11, and v0.17.0-beta.2, the first release under the new name. The numbers continue from upstream's 0.16.3, as renamed forks such as Valkey and OpenTofu kept their upstream's numbers; the repository already holds upstream's tags up to `v0.16.3`, `v0.1.0` among them.
- The notes of v0.17.0 come from the `[Unreleased]` section of [`CHANGELOG.md`](../CHANGELOG.md), moved to `[0.17.0]`.
- v0.17.0 is published once these are merged:
  1. The rename (done): app id `io.github.foo-l.exile-emporium`, product name "Exile Emporium", settings folder `exile-emporium` and an installer identity of its own ([`name-proposal.md`](name-proposal.md)). The app copies the Exiled Exchange 2 settings into the new settings folder once (#179). Copies of v0.17.0-beta.1 are expected not to update in place across the change of app id on macOS and Windows *(inferred, not tested)*; they then need a new install.
  2. [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), with its "Needs a decision" items settled, the fonts among them. The licence texts ship with every package since #145, Friz Quadrata is removed (#185) and the notices of the OCR runtime ship since #186; the open items are listed in that file.
- Merged before the beta and part of it: the GGG policy fixes (the item hotkey reads the clipboard once per press; the Heist gem hotkey works only with OCR on; the trade rate limiter honours `Retry-After` and the restriction time; #115, #123, #116 to #118), and the fix for the macOS "Error while checking for updates" (#126), then experimental automatic updates (#127).
- The one-time fork settings and the dry run were done before it (both on 2026-12-11).

## One-time fork settings

Run once by the owner, or by the maintainer with the owner's agreement, before the first release. Immutability applies only to releases published after it is turned on.

- [x] **Immutable releases** (turned on 2026-12-11; the check printed `"enabled":true`): Settings > General > Releases, "Enable release immutability", or `gh api -X PUT repos/foo-l/Exile-Emporium/immutable-releases`. A published release's files and tag can then no longer change. Check: `gh api repos/foo-l/Exile-Emporium/immutable-releases` prints `"enabled":true`.
- [x] **Tag ruleset** (created 2026-12-11 as "Release tags", id 29265735, bypass for the Repository admin role): Settings > Rules > Rulesets > New tag ruleset, enforcement Active, target `refs/tags/v*`, rules "Restrict creations", "Restrict updates" and "Restrict deletions", with the owner (Repository admin) on the bypass list. Check: `gh api repos/foo-l/Exile-Emporium/rulesets` lists it.

## How the build publishes

- [`.github/workflows/main.yml`](../.github/workflows/main.yml) (Build) runs on pushes to `master` and on `v*` tags. Its `package` job builds on `windows-2025`, `ubuntu-22.04` and `macos-15` and runs `npm run package -- -p onTag` with the workflow's `GITHUB_TOKEN`.
- `main/electron-builder.yml` publishes to GitHub, owner `foo-l`, repository `Exile-Emporium`. The release tag is `v` plus `version` in `main/package.json`.
- With `onTag`, only a build of a `v*` tag publishes. It uploads to the draft release of that tag, or creates a draft when there is none. A `master` build or a manual run builds the packages and the `latest*.yml` files but uploads nothing, so it cannot replace the files of a draft. *(From electron-builder 26.18.1 `PublishManager.js` and `gitHubPublisher.js`; seen in the dry run.)*
- The `macos-15` job can wait for a runner. It found none on the merges of #86, #89, #90 and #91; the Build on `616724b8` built all three packages again. A missing runner leaves the draft without the macOS files. On 2026-12-11, from about 13:00 UTC, GitHub ended the jobs that no runner took 15 to 20 minutes after their creation ("The job was not acquired by Runner of type hosted even after multiple attempts"); it documents no such time, and that morning jobs waited longer. The `timeout-minutes: 20` of the `package` job does not shorten that wait, it limits only a job that runs *(seen on 2026-12-11: `macos-15` jobs with a limit of one minute waited 11 to 19 minutes, run 48851058671)*.
- macOS packages are signed ad hoc (`identity: "-"`), with no Apple Developer ID and no notarization. The `afterSign` hook `main/build/mac-requirement.mjs` re-signs the app with the designated requirement `identifier "<appId>"`. An installed copy accepts an update only if the update meets that requirement, and the macOS updater installs only from the zip.
- A macOS release without that requirement installs as an update once (seen in a local test). The installed copy then has the default ad-hoc requirement, which pins the exact build; in another local test, that requirement rejected the next update. electron-builder only logs a warning when it skips `afterSign`, so step 9 checks the requirement. The requirement names the app id: a change of app id after a release would stop macOS updates of installed copies *(inferred, untested)*. The rename changed the app id from `com.electron.exiled-exchange-2` to `io.github.foo-l.exile-emporium` after v0.17.0-beta.1, so this applies to copies of that release.

## Result of the first release

The release was deleted on 2026-12-11; what follows is the record of that day.

v0.17.0-beta.1, 2026-12-11: tag on `37b03e77` (merge of #186), Build run 48790915056, all four jobs passed. A first draft and tag on `77592daf` were deleted unpublished the same day, to take in #183 to #186. The owner's instruction of that day, that the app be released on the launch day, was taken as the go-ahead of step 11.

- **Step 8:** one draft with 11 files. Each `latest*.yml` gives version 0.17.0-beta.1 and the `sha512` and size of its files: the installer, the AppImage, and the zip and the dmg.
- **Step 9, read on a Mac** from the unpacked installer, portable `.exe` and AppImage, and from the app of the zip and of the dmg: version 0.17.0-beta.1; the `licenses` folder with its seven files, `OCR-RUNTIME-NOTICES.txt` equal to the repository file; `cv-ocr` with ten models and `cv-ocr/licenses` with two files; `app-update.yml` with `owner: foo-l`, `repo: Exiled-Exchange-2`; four Fontin files and no Friz Quadrata file. The installer's version data names "Exiled Exchange 2 fork contributors" as company. macOS signature of both apps: `designated => identifier "com.electron.exiled-exchange-2"`, `codesign --verify --deep --strict` exits 0, ad hoc, `x86_64` and `arm64`.
- **Started** from the zip on an Apple silicon Mac (macOS 27.2.1), with a data folder of its own and no game running: the log shows `v0.17.0-beta.1` and the overlay page loads. Before publishing, the update check failed with 404 on `latest-mac.yml`, as in the dry run. After publishing it answered "Update for version 0.17.0-beta.1 is not available (latest version: 0.17.0-beta.1, downgrade is disallowed)": a beta copy finds the published pre-release. No update was downloaded or installed.
- **Step 12:** `gh release verify` passed, and `gh release verify-asset` passed for each of the 11 files. The release is immutable and a pre-release. The seven files a user downloads or the updater reads answer without a sign-in.
- **Checks on the tagged commit:** `Lint & Format`, `Tests` and `Data parser tests` passed; the main unit tests passed on Ubuntu and Windows, and their macOS job found no runner.
- **Not run:** the Windows and Linux packages (no such machine at hand), the app against the game, an update from one release to the next, GeForce NOW. No price check ran against the trade site: from 14:33 CET it returned an empty league list for Path of Exile 1 and 2, in a web browser too, and a search in a named league returned no results; the app showed "Failed to load leagues". The price service had no file for the new league "Conquerors of Wraeclast".

## Result of v0.17.0-beta.2

v0.17.0-beta.2, the first release under the name Exile Emporium, 2026-12-11 (times UTC): annotated tag (tag object `89ace8f5`) on `39e22853` (merge of #200), pushed at 18:08; Build run 48843945700; published at 18:17:29 as an immutable pre-release with 11 files, 9 minutes 22 seconds after the tag was pushed. The draft was created before the tag (step 5). The owner's go-ahead of that day ("Build macOS here, publish today") covered the macOS exception below and the deletion of v0.17.0-beta.1 after publishing.

- **Step 7, not met for macOS.** `renderer` and `package (ubuntu-22.04)` and `package (windows-2025)` passed, each with its step "Start the unpacked app" (the Windows log: `Windows_NT 10.0.26100 / v0.17.0-beta.2`, the overlay page loaded with the title "Exile Emporium", `/config` answered with version 0.17.0-beta.2). `package (macos-15)` stayed queued without a runner: every macOS job of this repository since about 15:45 that day was cancelled after 15 minutes without a runner or stayed queued, `Main unit tests (macos-15)` on pull requests too. The run was cancelled at about 18:15, after the other three jobs had finished, so that the macOS job could not later upload over the checked macOS files; GitHub shows run 48843945700 as "cancelled". The 6 Windows and Linux files came from this run.
- **The 5 macOS files, built on a maintainer's Mac** by the owner's decision: an Apple silicon Mac with macOS 27.2.1, Node 24.24.0 and npm 11.21.3, no code-signing identity in its keychain and `CSC_KEYCHAIN` set to a missing path (`main/AGENTS.md`). From a checkout of the tag inside the repository folder, in `main/`: `npm ci`; the artifact `renderer-dist` of run 48843945700 downloaded into `renderer/dist` (168 files), so that all packages hold the same renderer build; `npm run build`; `npm run package -- -p never`. Exit 0; the `afterSign` check of #199 passed. Uploaded to the draft with `gh release upload` at about 18:16; each file downloaded from the draft was byte-identical to the built one. The notes of the release say where the macOS files were built.
- **Step 8:** one draft with 11 files, under the new names (`Exile-Emporium-...`, table of step 8). Each `latest*.yml` gives version 0.17.0-beta.2 and the `sha512` and size of its files: the installer, the AppImage, and the zip and the dmg; `latest-mac.yml` lists the zip as `path`.
- **Step 9, read on a Mac** from the unpacked installer, portable `.exe` and AppImage, and from the app of the zip and of the dmg: version 0.17.0-beta.2; the `licenses` folder with its seven files, `OCR-RUNTIME-NOTICES.txt` equal to the repository file; `cv-ocr` with ten models and `cv-ocr/licenses` with two files; `app-update.yml` with `owner: foo-l`, `repo: Exile-Emporium`, `updaterCacheDirName: exile-emporium-updater`; `package.json` with the name `exile-emporium` and the author "Exile Emporium contributors"; four Fontin files and no Friz Quadrata file. The installer's version data names "Exile Emporium contributors" as company and "Exile Emporium" as product. macOS signature of both apps: id `io.github.foo-l.exile-emporium`, `designated => identifier "io.github.foo-l.exile-emporium"`, `codesign --verify --deep --strict` exits 0, ad hoc, no team, `x86_64` and `arm64`; the 18 nested Mach-O items are signed ad hoc. The two apps hold the same 351 files with equal sha256.
- **New observation:** the 5 prebuilt `.node` files for Linux and Windows inside the app (of `uiohook-napi` and `electron-overlay-window`) are not Mach-O. codesign keeps their signature in extended attributes, which the zip does not keep, so in the app from the zip they have no signature of their own; in the app from the dmg they have. The bundle seals them as resources, and `codesign --verify --deep --strict` passes for both apps. They are not loaded on macOS.
- **Step 12:** `gh release verify` succeeded, and `gh release verify-asset` printed "Verification succeeded" for each of the 11 files. The release is immutable and a pre-release. The download addresses of the installer, the portable `.exe`, the AppImage, the dmg, the zip and the three `latest*.yml` answered 200; `releases.atom` lists "Exile Emporium v0.17.0-beta.2" first; the download page of the documentation site links the four `v0.17.0-beta.2` files.
- **Checks on the tagged commit:** `Lint & Format`, `Tests` and `Data parser tests` passed; the main unit tests passed on Ubuntu and Windows, and their macOS job found no runner. CodeQL, zizmor, Scorecard and the Pages deploy passed.
- **v0.17.0-beta.1 was deleted** right after publishing (see "First release").
- **Not run:** the packaged macOS app (it waits in the Accessibility dialog), the Accessibility permission turned on for a packaged build, the installer, the portable `.exe` and the AppImage, an update from one published release to the next, the app against the game, GeForce NOW. Between the push of the tag and the publishing, the update check of a 0.17.0-beta.1 copy was expected to fail with 404 (read from the updater's code, not seen).

## Result of v0.17.0-beta.3

v0.17.0-beta.3, 2026-12-11 (times UTC): v0.17.0-beta.2 plus the game's item and stat data for version 1.0 (#209) and the first interface steps (#201, #203 to #206). Version in #211, merged at 19:32 as `77917ee7`; annotated tag (tag object `be76210c`) on that commit, pushed at 19:38:57; Build run 48860429306; published at 19:51:32 as an immutable pre-release with 11 files, 12 minutes 35 seconds after the tag was pushed. The draft was created before the tag (step 5). The owner's go-ahead of that day covered publishing from that day's `master` and, if GitHub again had no macOS runner, macOS files built on a maintainer's Mac as for v0.17.0-beta.2.

- **Step 4:** the Build of `master` at `77917ee7` (run 48859270008) passed `renderer`, `package (ubuntu-22.04)` and `package (windows-2025)`; its `macos-15` job was queued without a runner when the tag was pushed, and the run was cancelled then.
- **Step 7, not met for macOS.** `renderer`, `package (ubuntu-22.04)` (done at 19:41:36) and `package (windows-2025)` (done at 19:44:32) passed, each with its step "Start the unpacked app": the logs show `Windows_NT 10.0.26100 / v0.17.0-beta.3` and `Linux 6.8.0-1073-azure / v0.17.0-beta.3`, the overlay page loaded with the title "Exile Emporium", and `/config` answered with version 0.17.0-beta.3. `package (macos-15)` was queued from 19:40:01 without a runner. The run was cancelled at 19:47:00, after the other three jobs had finished and the macOS files built on the Mac had been uploaded, so that the job could not later upload over them; GitHub shows run 48860429306 as "cancelled". The 6 Windows and Linux files came from this run.
- **The 5 macOS files, built on a maintainer's Mac** as for v0.17.0-beta.2: an Apple silicon Mac with macOS 27.2.1 and npm 11.21.3, no code-signing identity in its keychain, `CSC_KEYCHAIN` set to a missing path. From a checkout of the tag inside the repository folder, in `main/`: `npm ci`; the artifact `renderer-dist` of run 48860429306 downloaded into `renderer/dist` (168 files); `npm run build`; `npm run package -- -p never`, exit 0 at 19:42:29. **Node was 26.15.0**, the shell's default, where `.nvmrc` and the Build ask for 24; this was seen only after the build. What it changed was looked at in the packages: `app.asar` holds 269 files in each of the three apps; the Windows and the Linux app, both built on GitHub with Node 24, have the same 269 files byte for byte, and the macOS app has 265 of them byte for byte. The 4 that differ are the macOS native modules of `electron-overlay-window` and `uiohook-napi` (arm64 and x64), which the macOS build signs. Uploaded to the draft with `gh release upload`; the zip and the dmg downloaded from the draft match the sha512 and size in `latest-mac.yml`. The notes of the release say where the macOS files were built and with which Node. For the next local build: start it with Node 24 (`node --version` before `npm ci`).
- **Step 8:** one draft with 11 files. Each `latest*.yml` gives version 0.17.0-beta.3 and the `sha512` and size of its files: the installer, the AppImage, and the zip and the dmg; `latest-mac.yml` lists the zip as `path`.
- **Step 9, read on a Mac** from the unpacked installer, portable `.exe` and AppImage, and from the app of the zip and of the dmg, with the same result as for v0.17.0-beta.2: version 0.17.0-beta.3; the `licenses` folder with its seven files, `OCR-RUNTIME-NOTICES.txt` equal to the repository file; `cv-ocr` with ten models and `cv-ocr/licenses` with two files; `app-update.yml` with `owner: foo-l`, `repo: Exile-Emporium`, `updaterCacheDirName: exile-emporium-updater`; `package.json` with the name `exile-emporium`; four Fontin files and no Friz Quadrata file. The installer's version data names "Exile Emporium contributors" as company and "Exile Emporium" as product. macOS signature of both apps: id `io.github.foo-l.exile-emporium`, `designated => identifier "io.github.foo-l.exile-emporium"`, `codesign --verify --deep --strict` exits 0, ad hoc, no team, `x86_64` and `arm64`; the 18 nested Mach-O items are signed ad hoc. The two apps hold the same 351 files with equal sha256.
- **Step 12:** `gh release verify` succeeded, and `gh release verify-asset` printed "Verification succeeded" for each of the 11 files. The release is immutable and a pre-release. The download addresses of the installer, the portable `.exe`, the AppImage, the dmg, the zip and the three `latest*.yml` answered a one-byte range request with 206; `gh release list` shows v0.17.0-beta.3 first; the download page of the documentation site links the four `v0.17.0-beta.3` files.
- **Checks on the tagged commit** (Test run 48859270039): `Lint & Format`, `Tests` (`main` 22 files and 216 tests, `renderer` 57 files with 1099 passed and 2 skipped, 47 e2e tests) and `Data parser tests` passed; the main unit tests passed on Ubuntu and Windows; their macOS job got no runner and the watchdog of #208 cancelled the run. CodeQL, zizmor, Scorecard and the Pages deploy passed.
- **The download page was ahead of the release for 19 minutes.** The merge of #211 deployed the documentation site at 19:32 with links to the 0.17.0-beta.3 files, which were published at 19:51. The links were not tried in that window; before publishing they point to files that do not exist (step 4).
- **Not run:** the packaged macOS app (it waits in the Accessibility dialog), the Accessibility permission turned on for a packaged build, the installer, the portable `.exe` and the AppImage, the update from v0.17.0-beta.2 to v0.17.0-beta.3, the app against the game, the new item data against the game or the trade site, GeForce NOW.

## Result of v0.17.0-beta.4

v0.17.0-beta.4, 2026-12-12 (times UTC): everything merged after v0.17.0-beta.3 up to #255. Version in #256, merged at 10:33:49 as `b75a6b70`; draft created, then the annotated tag pushed at 10:34:05; Build run 48963840066 passed all four jobs (`renderer` and the packages for Ubuntu, Windows and macOS: this time GitHub gave a macOS runner, so all 11 files come from the Build); published at 10:41:36 as an immutable pre-release, 7 minutes 31 seconds after the tag.

- Checked before publishing: the 11 file names; `latest.yml`, `latest-mac.yml` and `latest-linux.yml` give version 0.17.0-beta.4; the macOS zip has the sha512 of `latest-mac.yml`; the app of the zip has version 0.17.0-beta.4, `designated => identifier "io.github.foo-l.exile-emporium"`, passes `codesign --verify --deep --strict`, is `x86_64` and `arm64`, has 7 files in `licenses` and an `app-update.yml` with `owner: foo-l` and `repo: Exile-Emporium`. After publishing: `gh release verify` succeeded, `gh release verify-asset` succeeded for the macOS zip, and the dmg's download address answered a one-byte range request with 206.
- Not done, to save the owner's usage limit: the dmg, the installer, the portable `.exe` and the AppImage were not downloaded and unpacked (step 9), `verify-asset` ran for one file of 11, and the wait for the Build of `master` (step 4) was skipped. Not run: the app of the release's own files, the installer, the portable `.exe`, the AppImage, an update from v0.17.0-beta.3, the app against the game, GeForce NOW.
- On the owner's request ("i want the build locally first") an app built on the owner's Mac from `b75a6b70` with Node 26.15.0 was put into `/Applications` at 10:38 UTC and started at 10:40, before the release was published, in place of a test build of the code of #255 installed earlier that morning; the process ran, and what it showed on screen was not seen by the lead.

## Result of v0.17.0-beta.5

v0.17.0-beta.5, 2026-12-12 (times UTC): v0.17.0-beta.4 plus #258. Version in #259, merged at 13:27:32 as `ff4eef52`; the Build of `master` (run 48979776190) passed all four jobs; draft created, then the annotated tag pushed at 13:33:59; Build run 48980396288 passed all four jobs (`renderer` and the packages for Ubuntu, Windows and macOS), so all 11 files come from the Build; published at 13:41:46 as an immutable pre-release, 7 minutes 47 seconds after the tag.

- Checked before publishing: the 11 file names; `latest.yml`, `latest-mac.yml` and `latest-linux.yml` give version 0.17.0-beta.5; the macOS zip has the sha512 of `latest-mac.yml`; the app of the zip has version 0.17.0-beta.5, `designated => identifier "io.github.foo-l.exile-emporium"`, passes `codesign --verify --deep --strict`, is `x86_64` and `arm64`, has 7 files in `licenses` and an `app-update.yml` with `owner: foo-l` and `repo: Exile-Emporium`. After publishing: `gh release verify` succeeded, `gh release verify-asset` succeeded for the macOS zip, and the dmg's download address answered a one-byte range request with 206.
- Not done, to save the owner's usage limit: the dmg, the installer, the portable `.exe` and the AppImage were not downloaded and unpacked (step 9), and `verify-asset` ran for one file of 11. Not run: the app of the release's own files, the installer, the portable `.exe`, the AppImage, an update from v0.17.0-beta.4, the files of the release against the game.
- The code of the release ran on the owner's Mac before it: local builds of the three commits of #258 were put into `/Applications` on 2026-12-12 while the owner played through GeForce NOW. With the build of `fe0bed24` the overlay window measured 0, 0, 1920×1080, the bounds of the stream; a screenshot of the build of the first commit showed a read rare item searched without a click. The owner has not yet reported on the last build, and the app of the release itself is not installed there.

## Result of v0.17.0-beta.6

v0.17.0-beta.6, 2026-12-24 (times UTC): everything merged after v0.17.0-beta.5 up to #303. The owner wrote "publish beta.6" that day. Version in #283, merged at 13:20:13 as `9c4fb138`; draft created, then the annotated tag pushed at 13:20:27; Build run 51593512308 passed all four jobs (`renderer` and the packages for Ubuntu, Windows and macOS), so all 11 files come from the Build; published at 13:29:41 as an immutable pre-release, 9 minutes 14 seconds after the tag.

- **macOS runner.** The four Builds of `master` earlier that day got no macOS runner, so the owner was asked before the merge and agreed to macOS files built on this Mac if the tag's job did not start. It started, and the local build was not needed. The job's log shows the overlay library compiled from the patch for arm64 and x64 (#294, #300).
- **Step 4, not waited for:** the Build of `master` at `9c4fb138` was still queued when the tag was pushed; the Build of `master` before the version change (`26216b07`) had passed `renderer` and the Windows and Linux packages.
- **Checked before publishing:** the 11 file names; `latest.yml`, `latest-mac.yml` and `latest-linux.yml` give version 0.17.0-beta.6 and name their files; the macOS zip has the sha512 of `latest-mac.yml`; the app of the zip has version 0.17.0-beta.6, `designated => identifier "io.github.foo-l.exile-emporium"`, passes `codesign --verify --deep --strict`, is `x86_64` and `arm64`, has 7 files in `licenses`, 18 entries in `cv-ocr` with 2 files in `cv-ocr/licenses`, and an `app-update.yml` with `owner: foo-l` and `repo: Exile-Emporium`. The Build's start test passed on Linux (`Linux 6.8.0-1077-azure / v0.17.0-beta.6`, the overlay page loaded with the title "Exile Emporium") and on Windows.
- **After publishing:** `gh release verify` succeeded, `gh release verify-asset` succeeded for the macOS zip; the download addresses of the dmg, the installer, the portable `.exe`, the AppImage and the three `latest*.yml` answered a one-byte range request with 206; the download page of the documentation site links the four `v0.17.0-beta.6` files. The app of the release's zip was put into `/Applications` on the owner's Mac in place of a local build of the same code and started: the process ran, the signature check passed, no crash report was written on the quit before it.
- **Checks on the tagged commit** (Test run 51593474659): `Lint & Format`, `Tests` (`main` 30 files, `renderer` 93 files, 259 e2e tests) and `Data parser tests` passed; the main unit tests passed on Ubuntu and Windows; their macOS job got no runner and the watchdog cancelled the run.
- **Not done:** the dmg, the installer, the portable `.exe` and the AppImage were not downloaded and unpacked (step 9), and `verify-asset` ran for one file of 11. Not run: the installer, the portable `.exe`, the AppImage, an update from v0.17.0-beta.5, the files of the release against the game, a real GeForce NOW session with the fix of #294.

## Dry run

First run before the first release, on the fork only. It runs steps 5 to 9 on a test version and is never published. A later dry run keeps a `-dryrun.N` version: copies of a beta version skip tags of another pre-release kind *(same source as the rule on tags, not run)*, and its step 6 deletes the tag with the draft.

1. On a branch `release/dry-run-1` from `master`, set the version `0.17.0-dryrun.1` in the places of step 2, commit, and push the branch to `origin`.
2. Create the draft: `gh release create v0.17.0-dryrun.1 --repo foo-l/Exile-Emporium --draft --prerelease --title "dry run" --target <commit> --notes "Dry run, do not publish"`.
3. Tag and push: `git tag -a v0.17.0-dryrun.1 -m "dry run" <commit>`, then `git push origin v0.17.0-dryrun.1`.
4. Check as in steps 7 to 9: exactly one draft, with the files of step 8 named with `0.17.0-dryrun.1`; each `latest*.yml` gives that version and the `sha512` of its file; each package starts on its system, with the `licenses` folder inside and an `app-update.yml` that names the fork's repository.
5. Check that a build that is not of a tag uploads nothing: `gh workflow run main.yml --repo foo-l/Exile-Emporium --ref release/dry-run-1`. After it ends, the file ids and `updated_at` of the draft in `gh api repos/foo-l/Exile-Emporium/releases` are unchanged.
6. Clean up: `gh release delete v0.17.0-dryrun.1 --repo foo-l/Exile-Emporium --cleanup-tag --yes` (deleting the tag needs the owner's bypass of the tag ruleset), `git tag -d v0.17.0-dryrun.1`, and `git push origin --delete release/dry-run-1`.

### Result, 2026-12-11

Run on branch `release/dry-run-1` (commit `7dcefdcb`, version `0.17.0-dryrun.1`), Build run 48747658826. All four jobs passed.

- **One draft, 11 files:** the installer and its blockmap, the portable `.exe`, the AppImage, the dmg and its blockmap, the macOS zip and its blockmap, and the three `latest*.yml`. GitHub lists the zip's blockmap as `Exiled.Exchange.2-0.17.0-dryrun.1-universal-mac.zip.blockmap`: electron-builder names it after `productName`, and GitHub turns the spaces into dots. Whether the macOS updater finds a blockmap under that name was not tested; without one electron-updater downloads the whole zip.
- **`latest*.yml`:** each gives version `0.17.0-dryrun.1`, and the `sha512` of the installer, the AppImage, the dmg and the zip equals the one computed from the downloaded file. `latest-mac.yml` lists the zip as `path`.
- **Inside the packages** (installer, portable, AppImage, and the app from the dmg and from the zip): the `licenses` folder with its six files, `cv-ocr/licenses` with two (not looked at in the portable `.exe`), and an `app-update.yml` with `owner: foo-l`, `repo: Exiled-Exchange-2`.
- **macOS signature**, for the app from the dmg and from the zip: `codesign -d -r-` prints `designated => identifier "com.electron.exiled-exchange-2"`, `codesign --verify --deep --strict` exits 0, the signature is ad hoc and the binary holds `x86_64` and `arm64`.
- **Started** on an Apple silicon Mac from the zip, with a data folder of its own: the log shows `v0.17.0-dryrun.1` and the overlay page loads. The update check reached the fork and failed with 404 on `latest-mac.yml` of `v0.17.0-dryrun.1`: a build with a pre-release version finds the tag before the draft is published. A plain version asks for the latest published release instead. The Windows and Linux packages were not started: no such machine was at hand.
- **A build that is not of a tag:** a manual Build of the same commit (run 48752014246) passed on the three systems and left the draft as it was: the same 11 file ids and `updated_at` values before and after. Its first `macos-15` job found no runner in 20 minutes ("The job was not acquired by Runner of type hosted even after multiple attempts") and passed when run again.
- **Clean-up:** the draft and its tag were deleted with `gh release delete --cleanup-tag`; the admin account's bypass of the tag ruleset applied without a further step. Then the local tag and the branch were deleted. `gh api repos/foo-l/Exiled-Exchange-2/releases` returns an empty list.

### Second dry run, 2026-12-11

Tag `v0.17.0-dryrun.2` on the branch `release/dry-run-2`, the first tag Build under the new name (run 48817190478). Windows and Linux passed with 6 files, and the macOS job found no runner in two attempts, so it did not finish. Its draft, tag and branch were deleted on 2026-12-11.

## Steps

1. **Check the release is ready.** The required checks pass on `master` and the owner agrees to start. For v0.17.0, every item that "First release" lists for it is merged.
2. **Bump the version** in one pull request. `scripts/check-versions.py` (pre-commit hook `check-version-consistency`) fails unless all of these match:
   - `version` in `main/package.json`, and `version` and `packages[""].version` in `main/package-lock.json`: `npm version 0.17.0 --no-git-tag-version` in `main/` changes all three.
   - The first entry of the Version dropdown in `.github/ISSUE_TEMPLATE/bug-report.yml`: add `0.17.0` at the top and raise that field's `default` by one, so it still selects "Change me" (`.github/AGENTS.md`).
   - `appVersion` in `docs/.vitepress/config.js`, which builds the download links.
   - The file names in `README.md`, "Install and start" (`Exile-Emporium-Setup-0.17.0.exe` and the others). `scripts/check-versions.py` reads the version from the installer's name.

   Run `python3 scripts/check-versions.py`.
3. **Move the changelog** in the same pull request. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [0.17.0] - YYYY-MM-DD`, add an empty `## [Unreleased]` above it, and at the bottom change the `[Unreleased]` link and add the link of the new version above those of earlier releases:

   ```text
   [Unreleased]: https://github.com/foo-l/Exile-Emporium/compare/v0.17.0...master
   [0.17.0]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0
   ```
4. **Merge** the pull request after the required checks pass. Wait for its Build on `master`; it publishes nothing. The merge also deploys the documentation site, whose download links name the new version from then on: until step 11 they point to files that do not exist, so do steps 5 to 11 without a pause.
5. **Create the draft release**, so that the three package jobs upload into one release *(done in the dry run)*:

   ```sh
   gh release create v0.17.0 --repo foo-l/Exile-Emporium --draft --title "Exile Emporium v0.17.0" --target <merge commit> --notes "Draft"
   ```

   Add `--prerelease` for an `X.Y.Z-beta.N` version. Without the draft, each package job that finds no release creates one; jobs that run at the same time could create two drafts.
6. **Tag the merge commit and push the tag:**

   ```sh
   git tag -a v0.17.0 -m "Exile Emporium 0.17.0" <merge commit>
   git push origin v0.17.0
   ```

   `git cat-file -t v0.17.0` must print `tag`, not `commit`.
7. **Wait for the Build of the tag.** All four jobs (`renderer` and three `package` jobs) must pass. A `package (macos-15)` job that waits for a runner holds up the release. On the afternoon of 2026-12-11 GitHub ended such jobs after 15 to 20 minutes, and their runs then showed as failed. Do not wait beyond that: run the job again once from the run's page, or ask the owner about the exception that follows. On 2026-12-11, when no macOS runner came, the 5 macOS files of v0.17.0-beta.2 were built from the tag on a maintainer's Mac with the same commands and the Build's `renderer-dist`, checked as in steps 8 and 9, uploaded to the draft, the waiting job was cancelled, and the notes said so; this is an exception that needs the owner's decision each time (see "Result of v0.17.0-beta.2").
8. **Check the draft's files.** Expected, the same 11 files as in the dry run, under the new name:

   | System | Files |
   | --- | --- |
   | Windows | `Exile-Emporium-Setup-0.17.0.exe` and its `.blockmap` (installer), `Exile-Emporium-0.17.0.exe` (portable), `latest.yml` |
   | macOS | `Exile-Emporium-0.17.0-universal.dmg` and its `.blockmap`, `Exile-Emporium-0.17.0-universal-mac.zip`, and its `.blockmap`, `latest-mac.yml` |
   | Linux | `Exile-Emporium-0.17.0.AppImage`, `latest-linux.yml` |

   Each target sets its name with `artifactName` in `main/electron-builder.yml`. The dry run and v0.17.0-beta.1 had the old names, `Exiled-Exchange-2-...`, with the blockmap of the macOS zip as `Exiled.Exchange.2-...`. Seen with version 0.17.0-beta.1 on 2026-12-11: the four macOS names on a local build, and the Windows and Linux names in a manual Build of the branch (run 48807304388), where `latest.yml` and `latest-linux.yml` list the same names. Each `latest*.yml` must give version 0.17.0 and the size and `sha512` of the file uploaded next to it. `latest-mac.yml` must list the zip: the macOS updater installs only from it.
9. **Validate the packages** on each system (`roadmap.md`, "The first release"): install or start the package, check that Settings > About shows 0.17.0, that the `cv-ocr` folder is in the package with its `licenses/`, that the `licenses` folder next to it has every file listed under "Licence texts in the package" in `THIRD_PARTY_NOTICES.md`, and that an update check reaches the fork's release. On macOS, follow [`macos-qa.md`](macos-qa.md), and check the signature of the app from the dmg: `codesign -d -r- "Exile Emporium.app"` must print `designated => identifier "<appId>"` (today `io.github.foo-l.exile-emporium`), not a `cdhash`, and `codesign --verify --deep --strict "Exile Emporium.app"` must pass. Do not publish a macOS build that fails this (see "How the build publishes").
10. **Write the notes** from the template below, in place of the draft text.
11. **Publish only after the owner says so.** Leave "Set as a pre-release" off for a plain version such as v0.17.0, and tick it for `X.Y.Z-beta.N`. Publishing a plain version makes it the latest release, which installed copies of a plain version look for. A pre-release never becomes the latest release; copies of a beta version find it through its tag (see "Rules").
12. **After publishing:** `gh release verify v0.17.0 -R foo-l/Exile-Emporium` and `gh release verify-asset v0.17.0 <downloaded file> -R foo-l/Exile-Emporium` must pass. Then, in one PR: add the release to `maintainers/history.md` and update `maintainers/status.md`; correct every sentence in `README.md`, `docs/` and `.github/` that the release made false, such as which release is the only or the newest one, whether it is a pre-release, and what has been tested (`git grep -n -i -E "pre-release|beta|only release|newest release" README.md docs .github`). The download page takes its links and its pre-release note from `appVersion` (step 2) and needs no edit. Pages builds on a push to `master` that changes `docs/`, so the site names the new version from the merge of step 4, before its files are published: keep the time between step 4 and step 11 short. Then check the download page of the documentation site against the published files.

## Release notes template

Replace each `<...>` and drop the lines that do not apply.

```markdown
Exile Emporium is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) (upstream `dev` up to `<commit>`), itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). It is maintained separately, under the MIT licence. Report issues at https://github.com/foo-l/Exile-Emporium/issues.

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
- With the GitHub CLI: `gh release verify vX.Y.Z -R foo-l/Exile-Emporium` checks the release, and `gh release verify-asset vX.Y.Z <file> -R foo-l/Exile-Emporium` checks a downloaded file.

## Licence

MIT: [LICENSE](https://github.com/foo-l/Exile-Emporium/blob/vX.Y.Z/LICENSE). Third-party licences: [THIRD_PARTY_NOTICES.md](https://github.com/foo-l/Exile-Emporium/blob/vX.Y.Z/THIRD_PARTY_NOTICES.md).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
```

## Not yet decided

- Developer ID signing and notarization for macOS, and signing for Windows.
