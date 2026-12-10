# main/src/shortcuts/

Global hotkeys and what they do in the game: copying the item under the cursor, reading it from the clipboard, typing in chat, stash search, heist gem OCR, and the item OCR fallback when the clipboard read fails.

## Key files

- `Shortcuts.ts`: registers the `ShortcutAction` list from `HostConfig` with `globalShortcut` while the game window is active, and runs each action.
- `HostClipboard.ts`: polls the clipboard for item text after the copy chord and restores the previous clipboard when that option is on.
- `CopyInput.ts`: presses the item copy chord; `ipc/CopyChord.ts` picks the modifiers.
- `text-box.ts`: `typeInChat` and `stashSearch`, which paste through the clipboard.
- `guardHookListener.ts`: wrapper for `uIOhook` listeners.

## Rules

- Wrap every `uIOhook` listener with `guardHookListener`: uiohook-napi aborts the process when a listener throws.
- Send keys through the `GameInputPort` (`this.gameInput`, or the `input` argument), not `uIOhook.keyTap`, so tests can pass a fake.
- Hotkeys the game reserves (`allShortcuts` in `updateActions`) are never registered; the advanced copy chord stays in that set.
- Item OCR (`captureAndSendItemText`) runs only in the `.catch` of a failed `copy-item` read for the `price-check` target and only when `screenOcrEnabled`. Otherwise send `ocrSuggestion` with the detected `HostEnvironment`.
- `HostClipboard` accepts clipboard text as an item only when it starts with one of the `LANGUAGE_DETECTOR` lines; a new game language needs its lines there.
- macOS pastes and selects with Meta where other platforms use Ctrl, and Linux has clipboard and chat-focus workarounds; keep each platform branch when changing these flows.

## Tests

- `renderer/specs`: `host-clipboard`, `copy-input-adapter`, `text-box`, `hook-listener-guard`. Run one with `npm test --prefix renderer -- run specs/host-clipboard.test.ts`. `Shortcuts.ts` has no unit test.
