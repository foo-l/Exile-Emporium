# renderer/src/web/stash-search/

The stash search widget (`stash-search`): buttons, and optional hotkeys, that paste saved text into the game's stash search box. It is multi-instance; two instances ship by default.

## Key files

- `WidgetStashSearch.vue`: widget spec, the default instances (`defaultInstances`), first-mount setup of new instances, and the buttons.
- `widget.ts`: `StashSearchWidget` config type.
- `stash-search-editor.vue`: per-instance settings page (title, entries, hotkeys) opened by `menuByType` in `renderer/src/web/settings/SettingsWindow.vue`; it receives the instance as `configWidget`.

## Rules

- A button sends `CLIENT->MAIN::user-action` with `action: "stash-search"`; main pastes the text after Ctrl+F (`stashSearch` in `main/src/shortcuts/text-box.ts`).
- `getConfigForHost` in `renderer/src/web/Config.ts` turns entry hotkeys into `stash-search` shortcuts only while `enableHotkeys` is on; toggling it calls `pushHostConfig()`.
- A new config field needs values in `defaultInstances` and in the `uninitialized` branch, as well as a migration for saved instances.
- Strings use `stash_search.*` keys in `app_i18n.json`. User docs: `docs/features/stash-search.md`.

## Tests

- `renderer/e2e/widgets.e2e.ts`: a click on an entry, the settings page, and the hotkeys while "Keys" is on and off.
