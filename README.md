# ![Perfect Jewelers Orb](./renderer/public/images/jeweler.png) Exiled Exchange 2

[![Build](https://img.shields.io/github/actions/workflow/status/foo-l/Exiled-Exchange-2/main.yml?branch=master&label=build)](https://github.com/foo-l/Exiled-Exchange-2/actions/workflows/main.yml)
[![Latest fork release](https://img.shields.io/github/v/release/foo-l/Exiled-Exchange-2?include_prereleases)](https://github.com/foo-l/Exiled-Exchange-2/releases)
[![Fork downloads](https://img.shields.io/github/downloads/foo-l/Exiled-Exchange-2/total?label=fork%20downloads)](https://github.com/foo-l/Exiled-Exchange-2/releases)

Path of Exile 2 overlay for price checking items and other in-game tools. Windows, macOS, and Linux builds are packaged by this repository's CI and published on its [Releases page](https://github.com/foo-l/Exiled-Exchange-2/releases).

> **The only release so far is a pre-release (beta), 0.17.0-beta.1.** It has not been run against the game, and its Windows and Linux packages have not been started. The [download page](https://foo-l.github.io/Exiled-Exchange-2/guide/download) says what was tested.

## About this fork

This is [foo-l](https://github.com/foo-l)'s personal fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), which was itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Fork-specific fixes, releases, issues, and discussions are maintained here. This fork is independent of the upstream project and is not endorsed by Grinding Gear Games.

The upstream project remains at [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2). Contributions to this fork should target this repository only.

The fork's first release, the pre-release 0.17.0-beta.1, still has the old name: the app, the packages and this repository are called Exiled Exchange 2. The fork gets its own name before v0.17.0, its first normal release. The state of that decision is in [maintainers/name-proposal.md](./maintainers/name-proposal.md).

## Install and start

1. Download the build for your operating system from [this fork's Releases page](https://github.com/foo-l/Exiled-Exchange-2/releases) (current package version `0.17.0-beta.1`, e.g., `Exiled-Exchange-2-Setup-0.17.0-beta.1.exe` on Windows, `Exiled-Exchange-2-0.17.0-beta.1-universal.dmg` on macOS, or `Exiled-Exchange-2-0.17.0-beta.1.AppImage` on Linux).
2. Install or launch Exiled Exchange 2.
3. Start Path of Exile 2. Follow any operating system permission prompts shown by the app.
4. Open the overlay with `Shift + Space` and use the price check hotkeys listed in [Quick Start](https://foo-l.github.io/Exiled-Exchange-2/guide/quick-start).

A fresh install creates its configuration automatically. Copying an `apt-data` folder is only needed when migrating settings from an older Awakened PoE Trade installation; it is not part of a normal setup. OCR assets are bundled into builds, so they do not need a separate download.

Hotkeys, item copying, manual item text entry, and experimental screen OCR are available through the same app flow across supported platforms. macOS may require Accessibility and Screen Recording permissions. See the [setup guide](https://foo-l.github.io/Exiled-Exchange-2/guide/download) and [OCR guide](https://foo-l.github.io/Exiled-Exchange-2/features/ocr) for platform details and current limitations.

## Screenshots

| Gems                                     | Rare items                                      | Unique items                                        | Currency                                           |
| ---------------------------------------- | ----------------------------------------------- | --------------------------------------------------- | -------------------------------------------------- |
| ![Gem check](./docs/images/GemCheck.png) | ![Rare item check](./docs/images/RareCheck.png) | ![Unique item check](./docs/images/UniqueCheck.png) | ![Currency check](./docs/images/CurrencyCheck.png) |

## Development

See [CONTRIBUTING.md](./.github/CONTRIBUTING.md). The build fetches a pinned OCR runtime archive, verifies its checksum, and includes the required OCR files in release packages.

Help: [SUPPORT.md](./.github/SUPPORT.md). Security reports: [SECURITY.md](./.github/SECURITY.md). Changes: [CHANGELOG.md](./CHANGELOG.md).

## Acknowledgments

- [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2)
- [SnosMe/awakened-poe-trade](https://github.com/SnosMe/awakened-poe-trade)
- [libuiohook](https://github.com/kwhat/libuiohook)
- [RePoE](https://github.com/brather1ng/RePoE)
- [poeprices.info](https://www.poeprices.info/)
- [poe.ninja](https://poe.ninja/)

Licence: MIT, see [LICENSE](./LICENSE). The software, fonts, OCR models and game content that the app bundles, with their licences: [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
