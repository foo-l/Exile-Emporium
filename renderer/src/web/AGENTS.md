# renderer/src/web/

The Vue interface: the overlay and its widgets, settings, and one folder per feature (price check, item check, stash search, ...), plus app config, translations and host communication. Item text parsing is in `src/parser`; game data loading is in `src/assets`.

## Key files

- `Config.ts`: the `Config` shape, `defaultConfig()`, the `upgradeConfig()` migrations, and `getConfigForHost()`, which turns hotkey settings into the shortcuts the main process registers.
- `i18n.ts`: vue-i18n setup; `useI18nNs(ns)` resolves keys that start with `:` inside `ns`.
- `background/`: `Host` in `IPC.ts`, the only channel to the main process (event socket, config, uploads, proxy), and shared services for leagues, prices and trade site data.
- `App.vue`: root component; global styles and fonts.

## Rules

- A new saved setting goes into `Config` or a widget's config type, gets a default in `defaultConfig()` or the widget's `initInstance`, and gets a migration in `upgradeConfig()`. Raise `configVersion` in both the migration and `defaultConfig()`.
- Config versions from 36 on differ from upstream's (see the version 40 migration); a migration taken from upstream gets the next fork number. A config past 36 without `screenOcrEnabled` is treated as upstream's and runs the fork's steps from 37, so every fork config keeps that key.
- A setting the main process needs is passed in `getConfigForHost()`; its type is `HostConfig` in `ipc/types.ts`.
- Event names and payloads come from `IpcEvent` in `ipc/types.ts`; send and listen only through `Host` (also exported as `MainProcess`).
- New visible text uses translation keys, not literals. A missing key renders as the key itself, with no warning.
- `screenOcrEnabled` defaults to `false` in `defaultConfig()`.
- A new widget is registered in `overlay/widget-registry.ts`; a new settings page in `settings/SettingsWindow.vue`.

## Tests

- `npm test --prefix renderer -- run specs/web specs/manual-item-text.test.ts`. Interface flows: `renderer/e2e`.
