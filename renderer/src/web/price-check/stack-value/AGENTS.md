# renderer/src/web/price-check/stack-value/

`StackValue.vue`: below the listings, shows what the user's stack and one full stack are worth at the price service rate. `../CheckedItem.vue` renders it.

## Rules

- Shown only when the filters have `stackSize` and `findPriceByQuery(getDetailsId(item))` finds a price (`renderer/src/web/background/Prices.ts`, `../trends/getDetailsId.ts`). It makes no requests.
- Labels are `trade_result.you_have` and `trade_result.stack` in `renderer/public/data/en/app_i18n.json`.

## Tests

- No unit tests. The currency stack test in `renderer/e2e/price-check.e2e.ts` checks its value (`15 exalted` for a stack of 5).
