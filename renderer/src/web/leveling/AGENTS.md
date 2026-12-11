# renderer/src/web/leveling/

The XP tracker widget (`experience-tracker`): shows the experience penalty of the player level against the current area level. The levels come from `useClientLog()` in `renderer/src/web/client-log/`; this folder computes and displays the penalty, and the widget's level input corrects the player level through `setPlayerLevel`.

## Key files

- `WidgetXpTracker.vue`: widget spec, default config (`initInstance`) and the penalty formula.
- `widget.ts`: `XpWidget` config type.
- `settings-leveling.vue`: the `readClientLog` opt-in, the log file path, `showExp` and the re-parse button (`CLIENT->MAIN::re-parse-log`).

## Rules

- `settings-leveling.vue` sits in the global menu of `menuByType` in `renderer/src/web/settings/SettingsWindow.vue`, not on a per-widget page.
- The widget needs `readClientLog`, a top-level config field that is off by default. A watch in `SettingsWindow.vue` hides the widget from the menu while it is off; update it if the widget type changes.
- Settings strings use the `leveling` namespace (`useI18nNs`) in `app_i18n.json`; the log file and opt-in labels reuse `settings.*` keys. User docs: `docs/features/xp-tracker.md`.

## Tests

- No automated tests for the widget. The level and zone parsing it reads is tested by `npm test --prefix renderer -- run specs/web/client-log.test.ts`.
