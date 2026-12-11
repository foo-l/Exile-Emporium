# main/src/shortcuts/

Global hotkeys and what they do in the game: copying the item under the cursor, reading it from the clipboard, typing in chat, stash search, heist gem OCR, and the item OCR fallback on the press after a failed copy.

## Key files

- `Shortcuts.ts`: registers the `ShortcutAction` list from `HostConfig` with `globalShortcut` while the game window is active, and runs each action.
- `NextPressScreenRead.ts`: decides what each price-check press reads: the clipboard, the screen, or nothing while a screen read runs.
- `HostClipboard.ts`: empties the clipboard, has the copy chord pressed, waits the clipboard read delay and reads the clipboard once for item text; `throttleClipboardInput` throttles chat and stash search paste.
- `CopyInput.ts`: presses the item copy chord; `ipc/CopyChord.ts` picks the modifiers.
- `text-box.ts`: `typeInChat` and `stashSearch`, which paste through the clipboard.
- `guardHookListener.ts`: wrapper for `uIOhook` listeners.

## Rules

- Wrap every `uIOhook` listener with `guardHookListener`: uiohook-napi aborts the process when a listener throws.
- Send keys through the `GameInputPort` (`this.gameInput`, or the `input` argument), not `uIOhook.keyTap`, so tests can pass a fake.
- Hotkeys the game reserves (`allShortcuts` in `updateActions`) are never registered; the advanced copy chord stays in that set.
- One press reads the clipboard or the screen, never both, and the clipboard at most once (GGG developer policy). `HostClipboard` writes an empty text (a marker on Linux) before the copy chord instead of reading the old text, and never saves or restores the user's clipboard: saving it would be a read. After a failed `price-check` copy with `screenOcrEnabled`, send `ocrNotice: "press-again"`; the next press within 15 s runs `captureAndSendItemText` without the copy chord. With OCR off, send `ocrSuggestion` with the detected `HostEnvironment`.
- The heist gem press (`ocr-text`) captures the screen only with `screenOcrEnabled`, checked at press time; the renderer also sends that hotkey only then.
- `HostClipboard` accepts clipboard text as an item only when it starts with one of the `LANGUAGE_DETECTOR` lines; a new game language needs its lines there.
- macOS pastes and selects with Meta where other platforms use Ctrl, and Linux has clipboard and chat-focus workarounds; keep each platform branch when changing these flows.

## Tests

- `main/specs`: `shortcuts-item-hotkey`, `host-clipboard`, `next-press-screen-read`, `copy-input-adapter`, `text-box`, `hook-listener-guard`. Run one with `npx vitest run specs/host-clipboard.test.ts` in `main`.
- `shortcuts-item-hotkey` drives `Shortcuts.ts` through its ports and passes a fake OCR worker as `ports.ocr` to `Shortcuts.create`; it covers what each `copy-item` press reads, when hotkeys are registered, reserved and duplicate hotkeys, and the heist gem press.
