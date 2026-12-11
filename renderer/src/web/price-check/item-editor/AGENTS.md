# renderer/src/web/price-check/item-editor/

The item editor in the filter panel: the user puts augments (runes, soul cores and others) into a weapon's or armour's sockets, or applies a catalyst to a ring, amulet or jewel, and the search uses the edited item.

## Key files

- `ItemEditorV2.vue`: picks `AugmentEditor.vue` or `QualityEditor.vue` from `getItemEditorType`. Rendered by `../filters/FiltersBlock.vue` and `renderer/src/web/overlay/DevWidget.vue`.
- `augment.ts`: `useAugment` swaps one augment and recomputes the item's stats and properties; `reapplySavedAugments`.
- `item-editor.ts`: `getItemEditorType`, `applyCatalyst` and the `AugmentSaveType` enum.

## Rules

- Editors change the `ParsedItem` in place. `../CheckedItem.vue` watches the item deeply and rebuilds the filter presets.
- `renderer/src/parser/Parser.ts` calls `useAugment` (through `applySavedAugments`) while parsing, so a change to it also changes parse results.
- Saved augments live in the widget's `savedAugments` setting. The keys `AugmentEditor.vue` writes (`getSaveType`) must match the keys `getSavedAugments` reads in `renderer/src/parser/augment-builder.ts`.

## Tests

- `renderer/specs/Parser/augment.test.ts` covers `augment.ts` and saved augments; `renderer/specs/web/price-check/item-editor/item-editor.test.ts` covers `getItemEditorType` and `applyCatalyst`; `renderer/specs/Parser/calc-base.test.ts` covers the armour recalculation. No tests cover the components.
- Run them: `npm test --prefix renderer -- run specs/Parser/augment.test.ts specs/Parser/calc-base.test.ts specs/web/price-check/item-editor`.
