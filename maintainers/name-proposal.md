# Product name

**The fork is called Exile Emporium.** The owner chose the name on 2026-12-11 from a shortlist.

## Checks made on 2026-12-11

- A GitHub repository search for "exile emporium" and "exile-emporium" found nothing.
- There is no GitHub user or organisation `exile-emporium`.
- There is no npm or PyPI package `exile-emporium`.
- Two web searches found no product with this name.
- Not checked: trademark registers and domain names.

## What was renamed

- Product name: "Exile Emporium" (`productName` in `main/electron-builder.yml`).
- Package name: `exile-emporium` (`name` in `main/package.json` and `renderer/package.json`).
- App id: `io.github.foo-l.exile-emporium`.
- Settings folder: `<appData>/exile-emporium/apt-data` (Windows `%APPDATA%\exile-emporium\apt-data`, macOS `~/Library/Application Support/exile-emporium/apt-data`, Linux `~/.config/exile-emporium/apt-data`). The `apt-data` subfolder keeps its name. When this folder is missing at start, the app copies `<appData>/exiled-exchange-2/apt-data`, the settings folder of Exiled Exchange 2, into it once and never changes the original (#179).
- Package file names, from v0.17.0-beta.2 on: `Exile-Emporium-Setup-<version>.exe`, `Exile-Emporium-<version>.exe` (portable), `Exile-Emporium-<version>.AppImage`, `Exile-Emporium-<version>-universal.dmg`, `Exile-Emporium-<version>-universal-mac.zip`.
- The name in the app, in every language. It is not translated.
- The repository: `foo-l/Exile-Emporium`.
- The documentation address: <https://foo-l.github.io/Exile-Emporium/>.

The first release, the pre-release v0.17.0-beta.1 of 2026-12-11, went out under the old name: its files were `Exiled-Exchange-2-...`, the app showed "Exiled Exchange 2", its app id was `com.electron.exiled-exchange-2` and its settings folder was `<appData>/exiled-exchange-2`, the folder Kvan7's app uses. It was deleted on 2026-12-11, after v0.17.0-beta.2, the first release under the new name, was published. A copy of it is expected not to update in place across the change of app id on macOS and Windows (inferred, not tested); it then needs a new install.

## What keeps the old name

- Every reference to upstream's app and repository: "Exiled Exchange 2", the `Kvan7/Exiled-Exchange-2` URLs and issue links.
- The credit to Exiled Exchange 2 and Awakened PoE Trade.
- The price service host `api.exiledexchange2.dev` and the poeprices source value.
- The legacy settings folder `<appData>/exiled-exchange-2/apt-data` that `ConfigStore` reads once.
- Everything under `dataParser/`.
- `LICENSE` and its copyright notice.
- `maintainers/archive/`, the released sections of `CHANGELOG.md` and the past rows of [`history.md`](history.md).

The statement that this product isn't affiliated with or endorsed by Grinding Gear Games in any way stays as it is.

## The icon

Since 2026-12-11 the app icon is the game's Divine Orb image, also shown on the About page, in the "ready" notice, in the title of `README.md` and as the icon of the documentation site. Until then it was the Perfect Jeweller's Orb, the icon of upstream's app. The owner turned down two rounds of icons drawn for the fork that day and decided to use an in-game currency icon. Game art is not covered by the MIT licence ([`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md), "Game content").

## Still open

- Screenshots in `docs/` may still show the old name.

## Why the fork needed its own name

- Before the rename the fork had the same product name, package name (`exiled-exchange-2`), default application ID and settings folder as the upstream app. Installed side by side, the two would have looked the same and shared one settings folder.
- The MIT licence covers the code, not the name. The usual advice for a fork that publishes its own releases is to take a new name and keep the credit to the original ([FOSSmarks](https://fossmarks.org/), [Producing Open Source Software](https://producingoss.com/en/forks.html)).
- The first release, the pre-release v0.17.0-beta.1 of 2026-12-11, went out under the old name, because no name was picked in time. The rename therefore needed a migration: the one-time copy of the settings into the new settings folder (#179), and a new install where an update in place stops.

## Names proposed

| Date       | Names                                                                    | Owner's answer                                                                                                   |
| ---------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | Cambist, with Baratto and Vendue as alternatives (#81)                   | No coined names. A Path of Exile name in the style of "Exiled Exchange" or "Awakened PoE Trade", with "Exchange" |
| 2026-12-10 | Wraeclast Exchange, Sekhema Exchange, Divine Exchange, Perandus Exchange | Better; also consider names with "exile"                                                                         |
| 2026-12-11 | Lioneye Exile Trade                                                      | Chosen from a list, then turned down                                                                             |
| 2026-12-11 | Exile Emporium                                                           | Chosen from a shortlist; the fork's name                                                                         |

Names found in use by other software on 2026-12-10, so not available:

- Orbwise: a Path of Exile 2 site with its own price check ([orbwise.org](https://orbwise.org/)).
- Waystone, Reliquary, Chiseled, Oriath Scales: other Path of Exile community tools.
- Assayer, Pennyweight, Tradewright, Touchstone, Loupe: a software product, a package or a GitHub organisation each.

Grinding Gear Games' terms of use claim the in-game names, and its [developer docs](https://www.pathofexile.com/developer/docs) ask that a tool is not presented as if it were official. A name built from game words, like the names of both upstream projects, has to respect both. No trademark register or domain name was checked for any name above.

The list of every place a rename touches is in appendix 3 of [the technical assessment](archive/technical-assessment-2026-12-10.md).
