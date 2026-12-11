# renderer/src/web/price-check/trade/

Talks to the official trade site API and shows the results: item search with paged fetch, bulk exchange for currency-like items, links to the trade site, and the rate limit state. It does not build filters; it reads `ItemFilters` and `StatFilter[]` from `../filters/`.

## Key files

- `pathofexile-trade.ts`: `createTradeRequest` (filters to search query), `requestTradeResultList` (`POST /api/trade2/search/{league}`), `requestResults` (`GET /api/trade2/fetch/{ids}`), listing parsing, `CATEGORY_TO_TRADE_ID`.
- `pathofexile-bulk.ts`: bulk exchange request (`POST /api/trade2/exchange/{league}`).
- `trade-api.ts`, `bulk-api.ts`: composables behind `TradeListing.vue` and `TradeBulk.vue`.
- `common.ts`: `RATE_LIMIT_RULES`, `adjustRateLimits`, `preventQueueCreation`, and `apiToSatisfySearch` (item search or bulk exchange). `RateLimiter.ts` and `Cache.ts` support it.

## Rules

- Every trade site request waits on `RateLimiter.waitMulti` with its `RATE_LIMIT_RULES` set, then passes the response headers to `adjustRateLimits`, which also holds every slot of a limiter until an active restriction (third field of `X-Rate-Limit-<rule>-State`) or `Retry-After` ends. It skips a missing or malformed limit (logged once) and keeps the current limiters when no limit is usable. Search and exchange call `preventQueueCreation` first; the search reserves one fetch too. A new endpoint follows the same pattern.
- The host comes from `getTradeEndpoint()` (`poeWebApi()` in `renderer/src/web/Config.ts`, chosen by language, realm and preferred trade site). A new host must also be added to `PROXY_HOSTS` in `main/src/proxy.ts`.
- `trade-api.ts` fetches result ids 10 at a time, up to `API_FETCH_LIMIT`. Search, fetch and exchange responses are cached for up to 300 s in `Cache.ts`.
- A searchable `ItemCategory` needs its trade site id in `CATEGORY_TO_TRADE_ID`.
- `createTradeRequest` turns the app-only `item.*` ids of `INTERNAL_TRADE_IDS` into query filters, then removes them from the stats. An id it does not handle is dropped without error.

## Tests

- `renderer/specs/web/price-check/trade/pathofexile-trade.test.ts` (tooltips and `createTradeRequest`) and `renderer/specs/web/useTradeApi.test.ts` (paging and grouping, with the request functions mocked): `npm test --prefix renderer -- run specs/web/price-check/trade specs/web/useTradeApi.test.ts`. `renderer/specs/Parser/ocr-text.test.ts` also calls `createTradeRequest`.
- `trade-requests.test.ts` in the same folder sends search and fetch requests through the mocked `Host.proxy` with fake timers. Its two `it.fails` cases are known bugs in `requestResults`.
- `rate-limiter.test.ts`, `cache.test.ts` and `rate-limit-headers.test.ts` in the same folder cover `RateLimiter.ts`, `Cache.ts` and `common.ts` with fake timers.
- `pathofexile-bulk.test.ts` and `bulk-api.test.ts` in the same folder cover bulk exchange and its lazy currency tabs the same way. The `it.fails` case in `bulk-api.test.ts` is a known bug.
- `renderer/e2e/price-check.e2e.ts` checks the search, fetch and exchange requests against `renderer/e2e/fake-host.ts`.
