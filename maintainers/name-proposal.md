# Product name

**Nothing is renamed.** The app, the packages, the installers and the repository are still called Exiled Exchange 2. The name is the owner's decision and it is open; it is listed under "Waiting for the owner" in [`status.md`](status.md).

## Why the fork needs its own name

- The fork has the same product name, package name (`exiled-exchange-2`), default application ID and settings folder as the upstream app. Installed side by side, the two would look the same and share one settings folder.
- The MIT licence covers the code, not the name. The usual advice for a fork that publishes its own releases is to take a new name and keep the credit to the original ([FOSSmarks](https://fossmarks.org/), [Producing Open Source Software](https://producingoss.com/en/forks.html)).
- The first release, the pre-release v0.17.0-beta.1 of 2026-12-11, went out under the old name, because no name was picked in time. The rename therefore needs a migration now: a one-time copy of the settings into the new settings folder (merged, #179), and a new install where an update in place stops, which is expected on macOS and Windows when the app id changes (inferred, not tested). The name is chosen before v0.17.0, the first normal release.

## Names proposed so far

| Date       | Names                                                                    | Owner's answer                                                                                                   |
| ---------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 2026-12-10 | Cambist, with Baratto and Vendue as alternatives (#81)                   | No coined names. A Path of Exile name in the style of "Exiled Exchange" or "Awakened PoE Trade", with "Exchange" |
| 2026-12-10 | Wraeclast Exchange, Sekhema Exchange, Divine Exchange, Perandus Exchange | Better; also consider names with "exile"                                                                         |
| 2026-12-11 | Lioneye Exile Trade                                                      | Chosen from a list, then turned down                                                                             |

Names found in use by other software on 2026-12-10, so not available:

- Orbwise: a Path of Exile 2 site with its own price check ([orbwise.org](https://orbwise.org/)).
- Waystone, Reliquary, Chiseled, Oriath Scales: other Path of Exile community tools.
- Assayer, Pennyweight, Tradewright, Touchstone, Loupe: a software product, a package or a GitHub organisation each.

Grinding Gear Games' terms of use claim the in-game names, and its [developer docs](https://www.pathofexile.com/developer/docs) ask that a tool is not presented as if it were official. A name built from game words, like the names of both upstream projects, has to respect both. No trademark register or domain name was checked for any name above.

## What a rename changes, and what stays

It would change `productName` in `main/electron-builder.yml`, the package `name` in `main/package.json` and `renderer/package.json`, the application ID, the settings folder, the installer file names, the repository name and the documentation address. The app icon and the image in the title of `README.md` are game art, which the MIT licence does not cover; they would be replaced by an icon made for the fork. Grinding Gear Games asks that a tool is not presented as if it were official ([developer docs](https://www.pathofexile.com/developer/docs)). The full list is in appendix 3 of [the technical assessment](archive/technical-assessment-2026-12-10.md).

It would not change the licence file and its copyright notice, the credit to Exiled Exchange 2 and Awakened PoE Trade, or the statement that this product isn't affiliated with or endorsed by Grinding Gear Games in any way.
