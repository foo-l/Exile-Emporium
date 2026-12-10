# renderer/src/parser/

Turns the item text that the game copies (or that OCR reads) into a `ParsedItem`. Trade queries and filters are built elsewhere, in `web/price-check`.

## Key files

- `index.ts`: public entry points (`parseClipboard`, `createClipboardFromOcr`, `findItemInOcrText`, `ItemCategory`).
- `Parser.ts`: `parseClipboard()` and the ordered `parsers` list that the item's sections run through.
- `ParsedItem.ts`: the `ParsedItem` shape and rarity, influence and modifiability helpers.
- `stat-translations.ts`, `modifiers.ts`, `advanced-mod-desc.ts`: match modifier lines to stats and read the advanced item description.
- `ocr-text.ts`: finds the item tooltip in OCR text of the game window and rebuilds the text the game would have copied.
- `meta.ts`: `ItemCategory` and category groups.

## Rules

- Match game text with `CLIENT_STRINGS` (imported as `_$`) from `@/assets/data`, not English literals; the parser runs for every game language. A new string needs a key in `TranslationDict` and in dataParser's `client_string_data.py`, then regenerated data.
- Each section parser claims at most one section, and each section is claimed once; list a parser several times to read several sections (see `parseModifiers`). `{ virtual }` entries run once on the whole item. Order in `parsers` decides which parser gets a section first.
- Errors are neverthrow `err()` values holding a translation key, such as `item.parse_error`.
- The parser reads `AppConfig()`; tests get it from the mock in `specs/vitest.setup.ts`.

## Tests

- `npm test --prefix renderer -- run specs/Parser`. Item texts with their expected results are in `specs/Parser/items.ts`.
