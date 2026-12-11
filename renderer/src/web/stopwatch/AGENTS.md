# renderer/src/web/stopwatch/

The stopwatch widget (widget type `timer`): a start, stop and reset timer with optional hotkeys. It is multi-instance; users add stopwatches from the widget menu.

## Key files

- `WidgetTimer.vue`: widget spec, first-mount setup and the timer.
- `settings-stopwatch.vue`: per-instance start/stop and reset hotkeys, opened by `menuByType("timer")` in `renderer/src/web/settings/SettingsWindow.vue`.

## Rules

- The config type `StopwatchWidget` is in `renderer/src/web/overlay/widgets.ts`, not here.
- `getConfigForHost` in `renderer/src/web/Config.ts` turns the hotkeys into `trigger-event` shortcuts with targets `stopwatch-start-stop:<wmId>` and `stopwatch-reset:<wmId>`; the widget matches the same targets on `MAIN->CLIENT::widget-action`. Change both together.
- There are no default instances; a new field needs a value in the `uninitialized` branch as well as a migration for saved stopwatches.
- Strings use `stopwatch.*` keys in `app_i18n.json`. User docs: `docs/features/widgets.md`.

## Tests

- `renderer/e2e/widgets.e2e.ts`: start, pause and reset with the buttons, and start and stop with the hotkey.
