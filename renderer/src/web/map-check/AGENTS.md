# renderer/src/web/map-check/

The map mod check shown inside the item info widget for map-like items: the user marks map mods per profile and matching mods are highlighted. It is not a widget of its own; its config is `ItemCheckWidget.maps` (type `MapCheckConfig`).

## Key files

- `MapCheck.vue`: the panel rendered by `renderer/src/web/item-check/WidgetItemCheck.vue`.
- `common.ts`: `MapCheckConfig` and the decision helpers.
- `prepare-map-stats.ts`: turns a parsed item's stats into matcher strings with rolls.
- `settings-maps.vue`: editor for the marked mods; `menuByType` in `renderer/src/web/settings/SettingsWindow.vue` shows it in the global menu and on the item-check page.

## Rules

- A decision is a 3-character string, one character per profile 1 to 3: `d` deadly, `w` warning, `g` good, `s` seen, `-` unset.
- Marked mods are saved by matcher string. A saved matcher with a `d`, `w` or `g` decision in the current profile that `STAT_BY_MATCH_STR` no longer finds is shown as outdated (`isOutdated`), so changing matcher text in the generated stat data affects saved configs.
- The editor lists mods from `STATS_ITERATOR("AreaMods")` with the `fromAreaMods`, `fromUberAreaMods` and `fromHeistAreaMods` flags of the generated stat data.
- Defaults for `MapCheckConfig` are in `initInstance` of `WidgetItemCheck.vue`; its migrations are item-check steps in `upgradeConfig`.
- Strings use `map_check.*` keys in `app_i18n.json`. User docs: `docs/features/map-check.md`.

## Tests

- No automated tests.
