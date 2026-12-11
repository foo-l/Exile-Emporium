# main/src/windowing/

Finding and tracking the game window, and the transparent overlay window on top of it.

## Key files

- `GameWindow.ts`: implements `GameWindowPort`. Resolves the game window title, attaches through `electron-overlay-window`, captures screenshots for OCR, and detects the host environment.
- `OverlayWindow.ts`: the overlay `BrowserWindow`. Loads the app page with the session token, switches focus between game and overlay, and handles the overlay key, Escape and Ctrl+W.
- `OverlayVisibility.ts`: hides the overlay while Alt is held.
- `WidgetAreaTracker.ts`: closes or focuses a widget as the mouse leaves or enters its area, with per-platform screen coordinate conversion.

## Rules

- Title matching and GeForce NOW detection are pure functions in `ipc/HostEnvironment.ts`; change them there.
- `desktopCapturer.getSources` is called only through `listOtherWindows`, which drops the app's own windows by the native id in `BrowserWindow#getMediaSourceId()`, never by title.
- Window enumeration for detection must not prompt: on macOS check `systemPreferences.getMediaAccessStatus("screen") === "granted"` before `desktopCapturer.getSources`; on Wayland enumerate only when OCR is enabled and never poll, since each enumeration opens the portal picker. `captureScreenshot` does not check, so call it only from OCR actions.
- `OverlayController.attachByTitle` takes one exact title per process. When detection finds no game window (`fallback`), `GameWindow` re-detects every 5 seconds instead of attaching to a guessed title; on Wayland, and when detection cannot run, it attaches to the default title.
- Wrap `uIOhook` listeners with `shortcuts/guardHookListener.ts`. A listener that is removed later must be the same wrapped function, kept in a field as in `WidgetAreaTracker`.

## Tests

- `main/specs/game-window.test.ts` covers `GameWindow.ts` with Electron and `electron-overlay-window` mocked, including that detection never lists windows without permission or polls on Wayland (`npx vitest run specs/game-window.test.ts` in `main`).
- `renderer/specs/host-environment.test.ts` covers title resolution (`npm test --prefix renderer -- run specs/host-environment.test.ts`). The other files, and window behaviour on a real system, need a manual check in the running app.
