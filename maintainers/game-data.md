# Game data check

Some features rest on facts about the game that Grinding Gear Games can change with any patch, and on numbers that players measured and may measure again. **Once a week, and after every game patch, look for new data** and record the check in the [log](#log) at the end. The owner asked for this on 2026-12-12, the day after version 1.0.0, with the experience tracker, the map check and the stash search named first.

Only public pages and files are read for this check. Nothing is read from the game's memory, its network traffic or its files (`AGENTS.md`, "Product requirements").

## What depends on game data

| Feature | In the repository | What goes stale |
| --- | --- | --- |
| Experience tracker | The formula and the asterisk rule in `renderer/src/web/leveling/WidgetXpTracker.vue`; the log lines `LOG_ZONE_GEN` and `LOG_LEVEL_UP` in `renderer/public/data/<lang>/client_strings.js`; `docs/features/xp-tracker.md` | The penalty formula (exponents 2.5 and 1.3, the `+ 5`, the 1% floor, the safe zone), which is measured by players and not published by the game; the wording of the two log lines; the area levels of the endgame |
| Map check | The modifiers flagged `fromAreaMods`, `fromUberAreaMods` or `fromHeistAreaMods` in `renderer/public/data/<lang>/stats.ndjson` (listed by `findAllAreaMods` in `renderer/src/web/map-check/common.ts`); the default mark in `renderer/src/web/item-check/WidgetItemCheck.vue`; which items open it (`isMapLike` there); `docs/features/map-check.md` | New, reworded and retired waystone modifiers; new kinds of map items |
| Stash search | The default searches in `renderer/src/web/stash-search/WidgetStashSearch.vue`; `docs/features/stash-search.md` | The text the game's search matches (modifier wording, item names) and the search syntax |
| Item and stat data | `renderer/public/data/<lang>/` (`items.ndjson`, `stats.ndjson`, `client_strings.js`), made by `dataParser/` or taken from upstream ([`upstream-sync.md`](upstream-sync.md)); the item classes in `renderer/src/parser/meta.ts` | New and renamed items, item classes and modifiers. Missing ones show as "No known item was found" or as unrecognized modifiers |

## Where to look

"File" means the source can be read by a script; the others are pages to read in a browser. None of the community sites is affiliated with Grinding Gear Games.

| Source | Look for |
| --- | --- |
| Official patch notes, <https://pathofexile2.com/community/patch-notes> (a JavaScript page; mirrors: <https://exilesbase.com/poe2/patch-notes/1.0.0>, <https://poe2db.tw/us/Version_1.0.0>) | New notes since the last log row. Search them for "experience", "monster level", "area level", "Waystone", "search", "Stash", "item class", "renamed" |
| Official item filter post of each release (for 1.0.0: <https://pathofexile2.com/community/post/1420>) | New, renamed and removed items and item classes |
| Developer docs changelog, <https://www.pathofexile.com/developer/docs/changelog> | New policy wording on overlays and macros, new item properties. A policy change comes before every other item |
| Live game version, <https://ggpk.exposed/version?poe=2&live> (file, third party) | The version, to compare with the last log row |
| The trade site's lists, `https://www.pathofexile.com/api/trade2/data/stats` and `/items` (files; the app downloads the same lists) | Entries that are missing from `stats.ndjson` and `items.ndjson`. Not part of the documented API: at most once a week, with a browser |
| Upstream's data, `git log upstream/master -- renderer/public/data` | New data commits, brought in only through [`upstream-sync.md`](upstream-sync.md) |
| poe.re data, <https://data.poe.re/current.json>, then `https://data.poe.re/generated/poe2/<patch>/waystone/Generated.Waystone.ENGLISH.min.json` (files; the generators of poe2.re, source at <https://github.com/veiset/poe.re>, AGPL-3.0: read the data, copy no code) | The waystone modifiers of the current patch, 32 on 2026-12-12 |
| <https://www.poe2way.com/waystone/en>, <https://exiledb.com/mods/waystones>, <https://poe2db.tw/us/Waystones> | Waystone modifier wording, the tier to area level table, desecrated waystone modifiers |
| The sheet "Mob EXP", <https://docs.google.com/spreadsheets/d/e/2PACX-1vQXAkfpqYLhtwR5cZW7-Zw1od1oornJvdVsCAYuZn7Cp7arCUCuEwv6TsE4935ghXc7U157IjgbFc4_/pubhtml> (file with `pub?output=csv`), and the guide <https://mobalytics.gg/poe-2/profile/guythatdies/guides/how-to-campaign-exp> | New rows, above all for a player above the area level, for area levels above 70 and for version 1.0 |
| <https://exiledb.com/tools/experience> | The exponent it uses and what it says is not yet checked in Path of Exile 2 |
| Path of Building for Path of Exile 2, <https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/tree/dev/src/Data/Bases> | Base types, to compare with `items.ndjson`. Its experience code is copied from Path of Exile 1 (exponent 1.5) and is no reference |
| <https://api.github.com/repos/poe-tool-dev/dat-schema/releases/tags/latest> and <https://registry.npmjs.org/pathofexile-dat> (files) | Schema and tool changes that the `dataParser` export needs |

## Procedure

1. Read the live game version and the patch notes published since the last log row.
2. Experience tracker: look for new measurements. Change the formula only for measured Path of Exile 2 numbers, and name the source and its game version in `docs/features/xp-tracker.md`.
3. Map check: compare the waystone modifiers of the current patch with the stat data. Each must have a matcher; `renderer/specs/web/map-check-area-mods.test.ts` covers the list the settings show.
4. Stash search: check each default search (`renderer/src/web/stash-search/defaults.ts`) against the current wording, and the list of modifiers that roll on waystones (poe2db.tw/us/Waystones, the waystone list of poe2.re) for new ones. `renderer/specs/web/stash-search-defaults.test.ts` fails when a phrase of a default is in neither the stat data, the client strings nor the copied items of the parser tests. A changed default needs a step in `upgradeConfig` (`renderer/src/web/Config.ts`) that rewrites only a list still as shipped: add the list it replaces to `before` in `SHIPPED_SEARCHES`.
5. Item and stat data: when upstream has new data, sync. When the trade site lists items or modifiers the data lacks, record them here and in [`status.md`](status.md), "Known limits".
6. Add a row to the log, also when nothing changed. Fixes go in a pull request of their own; what only the owner can test in the game goes to [`status.md`](status.md), "Waiting for the owner".

## Log

| Date | Game version | Found | Done |
| --- | --- | --- | --- |
| 2026-12-12 | 1.0.0.2.4 (1.0.0 released 2026-12-11; two hotfixes with crash and interface fixes) | **Experience:** the 1.0.0 notes say only "Adjusted the experience gained throughout the campaign" and name no change of the penalty. The app's formula reproduces the rows of the "Mob EXP" sheet (early access, players at or below the area level, area levels 10 and 42); exiledb's calculator for 1.0.0 uses the same exponents. Not measured by anyone found: a player above the area level, the 1% floor, area levels above 70, level 95 and higher. Waystone tiers 1 to 16 are area levels 65 to 80 (poe2db), so the asterisk shows from tier 7. **Map check:** the 32 waystone modifiers of patch 1.0.0.2 (poe.re, exiledb) all have a matcher in the shipped data. The settings list skipped 7 area modifiers that share their text with another stat, among them "additional Abysses". Modifiers that no longer roll are still listed. **Stash search:** the syntax is unchanged. "Burning Ground" is no modifier text any more: it is "Area has patches of Ignited Ground". **Items:** the Shield class is split into Tower Shields, Crest Shields and Targes (the parser has them); 22 trap bases are on the trade site and not in the data; the game has a new "English item names" option and Turkish as a new language (not supported). | The settings list and the "Ignited Ground" default, with this document. Open: in-game tests of the searches `"Waystone Tier"`, `"Increased Pack Size"`, `"Additional Packs"`, `"Martial Weapon"` and `Trials:`; whether copied waystone text has a monster level line; whether the map check should open on Kulemak's Invitation (typed as a map fragment in the data); more default marks; the trap bases; regenerating the data from the patch server |
