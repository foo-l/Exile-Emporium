# renderer/src/web/library/

The item data widget (`library`), an alpha feature: during a session, each item logged by its hotkey is compared with the previous one and main writes the result as a CSV line. It is off unless `enableAlphas` is on and `alphas` includes `"library"`.

## Key files

- `widget.ts`: `LibraryWidget` config type, mod diffing (`diffItem`) and CSV lines (`buildCsvString`).
- `WidgetLibrary.vue`: widget spec, default config (`initInstance`), session start and end.
- `SingleItemSession.vue`: handles `MAIN->CLIENT::item-text` with target `log-item` and sends each CSV line.
- `settings-library.vue`, `ProfileSettings.vue`: hotkey, output folder and CSV column profiles.

## Rules

- In `renderer/src/web/settings/SettingsWindow.vue`, `menuByType` opens `settings-library.vue` and a watch shows or hides the widget with the alpha toggle of `renderer/src/web/settings/general.vue`.
- Sessions and lines go to main as `CLIENT->MAIN::write-data` (`session`, `log-item`); `main/src/host-files/FileWriter.ts` writes only while `libraryAlpha` is on in the host config.
- `getConfigForHost` in `renderer/src/web/Config.ts` turns `logItemKey` into a `copy-item` shortcut (target `log-item`) and passes `libraryOutputPath` to main.
- Translated strings use the `library` namespace in `app_i18n.json`. User docs: `docs/features/item-data.md`.

## Tests

- `npm test --prefix renderer -- run specs/web/library/libraryChaos.test.ts` covers the mod filter in `widget.ts`; the components have no automated tests.
