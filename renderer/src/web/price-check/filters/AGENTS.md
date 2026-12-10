# renderer/src/web/price-check/filters/

Turns a `ParsedItem` into filter presets (item filters plus stat filters) and renders them for editing. It does not build the trade site request; `../trade/pathofexile-trade.ts` does.

## Key files

- `create-presets.ts`: entry point `createPresets`, called by `../CheckedItem.vue`. Chooses the exact, pseudo, base item or unique presets.
- `create-item-filters.ts`: item filters (name or base type, category, item level, quality, sockets, stack size, trade options).
- `create-stat-filters.ts`: stat filters from the item's modifiers; runs the `pseudo/` rules.
- `interfaces.ts`: `ItemFilters`, `StatFilter`, `FilterPreset` and `INTERNAL_TRADE_IDS`.
- `FiltersBlock.vue`: the filter panel; it also renders the item editor.

## Rules

- A new `ItemFilters` field is created in `create-item-filters.ts`, gets a control in `FiltersBlock.vue` if the user can change it, and is turned into query fields in `createTradeRequest` in `../trade/pathofexile-trade.ts`. The bulk request in `../trade/pathofexile-bulk.ts` reads only `stackSize`, `trade.listingType` and `trade.league`.
- `INTERNAL_TRADE_IDS` are app-only `item.*` ids. `createTradeRequest` maps them to trade query filters and drops them from the stat list. Append new ids: code reads entries 12 to 15 by index.
- Preset ids and `StatFilter.hidden` values are translation keys, shown with `t()` (mostly `filters.*` in `renderer/public/data/en/app_i18n.json`).
- `util.ts` (roll rounding) is also imported by `renderer/src/web/map-check` and `renderer/src/web/ui/StatRollSlider.vue`.

## Tests

- `renderer/specs/web/price-check/filters/`, including `pseudo/`. `renderer/specs/Parser/ocr-text.test.ts` and `renderer/specs/Parser/skillGem.test.ts` also call `createPresets` and `createFilters`. Run `npm test --prefix renderer -- run specs/web/price-check/filters specs/Parser/ocr-text.test.ts specs/Parser/skillGem.test.ts`.
