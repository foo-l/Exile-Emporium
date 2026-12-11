# Release notes of v0.17.0-beta.1

The notes of the deleted release v0.17.0-beta.1, published on 2026-12-11 at 13:45 UTC under the name Exiled Exchange 2 and deleted the same day. They existed only on GitHub; they are kept here word for word, below the list of its 11 files.

| File | Size in bytes | sha256 | Downloads at deletion |
| --- | ---: | --- | ---: |
| `Exiled-Exchange-2-0.17.0-beta.1-universal-mac.zip` | 244944957 | `f0adaa1bd0d9f733a9c371c39ae846d7017d0f8e2b877995251e2645f6d98945` | 3 |
| `Exiled-Exchange-2-0.17.0-beta.1-universal.dmg` | 255050550 | `5ccbaf923cbdb601f13d5d0786d5762f4d30f878d450deb402488ca8c56b5ae6` | 5 |
| `Exiled-Exchange-2-0.17.0-beta.1-universal.dmg.blockmap` | 265221 | `ce7ffa83d7811f06da0330f3779c2b0257ed8679be510ae0a2c53eceb818f84e` | 2 |
| `Exiled-Exchange-2-0.17.0-beta.1.AppImage` | 143116299 | `e6e031f90df7fd7146c20e2f286eb7556d2e8c4dbd629d596f47f1fc227f1a6c` | 6 |
| `Exiled-Exchange-2-0.17.0-beta.1.exe` | 129524097 | `50f9f7b20a0f685e831688610e8a99549efd7a29f690877a3b5772ec1e81496a` | 6 |
| `Exiled-Exchange-2-Setup-0.17.0-beta.1.exe` | 142636598 | `9b13876948aefa81ef3705da4f7c23d209b021e717d9654cb9aafd9a923d0b2b` | 7 |
| `Exiled-Exchange-2-Setup-0.17.0-beta.1.exe.blockmap` | 149805 | `8531b9acad55ab317b71d1627228178855a2a531ba212f1a62972e503f7a1edb` | 3 |
| `Exiled.Exchange.2-0.17.0-beta.1-universal-mac.zip.blockmap` | 256734 | `018fd11a19d1ac074be9b110b129d89849cb241c3cd1eaa2847cc31432e86e86` | 2 |
| `latest-linux.yml` | 410 | `8ef4bb0a0f07b67f6991a117f43f8b93b82f2636f02630d5eb28fa240bbfcc46` | 5 |
| `latest-mac.yml` | 579 | `ca37d839c69cb0d0eb98c99bd20fe31bc0a0e8b19c231b19348537c97ce01bd6` | 7 |
| `latest.yml` | 387 | `8448eef55dd092a06c74d5901f7d8b648b8273e6a76cec56a6bdaa2b1723002c` | 16 |

## Notes

Exiled Exchange 2 (fork) is a fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) (its release 0.16.3 and its unreleased `dev` branch up to `42a2b79f`), itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). It is maintained separately, under the MIT licence. Report issues at https://github.com/foo-l/Exiled-Exchange-2/issues.

This is a pre-release (beta) and the first release of this fork. It still has the name, the app id and the settings folder of Exiled Exchange 2. The fork gets its own name and app id in a later release.

## What changed

Changes on top of Exiled Exchange 2 0.16.3, and upstream's unreleased `dev` branch up to `42a2b79f` (numbered 0.16.4 there).

### Added

