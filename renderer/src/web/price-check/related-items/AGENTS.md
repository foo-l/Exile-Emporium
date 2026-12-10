# renderer/src/web/price-check/related-items/

`RelatedItems.vue`: the side panel next to the price window. It lists the checked item's group from the item drop list and the items that group leads to, with prices. `../PriceCheckWindow.vue` renders it.

## Rules

- Data comes from `usePoeninja()` (`renderer/src/web/background/Prices.ts`): `ITEM_DROP` (the downloaded `data/item-drop.json`) and `findPriceByQuery`. The component makes no requests.
- Entries are matched by the query id `NS::name` or `NS::name // variant`, built from `getDetailsId` (`../trends/getDetailsId.ts`). Changing either format breaks the match.
- Names and icons come from `ITEM_BY_REF` in `@/assets/data`.

## Tests

- None. The e2e fake host (`renderer/e2e/fake-host.ts`) serves `renderer/public/data/item-drop.json`, but no test checks this panel.
