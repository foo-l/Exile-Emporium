# renderer/src/web/price-check/trends/

The price trend at the top of a price check: price, 7-day graph and trade volume from the price service. `getDetailsId.ts` also builds the price lookup key that other folders use.

## Key files

- `PriceTrend.vue`: reads `findPriceByQuery` and `autoCurrency` from `usePoeninja()`. Loads `vue3-apexcharts` on first use through `defineAsyncComponent`.
- `getDetailsId.ts`: `getDetailsId` maps a `ParsedItem` to a price query `{ ns, name, variant }`; `getCurrencyDetailsId` maps a trade site currency tag. Used by `../stack-value/`, `../related-items/` and `../trade/pathofexile-trade.ts`.

## Rules

- No requests here. `renderer/src/web/background/Prices.ts` downloads the prices from `api.exiledexchange2.dev`; the trend's link opens poe.ninja.
- `findPriceByQuery` finds `name` and `variant` by string search in the downloaded data, so `getDetailsId` must spell them exactly as the price data does.
- Keep the chart import lazy: the chart library is about a third of the bundle.

## Tests

- `npm test --prefix renderer -- run specs/web/price-check/trends`: `getDetailsId` and `getCurrencyDetailsId`, the currency keys in every language.
- `renderer/e2e/price-check.e2e.ts` covers the trend, including prices that arrive after the item is shown.