- Experimental automatic updates on macOS. The app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip of each release. Tried once, with a test build on an Apple silicon Mac; not yet with a GitHub release (#127).
- Experimental screen OCR, off by default: when copying the item text fails and OCR is on, the next press of the item hotkey reads the screen, and the result is shown for review (#7, #93).
- A bundled OCR model for every app language, Thai included; only the chosen language plus English is loaded (#8, #11, #65).
- OCR text is split into sections and parsed with its modifiers (#54).
- Manual entry of item text, and a choice of item copy modes with diagnostics (#1, #5).
- Automatic targeting of Path of Exile 1, Path of Exile 2 and GeForce NOW windows; not yet tried in a live GeForce NOW session (#10).
- When no game window is open at start-up, the app looks again every five seconds and attaches when one opens; not on Linux Wayland (#61).
- A hint when the clipboard path fails that experimental OCR is available, with guidance for the detected system and GeForce NOW; the GeForce NOW guidance is not yet tried in a live GeForce NOW session (#7).
- macOS Accessibility and setup guidance (#2).
- A setting for the key that opens chat in the game (#69).
- A setting to open magic items on the "Base item" filter (#70).
- A hint that a private league needs a sign-in to the trade site (#78).
- The count of unrevealed modifiers as an editable filter (#49).
- Every package includes the licence texts: this app's MIT licence, the third-party notices, the licences of the bundled npm packages, the OFL of the Exo 2 font, the CC-BY-4.0 text for the Font Awesome icons, and the notices of the libraries inside the OCR runtime (#145, #186).

### Changed

- One press reads the clipboard or the screen, never both (#93).
- The item hotkey presses plain `Ctrl + C` by default, as upstream's current code does. The former default, `Ctrl` + the show-mods key + `C`, stays as the item copy mode "Advanced descriptions"; a config saved with that mode keeps it (#183).
- The item hotkey reads the clipboard once per press, after a wait you can set in General settings ("Clipboard read delay", 150 ms by default), following GGG's developer policy. "Restore clipboard" is removed: after a price check, a chat command or a stash search, the clipboard holds the text the app put there (#115).
- The Heist gem hotkey reads the screen only while experimental screen OCR is on (#123).
- The installed app is smaller: lint tools are no longer packaged with it (#136).
- Trade results, bulk results, the price trend and the price prediction appear without the 900/800 ms delay (#72).
- The three price files are requested together, and start-up no longer waits for the trade site's lists (#73, #77).
- The OCR worker starts with the first recognition, or at start when OCR is on, so the app uses less memory with OCR off (#74).
- Auto-detection needs the game's name as the whole window title (#57).
- The search range percentage also applies to item text without roll ranges (#66).
- Unrevealed prefix and suffix counts are sent with the total (#67).
- The Italian OCR model is removed; a saved Italian OCR language falls back to automatic. Italian comes later as one complete phase (#63).
- The About page links to this fork (#59).
- Upstream `dev` merged up to `42a2b79f`: the last merge adds the item classes Tower Shield, Targe and Crest Shield, and pictures on the price check page of the documentation (#48, #177).
- The documentation site is sorted into Get started, Features, Troubleshooting and Reference, with new pages for Windows, Linux and GeForce NOW setup, every setting, and what the app reads, writes and contacts (#158 to #160, #162).
- The packages name the fork's contributors as their publisher, no longer upstream's author (#185).

### Removed

- The Friz Quadrata font is no longer in the packages: no licence allowed redistributing it. Cyrillic text, the Russian interface included, is shown in the system's sans-serif font (#185).

### Fixed

- With a window title set by hand that is also part of the app's name, "Exile" for example, screen OCR could read the app's own overlay instead of the game, and window detection could count the overlay as a game window; the app's own windows are now left out (#180).
- Two settings changes saved close together could leave the older one in the saved config; saves are now written in the order they were made (#119).
- A save that failed midway, on a full disk for example, could leave the saved config cut short; the config is now replaced only after the new one is completely written (#143).
- When reading the game's log file, a line of a long log could arrive in two pieces or with broken characters, and after the file was emptied no new lines were read until it grew back to its old size (#148).
- The 7-day price graph was not drawn in built versions (#75).
- **Reload fallback data** said "No new data found" when the download had failed, and ignored new items unless new stats arrived with them; it now says that loading failed, and keeps the new items (#168).
- The price trend stayed empty when the price files arrived after the item was shown (#84).
- After **Allow reading of Client.txt file** was turned off and on again with the same log path, the log was not read until the app restarted (#165).
- A library session name with `../` or a folder in it wrote the CSV file outside the output folder; such a name is now refused, with a message in the log (#149).
- With a saved config that could not be used, the overlay never started; it now starts with the defaults and keeps the file (#79).
- A saved config without a version number skipped every settings upgrade and was then saved over; the app now starts with the defaults and keeps the file (#138).
- The advice under the trade site's "Query is too complex" error named a setting that no longer exists; it now says to use fewer filters or to sign in with the built-in browser (#175).
- The client-log file lost the first events written after it was opened; they are now kept (#150).
- Lines written at the same moment to the client-log file or to an Item Data session file could land in the wrong order; each line now waits for the one before (#170).
- The client-log file was not written on a new install until an Item Data session had created the output folder; the app now creates the folder (#163).
- A config saved by upstream Exiled Exchange 2 with a version number this fork also uses (37 or above) skipped some of this fork's upgrades and lacked settings such as screen OCR; it now gets every missing setting, with screen OCR off (#139).
- On macOS the app now starts after the first-run Accessibility prompt (#55).
- With Chaos Orb as the core currency and no chaos rate in the price data, exalted amounts were labelled chaos, and with no usable rate prices were converted at a made-up rate; prices now show the currency of the rate used, or stay in divines (#151).
- A new install showed the map check notice about outdated marks, because three default marks were Path of Exile 1 modifiers; they are no longer in the defaults (#169).
- Input-hook listener errors are logged instead of stopping the app (#51).
- On Linux, the app waits 150 ms after opening chat before typing a chat command; not yet tried on Linux (#52).
- After a switch of league or core currency whose price download failed, trade results still showed listing prices converted with the old prices; they now show none until the new prices load (#152).
- Empty augment sockets, French modifier headers, and augment search with 40 from 20 and 1 (#50, #68, #71).
- Four small fixes from the upstream issue audit (#53).
- In the client-log file, the character name of a death event started with `: `; it is now the name alone (#167).
- Trade listings priced in greater or perfect orbs, such as a Greater Exalted Orb, showed no converted price; they now show it (#153).
- After the trade site's rate limit is hit, trade searches wait for the restriction time it sends (also from `Retry-After`), not only one rate limit window (#116).
- When the trade site has counted more requests than the app, the app now counts all of them, not about half, so it does not go over the limit (#117).
- On a Divine Orb, opening the Exalted Orb tab of the bulk results showed an error instead of the offers (#154).
- Starting the app with `--listen` and no value stopped the built-in server, so the overlay never loaded; the flag now keeps the default address (#164).
- A missing or malformed rate limit header from the trade site could freeze the overlay at the next search; that limit is now skipped, and the current limits stay only when the response has no usable limit (#118).
- On macOS and Linux, an image imported from a file named like `shot.png?1` was not shown in the image strip (#141).
- Some rolls were shown one step too low, for example 2.06 attacks per second for a weapon with 2.07 (#155).
- With screen OCR on, a browser tab whose title contains the game's title, such as a trade site tab, could be read in place of the game window; the window with exactly the game's title is now used first (#161).
- German items with a dexterity requirement could fail to parse (#142).
- A new install, or a saved league that has ended, selected "Standard" when the trade site listed the challenge league first, as it does since the game's 1.0 release; the challenge league is now found by its name (#184).

### Security

- The local server makes a key at every start and asks for it, as a cookie and from the same origin, on the WebSocket, `/config`, `/uploads` and `/proxy`; the proxy no longer forwards the page's cookies (#56, #87).
- The OCR archive is unpacked by an extractor that refuses links and paths outside its folder (#85).
- Dependency updates, and npm overrides for `tar` 8 and `minimatch` 11 in `main` (#47, #86).

Earlier changes are in [upstream's releases](https://github.com/Kvan7/Exiled-Exchange-2/releases).

## Tested

Checked on 2026-12-11 on the files of this release. No package was run against the game.

| System | What was run | Result |
| --- | --- | --- |
| Windows | The installer and the portable `.exe`, unpacked on a Mac: version, the `licenses` folder (7 files), the OCR files (10 language models), the update address. `latest.yml` against the installer (sha512 and size). | As expected. **Not started on Windows.** |
| macOS | The app from the zip and from the dmg: the same contents, and the signature (ad hoc, requirement `identifier "com.electron.exiled-exchange-2"`, `codesign --verify --deep --strict` passes, `x86_64` and `arm64`). `latest-mac.yml` against the zip and the dmg. The app from the zip was started on an Apple silicon Mac (macOS 27.2.1) with a settings folder of its own and no game running. | As expected. The app starts, logs `v0.17.0-beta.1`, loads the overlay page, and its update check reaches this repository (run before publishing: it found the tag, and no published files yet). |
| Linux | The AppImage, unpacked on a Mac: the same contents. `latest-linux.yml` against the AppImage. | As expected. **Not started on Linux.** |
| GeForce NOW | - | Not tested. |

On the tagged commit, the checks `Lint & Format`, `Tests` and `Data parser tests` passed on GitHub, and the unit tests of the main process passed on Ubuntu and Windows; their macOS job had not run when this was written (GitHub had no free macOS runner).

Not tested: the app against Path of Exile 2 1.0 (no hotkey, price check, chat command or OCR read was run in the game with this build); a price check against the live trade site (see below); starting the Windows and Linux packages; installing over an installed Exiled Exchange 2; an update from one published release to the next; GeForce NOW.

## Known limits on launch day

- **The trade site.** At 14:33 CET on 2026-12-11 the official trade site returned an empty league list for Path of Exile 1 and 2, in a web browser too. At 13:45 CET it had listed the leagues and answered a search with 503. While the list is empty the app shows "Failed to load leagues" and cannot search. Press **Retry** when the trade site is back.
- **Price estimates.** The price service this app reads (`api.exiledexchange2.dev`, run by the upstream project) had no file for the league "Conquerors of Wraeclast" at 14:34 CET. Until it has one, the app is expected to show no price estimate and no exchange rate in that league (read from the code, not seen); searches on the trade site do not depend on it.
- **Item data.** The bundled item data is from 2026-12-04. 88 item names, 9 unique items and 8 stat ids of the trade site's lists of 2026-12-11 are not in it; the app does not know these until a data update.
- **Path of Exile 1.** The app finds a Path of Exile 1 window, but prices every item as a Path of Exile 2 item.

## Before you start

- **Settings.** This beta has the same app id (`com.electron.exiled-exchange-2`), product name and settings folder as upstream's Exiled Exchange 2. The Windows installer is expected to install over an installed Exiled Exchange 2 (not tried), and every package uses and changes that app's settings; there is no separate copy. Before you install or start this beta: in the tray menu of the Exiled Exchange 2 you already have (upstream's), choose **Open config folder**, quit the app, and copy the folder that opened (`apt-data`) to another place ([Windows](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/docs/guide/windows.md#settings-folder), [macOS](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/docs/guide/macos.md#updates-and-settings), [Linux](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/docs/guide/linux.md#settings-folder)). To go back to Exiled Exchange 2, restore that copy: this beta saves an empty "PoE window title" (it finds the game window itself), and upstream's app does not attach to the game with an empty title (read from its code, not tried).
- **First start.** The builds have no Apple Developer ID and no Windows signature.
  - Windows: Windows may warn that the file comes from an unknown publisher before it runs.
  - macOS: the app is signed ad hoc, so macOS will probably refuse to open it the first time; it is expected to offer **Open Anyway** in **System Settings > Privacy & Security** (not tried with a downloaded copy). The app needs Accessibility permission and does not start until it has it.
  - Linux: make the AppImage executable and run it.
- **Item copy keys.** The item hotkey presses plain `Ctrl + C`, as upstream's current code does. If a price check shows no modifiers, turn on Advanced Mod Descriptions in the game's options, or set **Settings > General > Item copy mode** to "Advanced descriptions". Neither mode has been run against the game with this fork.
- **Automatic updates.** A copy of this beta is offered later betas and releases of this fork. The Windows installer and the Linux AppImage download an update and install it when you quit the app; the portable `.exe` only reports it. On macOS automatic updates are experimental. None of this has been tried from a published release. The release that renames the app changes the app id: on macOS and Windows this beta is then not expected to update in place, and the renamed app will need a manual install (inferred, not tested).
- Screen OCR is experimental and off by default.
- **Still open before v0.17.0**, the first normal release: the rename (the fork's own name, app id, settings folder and installer identity), and the "Needs a decision" items of [THIRD_PARTY_NOTICES.md](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/THIRD_PARTY_NOTICES.md).

## Verify the download

- Each `latest.yml`, `latest-mac.yml` and `latest-linux.yml` gives the base64 sha512 of its file. Compare with `openssl dgst -sha512 -binary <file> | openssl base64 -A`.
- With the GitHub CLI: `gh release verify v0.17.0-beta.1 -R foo-l/Exiled-Exchange-2` checks the release, and `gh release verify-asset v0.17.0-beta.1 <file> -R foo-l/Exiled-Exchange-2` checks a downloaded file.

## Licence

MIT: [LICENSE](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/LICENSE). Third-party licences: [THIRD_PARTY_NOTICES.md](https://github.com/foo-l/Exiled-Exchange-2/blob/v0.17.0-beta.1/THIRD_PARTY_NOTICES.md).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
