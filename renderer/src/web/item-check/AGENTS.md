# renderer/src/web/item-check/

The item info widget (`item-check`), opened by its hotkey for the hovered item: item details, links to external sites, stash searches and, for map-like items, the map mod check from `renderer/src/web/map-check/`. Price checks are in `renderer/src/web/price-check/`.

## Key files

- `WidgetItemCheck.vue`: widget spec and default config (`initInstance`); shows on `MAIN->CLIENT::item-text` with target `item-check`.
- `hotkeyable-actions.ts`: external links and stash searches, used by the buttons in `ItemInfo.vue` and by their own hotkeys through `registerActions`.
- `widget.ts`: `ItemCheckWidget` config type; `maps` holds the map check config.
- `settings-item-check.vue`: hotkeys for the actions.

## Rules

- `menuByType` in `renderer/src/web/settings/SettingsWindow.vue` gives this widget this page and the map check page. Its own hotkey (`hotkey`) is edited in `renderer/src/web/settings/hotkeys.vue`.
- A new hotkeyed action touches, as `filterBladeKey` did: `widget.ts`, the default in `initInstance`, an `upgradeConfig` step and a `getConfigForHost` shortcut in `renderer/src/web/Config.ts`, the target list in `registerActions`, and an input in `settings-item-check.vue`.
- `POEDB_LANGS` needs an entry for every app language.
- Strings use `item.*` keys in `app_i18n.json`. User docs: `docs/features/item-info.md`.

## Tests

- `npm test --prefix renderer -- run specs/web/item-check.test.ts` covers `encodePoe2dbUri` only; the widget has no automated tests.
