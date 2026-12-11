# renderer/specs/web/background/

Tests of `src/web/background`: the league list (`leagues.test.ts`), poe.ninja price downloads, lookups and currency math (`poeninja.test.ts`), the pure price helpers (`prices.test.ts`), and the trade site's item and stat lists behind "Reload fallback data" (`trade-data.test.ts`, which needs only `Host.proxy`).

## Rules

- `leagues.test.ts` and `poeninja.test.ts` load the real `Config.ts` (`vi.unmock`): `Leagues.ts` calls `poeWebApi()`, which the shared mock lacks. Each test resets the modules and imports the widget registry, `Config.ts`, then the service, as `config-upgrade.test.ts` does. The first import takes about 10 s, so a `beforeAll` does it.
- `Config.ts` imports `RelatedItems.vue`, which starts `Prices.ts`. Answer or hold its requests in `Host.proxy`; restore `Host.proxy` with `mockReset()` after each test.
- `poeninja.test.ts` fakes only `setInterval` and `Date`; real `setTimeout` lets pending promises settle.
- The two-league list in `leagues.test.ts` was recorded from the live trade site on 2026-12-11. The four-league list is not recorded.
