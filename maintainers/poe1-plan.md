# Path of Exile 1 support: plan (deferred)

Written on 2026-12-11 after the owner asked for an evaluation of Path of Exile 1 (PoE 1) support at low priority. The owner's decision the same day: write the plan, do not start it. The notice in "What is done instead" is the only part that is built now.

Nothing in this file was timed or run against the game. The sizes are estimates from the code: S is about half a day, M one to two days, L about a week, XL two to four weeks.

## What is done instead, now

Decided by the owner and built as its own pull request (see `history.md`): when the app finds a PoE 1 window, it still attaches to it and says once that it prices Path of Exile 2 items only, and names Awakened PoE Trade, the PoE 1 tool this app descends from. Awakened PoE Trade is maintained and has the same licence (MIT); its newest release seen on 2026-12-11 was v3.30.103 of 2026-11-30. Both apps use the same default hotkeys (Shift + Space, F5, F9 and the price check key), so a user who runs both changes them in one.

## Where the app stands today

Seen in the code on 2026-12-11:

- The app is PoE 2 by construction. No setting or value selects a game. `ipc/HostEnvironment.ts` tells a PoE 1 window from a PoE 2 window by its title, and `main/src/main.ts` writes the result to the log; nothing else reads it.
- The item data is PoE 2 only. `renderer/src/assets/data/index.ts` loads `data/<language>/items.ndjson` and `stats.ndjson`; the language is the only key. The English set has the namespaces `ITEM`, `GEM` and `UNIQUE`.
- `dataParser/` generates that data from the PoE 2 game files and from `/api/trade2/data/*`. Its README says the maintainer of upstream develops it in a private repository.
- The trade site paths (`trade2` in 8 renderer files), the price service, the wiki and database links, and the paths of the game's settings file and `Client.txt` are PoE 2 literals.
- Awakened PoE Trade has PoE 1 data, but it does not fit: other namespaces (`DIVINATION_CARD`, `CAPTURED_BEAST`, `AREA`, `MERCENARY_BUILD`), about four times as many stat lines (9922 against 2519), 4 languages, and no public generator.
- The parser and the trade request builder have changed a lot on both sides since the two projects split on 2024-12-09 (`Parser.ts`: 2367 lines here, 1360 there; `pathofexile-trade.ts`: 2132 and 970). Taking PoE 1 code over is a merge by hand, not a copy.
- Other tools do serve both games in one app, for example Sidekick: the game is a setting derived from the selected league, with one data folder per game and language.
- Grinding Gear Games' Terms of Use and API policy are one text for both games, so the product rules in the root `AGENTS.md` apply unchanged. One leftover must go: the screen read for Heist gems in Awakened PoE Trade is not taken over.

## Options

| Option | Size | Gives | Lasting cost |
| --- | --- | --- | --- |
| A notice that names Awakened PoE Trade | a few hours | No silently wrong PoE 1 prices | None |
| Lookup of uniques, divination cards, currency and gems, English only | about 1.5 to 3 weeks | A name search on the PoE 1 trade site and a poe.ninja price; rare items stay unsupported | Most of the cost of full support, because the loader, the parser and the trade code all get a game branch |
| Full support | about 9 to 18 person-weeks | One app for both games | See "Lasting cost" |

The owner chose the notice now and this plan for full support later.

## Phases of full support

Each phase is one or more small pull requests and keeps PoE 2 working as it is.

| Phase | Work | Size | Risk |
| --- | --- | --- | --- |
| 0 | Check every PoE 1 feature against the product rules in `AGENTS.md`. Collect copied item text from the game (plain and advanced copy) for every item class, as test fixtures. | M | Medium: needs a person with PoE 1 installed. Without fixtures every later phase rests on guesses about the text format. |
| 1 | A game value (`poe1` or `poe2`) from the main process to the renderer: a field in `ipc/types.ts`, `getConfigForHost`, the `update-host-config` handler, a manual setting with a config upgrade, and the fallback window title and messages per game. The detected window suggests the value; the setting decides. | S to M | Low |
| 2 | One table per game for the literals: settings file and `Client.txt` paths (`GameConfig.ts`, `GameLogWatcher.ts`), wiki and database links, trade API and web paths, the league list. | S | Low to medium: the PoE 1 paths and URL shapes are not checked yet |
| 3 | Data folders by game, `data/<game>/<language>/`, with the index files and cache keys; `app_i18n.json` stays shared; the item and stat types get the PoE 1 namespaces and fields. | M | Medium: every data contract test asserts the PoE 2 files |
| 4 | A PoE 1 mode of `dataParser`: PoE 1 game tables, `/api/trade/data/*`, client strings and known stats, written in this fork's format for each chosen language. | L to XL | High: no generator for PoE 1 is public, and the data must be made again for every PoE 1 league and patch |
| 5 | Parser: the PoE 1 sections (sockets and links, influences, Eldritch, synthesised, fractured, maps, divination cards, beasts, cluster and timeless jewels, Heist, mercenary) beside the PoE 2 ones, chosen by the game value, each with fixture tests. | XL | High |
| 6 | Trade request, filters and pseudo stats per game: category ids, link, socket and influence filters, gem and map filters, PoE 1 damage and defence values, and the filter interface PoE 1 needs. | L | Medium to high: the request bodies of the PoE 1 trade site were not observed |
| 7 | PoE 1 prices and bulk exchange: a PoE 1 price source, an exchange rate in Chaos Orbs, a bulk currency table, the proxy allowlist. Depends on the decision in [`price-service-plan.md`](price-service-plan.md). | M | Medium: the terms for using poe.ninja for PoE 1 were not read |
| 8 | Settings, widgets, interface strings and documentation for two games: a league per game, widgets that exist only for one game hidden for the other, strings in every app language, the documentation site and the README. | M to L | Low to medium |
| 9 | Tests and CI per game, spread over the phases: the data contract per game, parser, trade and price tests on PoE 1 fixtures, an interface test of the game switch, the start test on three systems. | L | Medium |

Order: 0 first, then 1, 2 and 3, which change no behaviour for PoE 2. Phase 4 can start beside them. Phases 5 to 7 need the data of phase 4 and the fixtures of phase 0.

## Lasting cost

- Upstream (`Kvan7/Exiled-Exchange-2`) is PoE 2 only, and the files it changes most are the ones that get a game branch (`Parser.ts`, `pathofexile-trade.ts`, the filters, `Prices.ts`, `data/index.ts`). Expect manual conflict work in most upstream syncs, and a check after each that the PoE 2 change did not break PoE 1.
- A PoE 1 data refresh for every PoE 1 league and patch, with a generator this fork must own.
- Release size: the PoE 2 data is 26 MB for 10 languages. Awakened PoE Trade's PoE 1 data is 16 MB for 4 languages. PoE 1 data for every app language would likely add 30 MB or more.

## What cannot be tested without the game

- The copied text of every PoE 1 item class in every language, plain and advanced.
- PoE 1 window titles on Windows, macOS and Linux, and through GeForce NOW.
- The paths of the PoE 1 settings file and `Client.txt` on the three systems, and the PoE 1 log lines the XP tracker reads.
- That trade searches return sensible PoE 1 prices in the current league.
- OCR on a PoE 1 tooltip through the item hotkey.

## Questions for the owner before phase 0

1. Can you collect PoE 1 item copies on your machines? Without them the plan cannot be tested.
2. English only at first, or every app language from the start?
3. Is a second data set per release (30 MB or more) and a data refresh each PoE 1 league acceptable?
4. Which price source for PoE 1 (see [`price-service-plan.md`](price-service-plan.md))?
