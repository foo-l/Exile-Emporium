# ipc/

Types and small pure functions shared by the Electron main process (`main/`) and the overlay (`renderer/`). It has no package of its own and holds no Electron, Node or Vue code.

## Key files

- `types.ts`: the `IpcEvent` union (every message on the `/events` WebSocket), `HostConfig` (settings the overlay pushes to main) and `HostState` (the `/config` response).
- `HostEnvironment.ts`: OS and GeForce NOW detection and game window title resolution, used by `main/src/windowing/GameWindow.ts`.
- `KeyToCode.ts`: key names, key codes and hotkey string helpers.
- `ClipboardReadDelay.ts`: default and bounds of the delay between the item copy chord and the one clipboard read; main and the General settings page clamp with `clampClipboardReadDelay`.
- `OcrLanguage.ts`: maps an OCR language to the Tesseract models listed in `main/ocr-languages.json`.

## Rules

- Import only from other files in `ipc/`. No `electron`, Node built-ins, npm packages, or files from `main/` or `renderer/`: this code runs in both Node and the browser.
- Both processes import these files as `@ipc/...`. The alias is in `main/tsconfig.json` (read by `tsc` and esbuild) and `main/vitest.config.mts`, and in `renderer/tsconfig.json` and `renderer/vite.config.mts`.
- Event names carry their direction: `MAIN->CLIENT::`, `CLIENT->MAIN::`, `MAIN->OVERLAY::`, `OVERLAY->MAIN::`. Main sends and receives them through `eventPipe` (`main/src/server.ts`), the renderer through `Host` (`renderer/src/web/background/IPC.ts`). `renderer/e2e/fake-host.ts` plays main in the e2e tests.
- A new `HostConfig` field must be filled in `getConfigForHost` in `renderer/src/web/Config.ts` and read in the `CLIENT->MAIN::update-host-config` handler in `main/src/main.ts`.
- No lint or format script covers `ipc/`. `npm run check-types` in main and in renderer type-check it through their imports.

## Tests

- Unit tests live in `renderer/specs`: `copy-chord`, `host-environment`, `item-copy-mode`, `ocr-language`, `wait-until`. Run one with `npm test --prefix renderer -- run specs/host-environment.test.ts`.
