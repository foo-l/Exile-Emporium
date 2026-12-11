# ![Perfect Jewelers Orb](./renderer/public/images/jeweler.png) Exiled Exchange 2

[![Build](https://img.shields.io/github/actions/workflow/status/foo-l/Exiled-Exchange-2/main.yml?branch=master&label=build)](https://github.com/foo-l/Exiled-Exchange-2/actions/workflows/main.yml)
[![Latest fork release](https://img.shields.io/github/v/release/foo-l/Exiled-Exchange-2)](https://github.com/foo-l/Exiled-Exchange-2/releases)
[![Fork downloads](https://img.shields.io/github/downloads/foo-l/Exiled-Exchange-2/total?label=fork%20downloads)](https://github.com/foo-l/Exiled-Exchange-2/releases)

Path of Exile 2 overlay for price checking items and other in-game tools. Windows, macOS, and Linux builds are packaged by this repository's CI and will be published on its [Releases page](https://github.com/foo-l/Exiled-Exchange-2/releases).

> **No fork release has been published yet.** Until the first one is, the download links below and on the documentation site do not resolve; build from source with [CONTRIBUTING.md](./.github/CONTRIBUTING.md).

## About this fork

This is [foo-l](https://github.com/foo-l)'s personal fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2), which was itself derived from [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Fork-specific fixes, releases, issues, and discussions are maintained here. This fork is independent of the upstream project and is not endorsed by Grinding Gear Games.

The upstream project remains at [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2). Contributions to this fork should target this repository only.

## Name proposal

**Nothing is renamed yet.** The app, the packages, the installers and this repository are still called Exiled Exchange 2. This section proposes a name for the fork; the decision is open.

### Why the fork needs its own name

- The fork has the same product name, package name (`exiled-exchange-2`), default application ID and settings folder as the upstream app. Installed side by side, the two would look the same and share one settings folder.
- The MIT licence covers the code, not the name. The usual advice for a fork that publishes its own releases is to take a new name and keep the credit to the original ([FOSSmarks](https://fossmarks.org/), [Producing Open Source Software](https://producingoss.com/en/forks.html)).
- No fork release exists, so a rename now needs no migration of user settings. After a first release it would.

### Proposed name: Cambist

A cambist is a dealer or expert in exchange, and also a manual of exchange rates ([Dictionary.com](https://www.dictionary.com/browse/cambist)). The name keeps the idea of "exchange" and "trade" from the two projects this fork comes from, without reusing their names. It would be shown as "Cambist, a price check overlay for Path of Exile 2".

Checked on 2026-12-10:

| Where                                                             | Result                                                                                                                                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lists of Path of Exile community tools                            | No tool called Cambist                                                                                                                                                                                 |
| GitHub repositories, "cambist" with "poe", "path of exile", "overlay" | None                                                                                                                                                                                                   |
| npm                                                               | `cambist` is not registered                                                                                                                                                                            |
| Web search                                                        | A forex broker (Cambist Markets), a Swedish maker of coin dispensers (Cambist AB), a currency conversion product of a stock market site, a NuGet package from 2014, and an item in the game Neverwinter |

Not checked: trademark registers and domain names.

### Alternatives

| Name    | Meaning                        | Other uses found                                                                                |
| ------- | ------------------------------ | ----------------------------------------------------------------------------------------------- |
| Baratto | Italian for "barter"           | Italian swap apps and sites (Il Baratto, baratto.it), a small Telegram exchange rate bot        |
| Vendue  | An old word for a public auction | A Shopify auction app launched in November 2026, an iOS app, an auction site for business services |

Neither is registered on npm, and no GitHub repository pairs either name with "poe".

### Names ruled out

- Orbwise: a Path of Exile 2 site with its own price check already uses it ([orbwise.org](https://orbwise.org/)).
- Assayer, Pennyweight, Tradewright, Touchstone, Loupe: each is already the name of a software product, a package or a GitHub organisation.
- Names taken from the game. Several are already used by other community tools (Waystone, Reliquary, Chiseled, Oriath Scales), and Grinding Gear Games' terms of use claim the in-game names.

### What a rename would change, and what stays

It would change `productName` in `main/electron-builder.yml`, the package `name` in `main/package.json` and `renderer/package.json`, the application ID, the settings folder, the installer file names, the repository name and the documentation address. The app icon and the image in the title of this page are game art, which the MIT licence does not cover; they would be replaced by an icon made for the fork. Grinding Gear Games asks that a tool is not presented as if it were official ([developer docs](https://www.pathofexile.com/developer/docs)). The full list is in appendix 3 of [the technical assessment](./maintainers/archive/technical-assessment-2026-12-10.md).

It would not change the licence file and its copyright notice, the credit to Exiled Exchange 2 and Awakened PoE Trade, or the statement that this product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## Install and start

1. Download the build for your operating system from [this fork's Releases page](https://github.com/foo-l/Exiled-Exchange-2/releases) (current package version `0.16.3`, e.g., `Exiled-Exchange-2-Setup-0.16.3.exe` on Windows, `Exiled-Exchange-2-0.16.3-universal.dmg` on macOS, or `Exiled-Exchange-2-0.16.3.AppImage` on Linux).
2. Install or launch Exiled Exchange 2.
3. Start Path of Exile 2. Follow any operating system permission prompts shown by the app.
4. Open the overlay with `Shift + Space` and use the price check hotkeys listed in [Quick Start](https://foo-l.github.io/Exiled-Exchange-2/quick-start).

A fresh install creates its configuration automatically. Copying an `apt-data` folder is only needed when migrating settings from an older Awakened PoE Trade installation; it is not part of a normal setup. OCR assets are bundled into builds, so they do not need a separate download.

Hotkeys, item copying, manual item text entry, and experimental screen OCR are available through the same app flow across supported platforms. macOS may require Accessibility and Screen Recording permissions. See the [setup guide](https://foo-l.github.io/Exiled-Exchange-2/download) and [OCR guide](https://foo-l.github.io/Exiled-Exchange-2/ocr-guide) for platform details and current limitations.

## Screenshots

| Gems                                               | Rare items                                                | Unique items                                                  | Currency                                                     |
| -------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------ |
| ![Gem check](./docs/reference-images/GemCheck.png) | ![Rare item check](./docs/reference-images/RareCheck.png) | ![Unique item check](./docs/reference-images/UniqueCheck.png) | ![Currency check](./docs/reference-images/CurrencyCheck.png) |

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
