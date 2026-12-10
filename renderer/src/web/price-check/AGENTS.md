# renderer/src/web/price-check/

The price-check widget: it receives item text from main, parses it, and shows filters, trade site listings and price service data for the item. Parsing lives in `renderer/src/parser`; price and trade data loading lives in `renderer/src/web/background`.

## Key files

- `PriceCheckWindow.vue`: the widget. Handles `MAIN->CLIENT::item-text` (OCR hints and notices, OCR draft review, parse errors) and the built-in browser. Its `widget.initInstance` holds the default settings.
- `CheckedItem.vue`: builds the filter presets for a parsed item and picks the item search (`trade`) or bulk exchange (`bulk`) view.
- `settings-price-check.vue`: the widget's settings page, listed in `renderer/src/web/settings/SettingsWindow.vue`.

## Rules

- A new widget setting needs a field in `PriceCheckWidget` (`renderer/src/web/overlay/widgets.ts`), a default in `initInstance`, a control in `settings-price-check.vue`, and the migration described in [../AGENTS.md](../AGENTS.md).
- OCR: main sends `ocrSuggestion` (show the enable hint), `ocrNotice` (`press-again` or `reading`) or `ocrDraft` (show recognized text for review). The widget never starts OCR; reviewed text goes through `createClipboardFromOcr` from `@/parser` before parsing.

## Tests

- Unit tests: `renderer/specs/web/price-check/`, `renderer/specs/web/useTradeApi.test.ts`, and `renderer/specs/Parser/augment.test.ts` for the item editor. Run `npm test --prefix renderer -- run specs/web/price-check specs/web/useTradeApi.test.ts specs/Parser/augment.test.ts`.
- e2e: `renderer/e2e/price-check.e2e.ts` (search, bulk exchange, price trend, OCR review, parse errors). Run `npm run build --prefix renderer`, then `npm run test:e2e --prefix renderer -- price-check`.
