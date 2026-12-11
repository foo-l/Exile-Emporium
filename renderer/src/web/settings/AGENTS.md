# renderer/src/web/settings/

The settings window (the `settings` widget) and the app-wide settings pages. Pages for one feature (price check, maps, stash search, ...) live in that feature's folder and are listed here.

## Key files

- `SettingsWindow.vue`: the window; `menuByType()` decides which pages appear, for the whole app or for one widget.
- `utils.ts`: `configProp()` for page props, `configModelValue()` for `v-model` on config fields, and widget enable and disable helpers.
- `HotkeyInput.vue`: records a key combination with `@ipc/KeyToCode`.

## Rules

- A page is a component whose `name` is its translation key (shown in the menu), with props from `configProp()` and an entry in `menuByType()`.
- Pages edit `props.config`, a copy made when the window opens; a widget's page also gets `configWidget`. Save applies the copy with `updateConfig`, `saveConfig` and `pushHostConfig`; Cancel drops it. A write to `AppConfig()` from a page bypasses Cancel.
- The experimental OCR checkbox in `general.vue` is the only control that turns `screenOcrEnabled` on.

## Tests

- No unit tests. `renderer/e2e/settings.e2e.ts` covers save, cancel, the OCR, clipboard read delay and chat options, league and price check settings, and a broken saved config.
