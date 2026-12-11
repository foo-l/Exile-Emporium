# renderer/src/web/overlay/

The overlay window and its widget manager: which widgets exist, where they sit, and when they show. Feature widgets live in their own folders under `web/`; this folder holds the frame, the menu and a few small built-in widgets.

## Key files

- `OverlayWindow.vue`: renders `AppConfig().widgets`, provides the `WidgetManager` as `"wm"`, and reacts to focus, visibility and game log events from the main process.
- `widget-registry.ts`: the list of widget components; `defaultConfig()` builds the first widget list from it.
- `widgets.ts`: `Widget`, `WidgetSpec`, `WellKnownFlag` (the `wmFlags` the manager knows), and config types of widgets that have no `widget.ts` of their own.
- `interfaces.ts`: `WidgetManager`; re-exports `widgets.ts`.
- `Widget.vue`: shared frame for movable widgets (anchor, drag, hide, remove).
- `WidgetMenu.vue`: the widget menu; it creates widgets and dispatches pasted item text built by `manual-item-text.ts`.

## Rules

- A widget component declares a `widget` option that `satisfies WidgetSpec` and is pushed onto `registry.widgets`; the overlay renders only registered `wmType`s.
- `instances: "single"` widgets provide `initInstance()`. `"multi"` widgets are created from the menu with the `uninitialized` flag and set their own defaults when they see it.
- `wmType` is saved in the user's config; renaming one needs a migration in `Config.ts`.
- Widgets get the manager with `inject<WidgetManager>("wm")`.
- Only one `exclusive` widget (settings, price check, item check) shows at a time and hides the others; `saveConfig()` skips saving while one is shown.

## Tests

- `renderer/specs/manual-item-text.test.ts`. `renderer/e2e` drives the overlay through the price check, settings and widget menu; `renderer/e2e/widgets.e2e.ts` shows and hides widgets from the menu and covers the image strip and the delve grid.
