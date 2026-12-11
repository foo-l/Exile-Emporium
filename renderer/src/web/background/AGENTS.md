# renderer/src/web/background/

Renderer services shared by all widgets: the connection to the main process, trade leagues, item prices and the trade site's item and stat lists. No UI lives here.

## Key files

- `IPC.ts`: `Host` (also exported as `MainProcess`). Uses main's `/events` WebSocket and its `/config`, `/uploads/` and `/proxy/` routes; also holds the app version and updater state.
- `Leagues.ts`: `useLeagues()` loads the trade leagues and reads and writes `leagueId` in the config.
- `Prices.ts`: `usePoeninja()` downloads poe.ninja-format price data from `api.exiledexchange2.dev`, holds exchange rates and formats prices.
- `TradeData.ts`: `useTradeData()` downloads the trade site's English item and stat lists; `renderer/src/assets/data` builds its trade lookups on them.

## Rules

- Each service is a `createGlobalState` singleton; get it with its `use*()` function.
- `Host.proxy` takes a URL without a scheme; main adds `https://`.
- Timed refreshes skip data nobody asked for recently: callers use `queuePricesFetch()` (prices) or `expressInterest()` (trade lists). Prices load only for non-private leagues listed by the trade site, on the `pc-ggg` realm.
- `renderer/specs/vitest.setup.ts` replaces `IPC.ts` with a hand-written `Host` mock that has no `MainProcess`; add new `Host` members used in tests there.
- `renderer/e2e/fake-host.ts` must answer every proxied URL; an unanswered request fails the e2e test.

## Tests

- `npm test --prefix renderer -- run specs/web/background specs/trade-data.test.ts`: leagues, price downloads and math, trade lists; see [renderer/specs/web/background/AGENTS.md](../../../specs/web/background/AGENTS.md).
- The real transport is exercised by `renderer/e2e/price-check.e2e.ts` and `renderer/e2e/settings.e2e.ts`.
