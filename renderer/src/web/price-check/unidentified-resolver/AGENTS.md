# renderer/src/web/price-check/unidentified-resolver/

`UnidentifiedResolver.vue`: for an unidentified unique whose name is unknown, lists the uniques on that base type and lets the user pick one. `../PriceCheckWindow.vue` renders it and replaces the item with the emitted `identify` value; `../CheckedItem.vue` shows nothing for such an item until then.

## Rules

- Candidates come from `ITEMS_ITERATOR` in `@/assets/data`: namespace `UNIQUE` with `unique.base` equal to the item's base `refName`. Variants are not told apart. A single candidate is selected at once.
- It emits a shallow copy of the item with a new `info` and leaves the item it received unchanged.

## Tests

- None.
