# renderer/src/web/notepad/

The notepad widget (`notepad`): free text notes on the overlay. It is multi-instance; users add notepads from the widget menu.

## Key files

- `WidgetNotepad.vue`: widget spec and the whole widget.

## Rules

- The config type `NotepadWidget` is in `renderer/src/web/overlay/widgets.ts`, not here.
- There are no default instances. `renderer/src/web/overlay/OverlayWindow.vue` creates an instance with the `uninitialized` flag, and `WidgetNotepad.vue` fills in its fields on first mount; a new field needs a value there as well as a migration for saved notepads.
- It has no settings page and no hotkeys.
- Strings use the `notepad` namespace in `app_i18n.json`; `trNameKey` names it in the widget menu.

## Tests

- `renderer/e2e/widgets.e2e.ts`: adding a notepad from the menu, its saved text, and the one second press on delete.
