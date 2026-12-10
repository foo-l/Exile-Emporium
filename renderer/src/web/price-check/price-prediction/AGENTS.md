# renderer/src/web/price-check/price-prediction/

Rare item price prediction from poeprices.info, with a feedback form.

## Key files

- `poeprices.ts`: `requestPoeprices` (`www.poeprices.info/api`), `sendFeedback` (`POST www.poeprices.info/send_feedback`) and `getExternalLink`.
- `PricePrediction.vue`: requests a prediction whenever the item changes.

## Rules

- `../CheckedItem.vue` imports `PricePrediction`, but its tag there is commented out and nothing else renders it. The `requestPricePrediction` checkbox in `../settings-price-check.vue` has no effect.
- Requests go through `Host.proxy`; `www.poeprices.info` is in `PROXY_HOSTS` (`main/src/proxy.ts`). Predictions are cached for 300 s with `../trade/Cache.ts`.
- A price in `exalt` is converted with `usePoeninja()` rates; a currency other than `exalt`, `chaos` or `divine` throws.

## Tests

- None. No unit or e2e test covers this folder.
