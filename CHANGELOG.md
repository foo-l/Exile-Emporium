# Changelog

User-visible changes of this fork. The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). The fork has no release yet. Every pull request is recorded in [`maintainers/history.md`](maintainers/history.md).

## [Unreleased]

Changes on top of Exiled Exchange 2 0.16.3 (upstream `dev` up to `d0cd3edf`).

### Added

- Experimental automatic updates on macOS. The app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip of each release. Tried once, with a test build on an Apple silicon Mac; not yet with a GitHub release.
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

### Changed

- One press reads the clipboard or the screen, never both (#93).
- The item hotkey reads the clipboard once per press, after a wait you can set in General settings ("Clipboard read delay", 150 ms by default), following GGG's developer policy. "Restore clipboard" is removed: after a price check, a chat command or a stash search, the clipboard holds the text the app put there.
- Trade results, bulk results, the price trend and the price prediction appear without the 900/800 ms delay (#72).
- The three price files are requested together, and start-up no longer waits for the trade site's lists (#73, #77).
- The OCR worker starts with the first recognition, or at start when OCR is on, so the app uses less memory with OCR off (#74).
- Auto-detection needs the game's name as the whole window title (#57).
- The search range percentage also applies to item text without roll ranges (#66).
- Unrevealed prefix and suffix counts are sent with the total (#67).
- The Italian OCR model is removed; a saved Italian OCR language falls back to automatic. Italian comes later as one complete phase (#63).
- The About page links to this fork (#59).
- Upstream `dev` merged up to `d0cd3edf` (#48).

### Fixed

- Two settings changes saved close together could leave the older one in the saved config; saves are now written in the order they were made.
- On macOS, a check that found a new version showed "Error while checking for updates"; it now offers the download from GitHub.
- A save that failed midway, on a full disk for example, could leave the saved config cut short; the config is now replaced only after the new one is completely written.
- The 7-day price graph was not drawn in built versions (#75).
- The price trend stayed empty when the price files arrived after the item was shown (#84).
- With a saved config that could not be used, the overlay never started; it now starts with the defaults and keeps the file (#79).
- A saved config without a version number skipped every settings upgrade and was then saved over; the app now starts with the defaults and keeps the file.
- A config saved by upstream Exiled Exchange 2 with a version number this fork also uses (37 or above) skipped some of this fork's upgrades and lacked settings such as screen OCR; it now gets every missing setting, with screen OCR off.
- On macOS the app now starts after the first-run Accessibility prompt (#55).
- Input-hook listener errors are logged instead of stopping the app (#51).
- On Linux, the app waits for chat focus before typing a chat command; not yet tried on Linux (#52).
- Empty augment sockets, French modifier headers, and augment search with 40 from 20 and 1 (#50, #68, #71).
- Four small fixes from the upstream issue audit (#53).
- After the trade site's rate limit is hit, trade searches wait for the restriction time it sends (also from `Retry-After`), not only one rate limit window.
- When the trade site has counted more requests than the app, the app now counts all of them, not about half, so it does not go over the limit.
- A missing or malformed rate limit header from the trade site could freeze the overlay at the next search; that limit is now skipped, and the current limits stay only when the response has no usable limit.
- On macOS and Linux, an image imported from a file named like `shot.png?1` was not shown in the image strip.
- German items with a dexterity requirement could fail to parse.

### Security

- The local server makes a key at every start and asks for it, as a cookie and from the same origin, on the WebSocket, `/config`, `/uploads` and `/proxy`; the proxy no longer forwards the page's cookies (#56, #87).
- The OCR archive is unpacked by an extractor that refuses links and paths outside its folder (#85).
- Dependency updates, and npm overrides for `tar` 8 and `minimatch` 11 in `main` (#47, #86).

Earlier changes are in [upstream's releases](https://github.com/Kvan7/Exiled-Exchange-2/releases).

[Unreleased]: https://github.com/foo-l/Exiled-Exchange-2/commits/master
