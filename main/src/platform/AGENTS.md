# main/src/platform/

Interfaces (ports) between main-process logic and the OS: game input, the game window and the item text source. The implementations live in other folders.

## Key files

- `GameServices.ts`: `GameInputPort` (implemented by `uIOhook`), `GameWindowPort` (`windowing/GameWindow.ts`) and `ItemTextSource` (`shortcuts/HostClipboard.ts`).

## Rules

- Types only: use `import type`, never runtime imports of Electron or native modules.
- Code that sends keys or reads item text takes these ports, with `uIOhook` and `HostClipboard` as defaults, so renderer specs can pass fakes. `Shortcuts.create` accepts `input` and `itemTextSource` overrides.
- A new port method must be added to its implementation and to the fakes in `main/specs` that use the port.
- `ItemTextSource.readItemText` gets the copy chord as a callback and calls it after it has prepared the clipboard; it calls it at most once per read.

## Tests

- No tests of its own. `npm run check-types --prefix main` checks the implementations against the ports.
