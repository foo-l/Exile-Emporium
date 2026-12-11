# renderer/src/web/item-search/

The item search widget (`item-search`): type an item, gem or unique name to see its price without copying an item in game. Its own OCR hotkey can also read heist gem names from the screen.

## Key files

- `WidgetItemSearch.vue`: widget spec, default config (`initInstance`), name search and heist gem matching.
- `widget.ts`: `ItemSearchWidget` config type.
- `settings-item-search.vue`: the heist gem OCR hotkey (`ocrGemsKey`), and a note while `screenOcrEnabled` is off that it needs that setting; `menuByType` in `renderer/src/web/settings/SettingsWindow.vue` opens it.

## Rules

- `ocrGemsKey` becomes an `ocr-text` shortcut (target `heist-gems`) in `getConfigForHost` only while `screenOcrEnabled` is on; main checks the setting again on each press, captures the game window and answers with `MAIN->CLIENT::ocr-text`. Do not add other `ocr-text` targets: the root AGENTS.md allows no separate text-capture action.
- Names come from the generated item data in `renderer/src/assets/data` (`ITEM_BY_TRANSLATED`, `GEM_NS_NAMES` and similar); heist gem quality prefixes come from `CLIENT_STRINGS`.
- Prices come from `usePoeninja()` in `renderer/src/web/background/Prices.ts`; `selectItem` calls `queuePricesFetch()` before reading them.
- Strings use the `item_search` namespace (`useI18nNs`) in `app_i18n.json`.

## Tests

- `renderer/specs/web/config/host-config.test.ts`: when `ocrGemsKey` is sent to main. `main/specs/shortcuts-item-hotkey.test.ts`: what a heist gem press reads. `renderer/e2e/settings.e2e.ts`: the settings note. `renderer/e2e/widgets.e2e.ts`: the name search, the price of a picked item and its price check.
