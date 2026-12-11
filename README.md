# ![Perfect Jewelers Orb](./renderer/public/images/jeweler.png) Exile Emporium

[![Build](https://img.shields.io/github/actions/workflow/status/foo-l/Exile-Emporium/main.yml?branch=master&label=build)](https://github.com/foo-l/Exile-Emporium/actions/workflows/main.yml)
[![Latest fork release](https://img.shields.io/github/v/release/foo-l/Exile-Emporium?include_prereleases)](https://github.com/foo-l/Exile-Emporium/releases)
[![Fork downloads](https://img.shields.io/github/downloads/foo-l/Exile-Emporium/total?label=fork%20downloads)](https://github.com/foo-l/Exile-Emporium/releases)

Path of Exile 2 overlay for price checking items and other in-game tools. Windows, macOS, and Linux builds are packaged by this repository's CI and published on its [Releases page](https://github.com/foo-l/Exile-Emporium/releases).

> **The only release so far is a pre-release (beta), 0.17.0-beta.1.** It has not been run against the game, and its Windows and Linux packages have not been started. The [download page](https://foo-l.github.io/Exile-Emporium/guide/download) says what was tested.

> **0.17.0-beta.1 was published before the rename to Exile Emporium.** Its files and the app itself still say Exiled Exchange 2, and it uses the settings folder `exiled-exchange-2`, the same one as Kvan7's app. Its installer has the same identity as Kvan7's app, so installing it may replace an installed copy of that app (not tried). The next pre-release carries the name Exile Emporium.
>
> If you have 0.17.0-beta.1: Exile Emporium is a separate app with its own settings folder, `exile-emporium`. On its first start it copies the settings from the `exiled-exchange-2` folder once and never changes that folder. On macOS and Windows, 0.17.0-beta.1 is not expected to update itself to Exile Emporium, because the app id changes (inferred from how the updaters work, not tested): download the new package and remove the old app. macOS asks for the Accessibility permission again for the new app. On Linux this is not tested.

## About this fork

Exile Emporium is [foo-l](https://github.com/foo-l)'s personal fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), which was itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Fork-specific fixes, releases, issues, and discussions are maintained here. This fork is independent of the upstream project and is not endorsed by Grinding Gear Games.

The upstream project remains at [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2). Contributions to this fork should target this repository only.

The fork got its own name, Exile Emporium, on 2026-12-11. What was renamed and what is still open is in [maintainers/name-proposal.md](./maintainers/name-proposal.md).

## Install and start

1. Download the build for your operating system from [this fork's Releases page](https://github.com/foo-l/Exile-Emporium/releases) (current package version `0.17.0-beta.1`, e.g., `Exiled-Exchange-2-Setup-0.17.0-beta.1.exe` on Windows, `Exiled-Exchange-2-0.17.0-beta.1-universal.dmg` on macOS, or `Exiled-Exchange-2-0.17.0-beta.1.AppImage` on Linux).
2. Install or launch the app.
3. Start Path of Exile 2. Follow any operating system permission prompts shown by the app.
4. Open the overlay with `Shift + Space` and use the price check hotkeys listed in [Quick Start](https://foo-l.github.io/Exile-Emporium/guide/quick-start).

A fresh install creates its configuration automatically. Copying an `apt-data` folder is only needed when migrating settings from an older Awakened PoE Trade installation; it is not part of a normal setup. OCR assets are bundled into builds, so they do not need a separate download.

Hotkeys, item copying, manual item text entry, and experimental screen OCR are available through the same app flow across supported platforms. macOS may require Accessibility and Screen Recording permissions. See the [setup guide](https://foo-l.github.io/Exile-Emporium/guide/download) and [OCR guide](https://foo-l.github.io/Exile-Emporium/features/ocr) for platform details and current limitations.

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
