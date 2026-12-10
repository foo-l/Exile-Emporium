# renderer/src/web/price-check/fallback/

`ReloadTradeData.vue`: the button shown when an item or a modifier is not recognized. It reloads the trade site's item and stat lists, then lets the user check the item again. `../PriceCheckWindow.vue` (parse errors) and `../filters/UnknownModifier.vue` render it.

## Rules

- It loads through `useTradeData().load(true)` (`renderer/src/web/background/TradeData.ts`), which requests `www.pathofexile.com/api/trade2/data/items` and `/data/stats`. `true` skips the update interval and the recent-use check.
- "Retry Item" re-sends the stored item text with `Host.selfDispatch` as a `MAIN->CLIENT::item-text` event for the `price-check` target. It does not ask main to copy the item again.

## Tests

- No tests for the component. `renderer/specs/trade-data.test.ts` covers the start-up load through `TradeData.ts`: `npm test --prefix renderer -- run specs/trade-data.test.ts`.
