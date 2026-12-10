# renderer/src/web/ui/

Shared presentational components: toggles, checkboxes, radios, tabs, popovers, the title bar, item images and price displays. Callers import them by path; nothing registers them globally.

## Rules

- Components take text through props and slots. None of them reads `AppConfig()` or calls `useI18n`; the caller translates.
- Keep feature logic in the feature folder. The exceptions are `ItemSumPrice.vue` (prices from `usePoeninja()` in `background/Prices.ts`), `ItemQuickPrice.vue` (price rounding from `background/Prices.ts`, item sizes from `@/assets/data`) and `StatRollSlider.vue` (roll math from `price-check/filters/util`).
- `UiItemImg.vue` shows `renderer/public/images/404.png` when an icon is empty or `%NOT_FOUND%`.

## Tests

- No unit tests. `renderer/e2e` reaches some of them through the price check and settings windows.
