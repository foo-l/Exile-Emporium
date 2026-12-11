# An own price service: plan (deferred)

Written on 2026-12-11, the launch day of the league "Conquerors of Wraeclast", after the owner asked whether the fork can run its own price service and what follows from it. The owner's decision the same day: write the plan, do not start it.

Nothing here is built. The sizes are estimates, nothing was timed.

## What the app reads today

`renderer/src/web/background/Prices.ts` reads three files through the app's own proxy (`main/src/proxy.ts`) from `api.exiledexchange2.dev/proxy/`, a service run by the upstream maintainer:

| File | Content |
| --- | --- |
| `data/item-drop.json` | Drop data. The app repository holds the same file. |
| `data/namespaceMap.json` | Maps each price category to the app's item namespace and to a poe.ninja page. |
| `<league>/overviewData.json` | The exchange rates and one block of price lines per category. |

The app cuts the overview as text, so the exact shape matters: `{"rates":` comes first, each category block starts with `{"type":"`, and each price line starts with `{"name":"…","variant":…,"primaryValue":` and ends at the first `}}`.

The app asks at most every 31 minutes, only within 20 minutes after the last price check, and after 4 minutes when a load failed. That is about 6 requests an hour for an active app with healthy files, and about 45 an hour while a file is missing (computed from the constants).

The source code of the upstream service was not found in public. As far as can be seen from outside, its data is poe.ninja's: the app's price links point there and `namespaceMap.json` maps each category to a poe.ninja page. Some categories are renamed.

## What was seen on launch day

- At 20:11 UTC the service answered 404 for `Conquerors of Wraeclast/overviewData.json`, and the Standard file had 543 bytes with every price list empty. The 404 is cached by Cloudflare for 4 hours.
- The 9 unique-item categories that `namespaceMap.json` lists were missing from that day's file.
- The public currency exchange feed of Grinding Gear Games had no market for the new league in the hour that ended at 19:00 UTC.
- Not checked: whether poe.ninja had prices for the new league that day. Nobody called it, because it asks every client for a contact.

An own service would have been empty that day too: every source is built from completed trades. The difference would have been an empty file in place of a 404, and control over when it recovers.

## What is done instead, now

Built as its own pull request (see `history.md`): the price check window says "No price data" when no price could be loaded for the league, and the price load treats an HTTP error as a failure. Trade searches do not depend on the price service.

## Sources

| Source | State on 2026-12-11 |
| --- | --- |
| poe.ninja economy endpoints | Documented as public for PoE 1 and PoE 2 at https://poe.ninja/docs/api. No service guarantee, no version. It asks for a backend that proxies and caches, and for a User-Agent that names the app and a contact. PoE 2 data is refreshed about hourly. Too much use is blocked. It says "Don't use the API to directly replicate the site." |
| Grinding Gear Games, Currency Exchange API | Public for the realm `poe2`, no registration. Hourly history, never the current hour, currency only: no unique items. |
| Grinding Gear Games, other APIs | New applications are not processed. Public Stashes is PoE 1 only. Reading undocumented endpoints is against the Terms of Use. |

Only poe.ninja covers what the app shows today.

## Design

1. **A generator**, one script in `scripts/` with tests: it reads poe.ninja's economy data for each league the trade site lists as current, joins the item names into the lines, orders the keys as the app cuts them, and writes the three files. It fails without writing when a category it knows is missing or a line has no name.
2. **A scheduled workflow**, once an hour, with no permission beyond publishing the files. It sends the User-Agent poe.ninja asks for. It keeps the last good file when a run fails and writes a file with empty lists for a league that has no data yet, so the app never gets a 404.
3. **Hosting**, one of: GitHub Pages of a separate data repository (1 GB site, 100 GB a month soft limit, "not for SaaS" in GitHub's terms), release assets (no stated bandwidth limit, a fixed download address per file), or a Cloudflare free plan in front of either. Decide after measuring the size of a full overview file, which is unknown today.
4. **The app**: a list of price hosts in `Prices.ts`, tried in order, each with an entry in the allowlist of `main/src/proxy.ts`. The own host is first, upstream's stays as the second. About 10 to 20 lines, plus tests with a failing first host.
5. **Documents**: `docs/reference/what-the-app-reads.md` and the price check page name the new host and who runs it; `THIRD_PARTY_NOTICES.md` credits poe.ninja.

## Steps

| Step | Work | Size |
| --- | --- | --- |
| 1 | The owner chooses the contact for the User-Agent, and asks poe.ninja whether a republished, reshaped copy for one app is accepted. | owner |
| 2 | Record one full day of upstream's files and of poe.ninja's answers as fixtures, with the chosen User-Agent. Measure the file sizes. | S |
| 3 | The generator and its tests: its output for the recorded poe.ninja answers must give the same prices in the app as upstream's file of the same hour. | M to L |
| 4 | The workflow and the hosting, with the files of one league first. | M |
| 5 | The host list in the app, behind the existing tests and one new interface test. | S |
| 6 | Run both hosts side by side for a week and compare before the own host becomes the first. | S |
| 7 | Documents and release notes. | S |

About 2 to 4 days of work without the week of step 6.

## What follows from running it

- **Uptime is ours**, most of all on a league's first day, when most people use the app and the source has the least data.
- **Every format change of poe.ninja is ours to follow.** It gives no version and no guarantee.
- **A public contact.** The User-Agent names the app and an address the owner chooses.
- **poe.ninja's terms.** The sentence about replicating the site neither allows nor forbids a reshaped copy for one app. Ask first (step 1). poe.ninja can block the service at any time.
- **Privacy.** The IP addresses of users reach the fork's host in place of upstream's. The documentation must say so.
- **Hosting limits.** GitHub Pages is not meant as a backend. If use grows, the files move to another host.
- **Upstream stays the fallback**, so its changes to the file format still matter.

## When to take it up

- Upstream's service stays empty or missing for a league after poe.ninja has prices for it, or
- upstream's service is shut down or changes its format away from what the app reads, or
- PoE 1 support is started ([`poe1-plan.md`](poe1-plan.md), phase 7), which needs a PoE 1 price source anyway.

## Questions for the owner before step 1

1. Which contact address goes into the User-Agent?
2. Who writes to poe.ninja, and from which address?
3. A separate repository for the data files, or this one?
