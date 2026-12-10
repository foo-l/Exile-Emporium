# Technical assessment

Frozen at fork `master` `27f5a6df` (2026-12-10). Not maintained; paths and line numbers refer to the baseline commit named below (`19537de1`). Open items are in [`maintainers/roadmap.md`](../roadmap.md), Backlog.

Date: 2026-12-10. Baseline: fork `master` at `19537de1`. Upstream references: `Kvan7/Exiled-Exchange-2` (`upstream/master`, `upstream/dev`) and `SnosMe/awakened-poe-trade`, both read-only.

This document has two parts.

- **Part A** is what was checked by running something: a test, a build, a script, or the app itself. Each finding says how it was checked and which fork PR addresses it.
- **Part B** (appendices 1 to 3) is three source-reading reviews of `master`. Nothing in Part B was executed unless Part A says so. Treat its entries as leads to confirm, with file and line given for each.

The audit of all open upstream pull requests and issues is in [`upstream-audit-2026-12-10.md`](upstream-audit-2026-12-10.md).

## Part A. Verified findings

### A1. Review of the fork's own features against the product requirements

The fork-only code was written in earlier AI-assisted sessions and merged with passing checks. It was re-read and exercised here without relying on its tests. Requirement numbers refer to `PROJECT_STATUS.md`.

| Req. | Requirement | Finding | How it was checked |
| --- | --- | --- | --- |
| 3 | OCR off by default, user-disableable | Holds. `screenOcrEnabled: false` in the default config and after migration. | Source |
| 4 | Same hotkey, clipboard first, OCR only after failure and opt-in | Holds in `Shortcuts.ts`: OCR runs only in the clipboard-failure branch, only for the price-check target, only when enabled. No separate action exists. | Source |
| 4 | OCR result usable for a price check | **Did not work.** See A2. Fixed in fork PR 54. | Test, script |
| 5 | Hint after a failed copy, with OS and GeForce NOW guidance, no capture prompt from detection | Holds on macOS: enumeration is skipped unless Screen Recording is already granted. On Linux Wayland with OCR on, start-up detection calls `desktopCapturer.getSources`; whether that opens the portal picker is unverified. | Source |
| 6 | Multilingual OCR including Italian | Ten models are bundled and checksum-verified at build. **Italian cannot produce a price check**: the game has no Italian client, and the fork has no Italian item data, so recognized text is never matched. The model is recognition-only, as the docs state. | `npm run verify:ocr-models`, source |
| 6 | OCR strings localized | The OCR interface strings exist in English only; other languages fall back to English. | `grep` over `app_i18n.json` |
| 13 | Load only the resolved model plus English | Holds: `resolveOcrModelSet` returns `[model, "eng"]`, or `["eng"]` alone. | Source, existing unit test |
| 14 | Auto-target PoE 1, PoE 2, GeForce NOW windows | **Wrong target.** See A3. Fixed in fork PR 57. Detection also runs once per process: a window that appears after start-up is found only if its title equals the default (appendix 1, B-13). Not fixed. | Running app |
| 1 | Same features on all three platforms | Not verifiable here. Only macOS arm64 was available. No Windows or Linux run exists for any fork feature. | n/a |
| 7 | GeForce NOW path | No live session has been run. Window titles, capture, hotkey delivery, and recognition quality on a stream are all unknown. | n/a |
| 10, 15 | CI, branch protection, releases | GitHub Actions is disabled on the fork by GitHub (workflow dispatch returns HTTP 422 while the repository setting reads enabled). No check has run on any commit since. Branch protection is configured but cannot be satisfied. The fork has no release. | GitHub API |

### A2. The OCR fallback returned no modifiers

Measured on `master` with tooltip-format text for a rare bow passed through `createClipboardFromOcr` and `parseClipboard`:

- Base type and weapon properties parsed. **Modifiers: 0. Stats: 0.**
- With text from the whole window (what the main process actually sends): `item.unknown`.

Causes:

1. The main process recognizes the entire window frame. Nothing isolates the tooltip.
2. `createClipboardFromOcr` took line 1 as the name and line 2 as the base type, and put every other line into one section. One parser consumes one section, so the first match took everything.
3. `parseModifiers` accepts a section only if it has a `{ Prefix Modifier ... }` header, an enchant or rune tag, or a granted-skill line. On-screen text has none.
4. The user had to type an item class. The parser never reads its value.
5. The existing test passed clipboard-format text, headers and separators intact, and asserted the rarity only.

The second source-reading review reached the same conclusion independently (appendix 2, B1 and B2).

Fork PR 54 replaces the conversion: the item is located through the item database, the rarity is inferred, lines are split into sections, wrapped modifiers are rejoined, and a fallback parser handles modifier sections without headers. The same fallback fixes text copied without the advanced description (the `plain` copy mode), which had the same defect.

Evidence for the fix: 11 new tests; a synthetic 1920x1080 screenshot (tooltip plus unrelated interface text) recognized by the bundled Tesseract build in 704 ms and parsed to the right base type, rarity, and 5 of 5 modifiers. **No real game frame has been tried.** Recognition quality over the game's own font, tooltip background, and stream compression is unknown, and there is still no cropping or preprocessing.

### A3. A browser tab was detected as the game

Running build, macOS arm64, no game open. Log: `info [GameWindow] Auto-detected Path of Exile 2`. The matched window was a browser tab titled `The Only Path Of Exile 2 Video You Need To See - YouTube`. The overlay and screen capture would have targeted the browser. With the game also open, the tab makes detection report `ambiguous`.

Fork PR 57 requires the game's name to be the whole title unless a GeForce NOW marker is present. After the change, same tab open: `No supported game window was detected; using the Path of Exile 2 default.`

### A4. First run on macOS did not start the app

`main.ts` awaited the Accessibility prompt and then called `app.on("ready")`. A minimal script on Electron 45.6.1 confirmed that a `ready` listener added after a 2 s await never fires, while `app.whenReady()` resolves. On a first run the user grants access and nothing appears. The late listener is inherited from upstream; the fork's dialog lengthened the wait and its macOS setup page says the app continues.

Fork PR 55 switches to `app.whenReady()`. Not checked on a packaged build with the permission revoked.

### A5. The local server accepted any client

Inherited from upstream and unchanged in the fork. The WebSocket carried no origin check; events on it can enable key logging, read an arbitrary file through the client-log reader, and send input to the focused window. File routes allowed path traversal for raw clients, and requests for missing files were never answered.

Fork PR 56 refuses cross-origin WebSocket handshakes, confines file reads to their directory, and answers 404. Checked on a running build: own page connects, foreign origin refused, traversal and missing files return 404. At that point clients that send no `Origin` (local programs, and network hosts under `--listen=0.0.0.0`) were still accepted, and the upload and proxy routes had no origin check.

Fork PR 87 adds a key made at every start. The overlay and the tray link carry it in the address of the page; the server answers with an `HttpOnly`, `SameSite=Strict` cookie and redirects to the address without the key. The WebSocket, `/config`, `/uploads` and `/proxy` ask for the cookie and for the same origin; the page itself answers 403 with a short explanation; scripts and images stay open. The proxy no longer forwards the page's `Cookie` header. Checked on a running build on macOS: without the key all of these are refused, the overlay page loads its settings and connects. Not done: a check of the `Host` header (the cookie already stops a foreign name that points at 127.0.0.1), and a way to open the page from another device.

### A6. Fork state against upstream

- The fork was 40 commits behind `upstream/dev`; that branch fixes 20 of the open upstream issues. Fork PR 48 merges it. Conflicts were resolved by hand; the notable one is the config version (the fork had used 36 to 39, upstream uses 36 for a different migration; the merged value is 40).
- `npm audit`: fork PR 47 applies the non-breaking fixes. Left: 22 in `main` (need major upgrades of electron-builder, eslint, tar), 0 in `renderer`, 3 in `docs`.
- Dependabot has 59 open PRs. None can be validated while Actions is disabled.

### A7. Local validation of the open fork PRs

All on macOS arm64. `main`: `check-types`, `lint`, `build`, `verify:ocr-models`. `renderer`: `lint`, `build`, `vitest`. An unsigned macOS package was built from the sync branch and contained all ten models. No Windows or Linux build was produced. No GitHub check ran.

| Fork PR | Content | Renderer tests |
| --- | --- | --- |
| 46 | Fork docs, templates, security policy, workflow hardening | n/a |
| 47 | Non-breaking dependency fixes | pass |
| 48 | Sync with `upstream/dev` | 576 pass |
| 49 to 52 | Four ports of upstream pull requests | pass |
| 53 | Four small fixes from the upstream issue audit | pass |
| 54 | OCR and plain-text modifier parsing | 585 pass |
| 55 | macOS start after the Accessibility prompt | n/a |
| 56 | Local server origin and path checks | 583 pass |
| 57 | Window detection | 577 pass |

One test is timing-sensitive and failed once under load: `specs/Parser/augment.test.ts`, "BFS should not infinite loop2" (50 ms budget). It is upstream's.

## Priorities

1. **Get GitHub Actions re-enabled** (owner action: Actions tab banner, GitHub email, or Support). Nothing can be merged under the fork's own rules until checks run, and no Windows or Linux artifact can be built.
2. **Merge order once checks run:** 46, 47, 48, then 49 to 57 (all based on the sync branch).
3. **One live session on macOS with the game**, native and through GeForce NOW, following `docs/gfn-feasibility.md`: record the real window titles, whether the copy chord reaches the game, a captured frame, and the recognized text. This decides whether tooltip cropping and preprocessing are needed and how.
4. **Decide the identity before the first release.** The fork shares its package name, user-data directory, installer identity, and bundle id with upstream's build (appendix 3). With no release yet, a rename costs little; after one, it needs migration.
5. **Then, from Part B:** trade-request error handling and rate limits (appendix 2, B5, B6, B13), client-log watcher restart (appendix 1, B-3), and tests for config migrations and `createTradeRequest`, which have none.

## Not done

- No run on Windows or Linux, and none against the game.
- Part B was spot-checked only where Part A cites it.
- Italian was not removed or changed. It is a stated requirement; the finding is that it cannot affect a price check today.
- No rename, no release, no merge.

## Part B. Source-reading reviews

Each appendix was written from `origin/master` at `19537de1` by reading source only. File and line references are to that commit.

### Appendix 1. Main process, input flow, macOS, GeForce NOW, security


Source: `origin/master` at `19537de1aefa6b3abdb9bf4512ee5fc06acef578`, read with `git show` only. Nothing was run, built, or tested.
All `path:line` references are to that commit. `UNVERIFIED` marks statements that depend on behaviour not visible in this repository (Electron, third-party libraries, operating systems, browsers, real hardware).
Every bug below is "not reproduced, from source reading" unless it says otherwise.

Renderer files are cited only where they establish a precondition for a main-process finding.

---

#### 1. Architecture overview

##### 1.1 Process model

- One Electron main process, one sandboxed renderer (the overlay `BrowserWindow`), one Node `worker_threads` worker for OCR, and optionally any number of external browser tabs acting as extra clients.
  - Sandbox is forced for all renderers: `main/src/main.ts:28`.
  - Overlay window: `main/src/windowing/OverlayWindow.ts:44-54`. Not created with `--no-overlay`: `main/src/windowing/OverlayWindow.ts:37`.
  - OCR worker: `main/src/vision/link-main.ts:14-15`, entry `main/src/vision/link-worker.ts:67`, bundled separately as `dist/vision.js`: `main/build/script.mjs:81-86`.
- There is no Electron IPC. No `ipcMain`, `ipcRenderer`, `contextBridge`, or preload appears in `main/src` or `ipc` (grep over both trees returned only `shell.openExternal`/`shell.openPath` hits: `main/src/AppTray.ts:50,57`, `main/src/main.ts:52`, `main/src/windowing/OverlayWindow.ts:73,83`). All main/renderer communication goes over a local HTTP + WebSocket server.
- Native modules loaded in the main process: `uiohook-napi` (global input hook and synthetic input) and `electron-overlay-window` (window tracking). Both are esbuild externals: `main/build/script.mjs:93`; versions `main/package.json:24,26`. `npmRebuild: false`: `main/electron-builder.yml:6`.

##### 1.2 Entry point and start-up sequence (`main/src/main.ts`)

1. Single-instance lock; a second instance exits immediately with no hand-off: `main/src/main.ts:21-23`.
2. Hardware acceleration disabled except on macOS: `main/src/main.ts:25-27`. Sandbox enabled: `main/src/main.ts:28`.
3. macOS only: blocking Accessibility-permission gate inside an async IIFE: `main/src/main.ts:32-76` (details in section 3).
4. `app.on("ready")` is registered after that gate resolves: `main/src/main.ts:78`.
5. In the ready handler, in order: `AppTray` (`:79`), `Logger` (`:80`), `GameConfig` (`:81`), `GameWindow` (`:82`), `AppUpdater` (`:83`), `HttpProxy` attached to the shared server (`:85`), `FileWriter` (`:86`), `GameLogWatcher` (`:87`).
6. Dev only: Vue devtools install: `main/src/main.ts:89-97`.
7. Process-wide `uncaughtException` / `unhandledRejection` handlers that only write to the in-memory logger: `main/src/main.ts:98-103`.
8. A `setTimeout` (0 ms, or 1000 ms on Linux: `main/src/main.ts:186-187`) then: `OverlayWindow` (`:107`), `OverlayVisibility` (`:109`), `await Shortcuts.create(...)` which awaits OCR worker initialisation (`:110-116`, `main/src/shortcuts/Shortcuts.ts:52`), registration of the `CLIENT->MAIN::update-host-config` handler (`:117-177`), `uIOhook.start()` (`:178`), `await startServer(...)` (`:180`), a version log line (`:182`), `overlay.loadAppPage(port)` (`:183`), tray port (`:184`).
9. Module-import side effects that happen before any of the above: the HTTP server object, upload routes, static-file handler, and WebSocket upgrade handler are created when `server.ts` is imported: `main/src/server.ts:14-18`, `:20-47`, `:81-88`.

##### 1.3 Local HTTP/WebSocket server

- One `http.Server` (`main/src/server.ts:14`) with several independent `request` listeners, each filtering by URL prefix:
  - static renderer files, production only: `main/src/server.ts:20-47`
  - `GET /config`: `main/src/server.ts:119-129`
  - `GET /uploads/*` and `POST /uploads/*`: `main/src/host-files/file-uploads.ts:10-16`, `:18-38`
  - `/proxy/<host>/...`: `main/src/proxy.ts:24-76`
- WebSocket: `ws` server in `noServer` mode (`main/src/server.ts:15`), upgrade accepted only for path `/events` (`main/src/server.ts:81-88`).
- Bind address defaults to `127.0.0.1`, port `0` (ephemeral) in production and `8584` in dev: `main/src/server.ts:131-132`. `--listen=[host][:port]` overrides both: `main/src/server.ts:133-139`; documented at `docs/cmd-flags.md:12-17`.
- Event bus: every WebSocket message is JSON-parsed and re-emitted by event name on an in-process `EventEmitter`: `main/src/server.ts:49`, `:98-105`. Main-side modules subscribe through `onEventAnyClient`: `main/src/server.ts:51-56`.
- Outbound: `sendEventTo("broadcast", ...)` sends to every client; any other target sends to `lastActiveClient`: `main/src/server.ts:58-70`. `lastActiveClient` is the most recently connected socket, or the socket that last sent `CLIENT->MAIN::used-recently`: `main/src/server.ts:96-103`.
- On connect, the whole log history is sent to the new socket: `main/src/server.ts:113-116`.

How clients connect:

- Overlay: `BrowserWindow.loadURL("http://localhost:<port>/index.html")`: `main/src/windowing/OverlayWindow.ts:78-92`.
- Browser client: tray item "Open in Browser" opens `http://localhost:<port>`: `main/src/AppTray.ts:47-52`; with `--no-overlay` the URL is opened in the default browser instead of a window: `main/src/windowing/OverlayWindow.ts:82-85`.
- Both then open `ws://<location.host>/events` (`renderer/src/web/background/IPC.ts:25`), fetch `/config` (`renderer/src/web/background/IPC.ts:66`), and use `/uploads/` and `/proxy/` (`renderer/src/web/background/IPC.ts:75,85`). A browser client ignores `MAIN->OVERLAY::*` events based on the user-agent string: `renderer/src/web/background/IPC.ts:51-53`, `:88-90`.

##### 1.4 IPC event vocabulary (`ipc/types.ts`)

Union: `ipc/types.ts:83-105`. Envelope `{ name, payload }`: `ipc/types.ts:357-360`.

| Event | Direction | Payload | Defined |
|---|---|---|---|
| `MAIN->OVERLAY::overlay-attached` | main to overlay | none | `ipc/types.ts:112` |
| `MAIN->OVERLAY::focus-change` | main to overlay | `game, overlay, usingHotkey` | `ipc/types.ts:114-121` |
| `MAIN->OVERLAY::visibility` | main to overlay | `isVisible` | `ipc/types.ts:123-128` |
| `MAIN->OVERLAY::hide-exclusive-widget` | main to overlay | none | `ipc/types.ts:139` |
| `OVERLAY->MAIN::focus-game` | overlay to main | none | `ipc/types.ts:130` |
| `OVERLAY->MAIN::render-state` | overlay to main | `shouldShow` | `ipc/types.ts:132-137` |
| `OVERLAY->MAIN::track-area` | overlay to main | `holdKey, closeThreshold, from, area, dpr` | `ipc/types.ts:141-150` |
| `CLIENT->MAIN::update-host-config` | client to main | `HostConfig` (`ipc/types.ts:3-21`) | `ipc/types.ts:152` |
| `CLIENT->MAIN::used-recently` | client to main | `isOverlay` | `ipc/types.ts:154-159` |
| `CLIENT->MAIN::save-config` | client to main | `contents, isTemporary` | `ipc/types.ts:161-167` |
| `CLIENT->MAIN::user-action` | client to main | `check-for-update`, `update-and-restart`, `quit`, or `stash-search` + `text` | `ipc/types.ts:229-238` |
| `CLIENT->MAIN::write-data` | client to main | `log-item`, `session`, `client-log-event` | `ipc/types.ts:240-257` |
| `CLIENT->MAIN::re-parse-log` | client to main | none | `ipc/types.ts:223` |
| `MAIN->CLIENT::config-changed` | main to client | `contents` | `ipc/types.ts:169-174` |
| `MAIN->CLIENT::log-entry` | main to client | `message` | `ipc/types.ts:176-181` |
| `MAIN->CLIENT::widget-action` | main to client | `target` | `ipc/types.ts:183-188` |
| `MAIN->CLIENT::item-text` | main to client | `target, clipboard, item?, ocrDraft?, ocrError?, ocrSuggestion?, hostEnvironment?, position, focusOverlay` | `ipc/types.ts:190-203` |
| `MAIN->CLIENT::ocr-text` | main to client | `target, pressTime, ocrTime, paragraphs, error?` | `ipc/types.ts:205-214` |
| `MAIN->CLIENT::game-log` | main to client | `lines` | `ipc/types.ts:216-221` |
| `MAIN->CLIENT::updater-state` | main to client | `UpdateInfo` (`ipc/types.ts:59-75`) | `ipc/types.ts:225` |

The direction prefix is a naming convention only. The server does not check which socket sent an event or whether its name is a client-to-main name: `main/src/server.ts:98-105`. Payloads are cast, not validated: `main/src/server.ts:100`.

##### 1.5 Module map of `main/src`

| Module | Role |
|---|---|
| `main.ts` | Entry point, macOS permission gate, object wiring, host-config fan-out (`main/src/main.ts:117-177`). |
| `server.ts` | HTTP server, static files, `/config`, WebSocket event bus (`main/src/server.ts:14-149`). |
| `proxy.ts` | `/proxy/<host>/...` forwarder to an allow-list of HTTPS hosts using the Electron default session (`main/src/proxy.ts:5-19`, `:45-54`); strips `Partitioned` from all `Set-Cookie` in the default session (`:77-90`). |
| `RemoteLogger.ts` | In-memory log string plus broadcast of each entry (`main/src/RemoteLogger.ts:4-15`). |
| `AppUpdater.ts` | `electron-updater` wrapper, 16-hour re-check, state broadcast (`main/src/AppUpdater.ts:26-67`). |
| `AppTray.ts` | Tray icon and menu; handles the `quit` user action (`main/src/AppTray.ts:10-34`). |
| `shortcuts/Shortcuts.ts` | Hotkey registration while the game window is active, action dispatch, clipboard-then-OCR item flow (`main/src/shortcuts/Shortcuts.ts:239-386`). |
| `shortcuts/HostClipboard.ts` | Clipboard polling for item text, clipboard restore, throttle for chat/stash input (`main/src/shortcuts/HostClipboard.ts:38-154`). |
| `shortcuts/CopyInput.ts` | Synthetic copy chord (`main/src/shortcuts/CopyInput.ts:7-33`). |
| `shortcuts/text-box.ts` | Chat paste and stash search via clipboard + synthetic keys (`main/src/shortcuts/text-box.ts:17-73`). |
| `windowing/GameWindow.ts` | Target window resolution, focus state, screenshot capture, host-environment probe (`main/src/windowing/GameWindow.ts:40-180`). |
| `windowing/OverlayWindow.ts` | Overlay `BrowserWindow`, focus hand-over between game and overlay, visibility sync (`main/src/windowing/OverlayWindow.ts:21-243`). |
| `windowing/OverlayVisibility.ts` | Hides overlay content while Alt is held (`main/src/windowing/OverlayVisibility.ts:15-70`). |
| `windowing/WidgetAreaTracker.ts` | Tracks mouse against a widget rectangle to open or close the price-check window (`main/src/windowing/WidgetAreaTracker.ts:15-95`). |
| `host-files/ConfigStore.ts` | Reads and writes `userData/apt-data/config.json` (`main/src/host-files/ConfigStore.ts:8-45`). |
| `host-files/FileWriter.ts` | Appends item CSV sessions and a `client-log.ndjson` to a configurable directory (`main/src/host-files/FileWriter.ts:35-105`). |
| `host-files/GameConfig.ts` | Reads the game's ini file for the "show advanced item descriptions" key (`main/src/host-files/GameConfig.ts:59-97`). |
| `host-files/GameLogWatcher.ts` | Tails the game `Client.txt` by stat polling and broadcasts new lines (`main/src/host-files/GameLogWatcher.ts:71-159`). |
| `host-files/file-uploads.ts` | Upload and download of user files under `userData/apt-data/files` (`main/src/host-files/file-uploads.ts:7-38`). |
| `vision/link-main.ts` | Main-side OCR worker proxy and asset-directory selection (`main/src/vision/link-main.ts:9-84`). |
| `vision/link-worker.ts` | Worker API: init, language switch, Heist gem OCR, full-frame text OCR, serialised by a promise queue (`main/src/vision/link-worker.ts:10-66`). |
| `vision/wasm-bindings.ts` | Loads Tesseract and OpenCV WASM, language model loading, image hand-off (`main/src/vision/wasm-bindings.ts:10-80`). |
| `vision/HeistGemFinder.ts`, `utils.ts`, `image.ts` | Template matching for Heist gems; PNG decode to grayscale/BGRA (`main/src/vision/HeistGemFinder.ts:52-172`, `main/src/vision/image.ts:3-36`). |
| `platform/GameServices.ts` | Port interfaces (`GameInputPort`, `GameWindowPort`, `ItemTextSource`) used for test injection (`main/src/platform/GameServices.ts:7-40`). |

Shared code in `ipc/`: event types (`ipc/types.ts`), key tables (`ipc/KeyToCode.ts:1-260`), copy chord (`ipc/CopyChord.ts:4-13`), window-target and cloud detection (`ipc/HostEnvironment.ts:26-133`), OCR model resolution (`ipc/OcrLanguage.ts:5-12`), config migration helper (`ipc/itemCopyMode.ts:5-12`), polling helper (`ipc/waitUntil.ts:1-18`).

---

#### 2. Item price-check data and input flow

##### 2.1 Hotkey path, hop by hop

1. **Config arrives.** The renderer sends `CLIENT->MAIN::update-host-config` built from user config (`renderer/src/web/Config.ts:876-892`). Main applies it: `main/src/main.ts:117-177`. Shortcut list, copy mode, OCR flag and OCR language go to `Shortcuts.updateActions`: `main/src/main.ts:160-169`, `main/src/shortcuts/Shortcuts.ts:162-181`.
2. **Reserved and duplicate filtering.** Game-reserved chords are dropped with a log line (`main/src/shortcuts/Shortcuts.ts:194-219`); duplicates are dropped except `toggle-overlay` (`:221-236`).
3. **Registration is focus-gated.** Hotkeys are registered with Electron `globalShortcut` only when the tracked game window becomes active, and all are unregistered on blur: `main/src/shortcuts/Shortcuts.ts:79-89`, `:239-243`, `:463-465`. Focus state comes from `electron-overlay-window` focus/blur events: `main/src/windowing/GameWindow.ts:77-82`. Consequence: no window attachment means no hotkeys at all.
4. **Hotkey fires.** The handler first sends key-up for the keys of the hotkey itself (all keys, or only the non-modifier key when `keepModKeys` is set): `main/src/shortcuts/Shortcuts.ts:250-265`.
5. **Cursor position is sampled**: `main/src/shortcuts/Shortcuts.ts:292`.
6. **Clipboard read starts** before the copy keys are sent: `main/src/shortcuts/Shortcuts.ts:307-309`. `readItemTextOnce` reads the current clipboard; if it already holds item text it writes an empty string (or a `__EE2_FORCE_EMPTY_<timestamp>` sentinel on Linux); on Linux it always writes the sentinel: `main/src/shortcuts/HostClipboard.ts:56-69`. Because the first statement is an `await`, these writes execute in a microtask after step 7 has already injected the keys (see bug B-19).
7. **Synthetic copy chord.** `pressKeysToCopyItemText`: `main/src/shortcuts/Shortcuts.ts:355-364`, `main/src/shortcuts/CopyInput.ts:7-33`.
   - Modifiers come from `getItemCopyModifiers`: `plain` mode is `Ctrl`; `advanced` mode is `Ctrl` merged with the game's show-mods key (default `Alt`): `ipc/CopyChord.ts:4-13`, `main/src/host-files/GameConfig.ts:50-52`.
   - Off macOS, modifiers the user is already holding are not re-pressed: `main/src/shortcuts/CopyInput.ts:16-19`. On macOS all modifiers are pressed regardless.
   - `C` is tapped (`:25`), and modifiers are released after a fixed 10 ms: `main/src/shortcuts/CopyInput.ts:28-32`.
   - Copy mode default and migration: `ipc/itemCopyMode.ts:3-12`.
8. **Clipboard polling.** Constants: `POLL_DELAY = 48` ms, `POLL_LIMIT = 500` ms, `RESTORE_AFTER = 120` ms: `main/src/shortcuts/HostClipboard.ts:5-12`. First poll after `initialDelay` (default 48 ms, overridden by `cfg.initialDelay`: `main/src/shortcuts/HostClipboard.ts:20,104,156-158`, `main/src/main.ts:170`). Each miss adds 48 ms to `elapsed` and re-polls while `elapsed < 500`: `main/src/shortcuts/HostClipboard.ts:86-89`. That is 11 polls, roughly `initialDelay + 480` ms before rejection. Item text is recognised by a per-language first-line prefix table: `main/src/shortcuts/HostClipboard.ts:161-224`.
   - Success: optional restore of the previous clipboard, then resolve: `main/src/shortcuts/HostClipboard.ts:76-85`.
   - Timeout: optional restore, a warning log with the clipboard length only, then reject: `main/src/shortcuts/HostClipboard.ts:90-98`.
   - A second press while a poll is in flight joins the same promise and resets `elapsed` to 0: `main/src/shortcuts/HostClipboard.ts:38-42`.
9. **Success event.** `MAIN->CLIENT::item-text` with `target`, `clipboard`, `position`, `focusOverlay` goes to the last-active client: `main/src/shortcuts/Shortcuts.ts:310-323`.
10. **Failure branch = OCR decision.** In the `.catch`: `main/src/shortcuts/Shortcuts.ts:324-353`.
    - Gate 1: only for `action.target === "price-check"`; other targets fail silently: `:325`.
    - Gate 2: `screenOcrEnabled` (off by default in main `:36` and in renderer config `renderer/src/web/Config.ts:183`).
    - OCR enabled: `captureAndSendItemText`: `:326-331`.
    - OCR disabled: probe the host environment and send an `ocrSuggestion` event with `hostEnvironment`: `:333-351`, `:444-461`. The renderer shows a GFN-specific or per-OS hint: `renderer/src/web/price-check/PriceCheckWindow.vue:63-71`.
    - The trigger is any rejection of `readItemText`, including errors thrown inside the `.then` block at `:310-323`, because `.catch` is chained after it.
11. **Screenshot capture.** `GameWindow.captureScreenshot`: `main/src/windowing/GameWindow.ts:139-162`. `desktopCapturer.getSources({types:["window"]})` with thumbnail size equal to the tracked window bounds (`:140-146`); picks the first source whose name contains the resolved title, case-insensitive (`:147-153`); on Linux a single returned source is accepted regardless of name (`:154-156`); throws if none or empty (`:157-159`); returns PNG bytes (`:161`).
12. **OCR worker.** `OcrWorker.recognizeText` copies the PNG and transfers it: `main/src/vision/link-main.ts:42-49`. Worker: ensure language, decode PNG to grayscale, hand the whole frame to Tesseract with page segmentation mode 3, split into non-empty lines: `main/src/vision/link-worker.ts:52-65`, `main/src/vision/image.ts:3-19`, `main/src/vision/wasm-bindings.ts:60-74`. There is no crop to the tooltip or to the cursor position; `position` is not passed to the worker (`main/src/shortcuts/Shortcuts.ts:394-398`).
13. **Event to renderer.** Success: `MAIN->CLIENT::item-text` with `clipboard` = lines joined by `\n` and `ocrDraft: true`: `main/src/shortcuts/Shortcuts.ts:403-413`. No text: `ocrError: "no-text"` (`:399-402`). Any exception: warning log and `ocrError: "capture-failed"` (`:417-422`). The renderer shows an editable draft and requires the user to type the item class and pick a rarity before parsing: `renderer/src/web/price-check/PriceCheckWindow.vue:72-112`, `:360-367`, `:420-431`.

##### 2.2 Manual item-text path

Renderer only. The widget menu textarea builds a payload and dispatches `MAIN->CLIENT::item-text` locally through `Host.selfDispatch`; it never reaches the main process: `renderer/src/web/overlay/WidgetMenu.vue:57-78`, `:173-194`, `renderer/src/web/overlay/manual-item-text.ts:13-25`, `renderer/src/web/background/IPC.ts:34-40`. The same local dispatch path is why `item-text` carries an optional pre-parsed `item` field (`ipc/types.ts:195`).

##### 2.3 Game-window target resolution

- Runs once, on the first `update-host-config`: `main/src/main.ts:120-125` → `OverlayWindow.updateOpts` (`main/src/windowing/OverlayWindow.ts:125-139`) → `GameWindow.attach` (`main/src/windowing/GameWindow.ts:40-58`). The result is cached and returned for every later call: `main/src/windowing/GameWindow.ts:45`.
- Title enumeration (`main/src/windowing/GameWindow.ts:93-131`):
  - Skipped when a title is configured (`:100-102`).
  - macOS: skipped unless Screen Recording status is already `granted`; result `permission-required` (`:104-106`, `:112-116`).
  - Linux Wayland (by `XDG_SESSION_TYPE` or `WAYLAND_DISPLAY`): skipped unless OCR is enabled; result `unavailable` (`:107-116`). `allowWindowDiscovery` is `cfg.screenOcrEnabled` (`main/src/main.ts:124`).
  - Otherwise `desktopCapturer.getSources` with zero-size thumbnails (`:119-127`); any error gives `unavailable` (`:128-130`).
- Resolution (`ipc/HostEnvironment.ts:32-105`):
  - Configured title: `manual` (`:38-51`).
  - Detection not available: default title `Path of Exile 2` with the status as resolution (`:24`, `:53-59`).
  - Exactly one title matching `path of exile 2`/`poe 2` (poe2) or `path of exile`/`poe 1` (poe1): `detected` (`:26-30`, `:61-72`).
  - More than one game title: `ambiguous`, default title (`:73-79`).
  - No game title but exactly one GeForce NOW title: `detected`, `gameVersion: "unknown"` (`:81-91`); more than one: `ambiguous` (`:92-98`).
  - Nothing: `fallback`, default title (`:100-104`).
- The resolved title is used for overlay attachment (`main/src/windowing/GameWindow.ts:83-85`) and screenshot selection (`:147-153`). A PoE 1 window is only a target; a warning says parsing and pricing stay PoE 2: `main/src/main.ts:130-133`.
- Outcome is logged coarsely, without titles: `main/src/main.ts:126-159`.

##### 2.4 Environment detection

- `detectHostEnvironment(platform, titles)` maps `process.platform` to `windows|macos|linux|other` and sets `cloudProvider: "geforce-now"` if any title matches `/geforce\s*now|nvidia\s+games?\s+streaming|\bgfn\b/i`: `ipc/HostEnvironment.ts:107-125`.
- `GameWindow.detectHostEnvironment(enumerateWindows)` optionally enumerates window titles (never on macOS without Screen Recording) and combines them with the resolved title: `main/src/windowing/GameWindow.ts:164-180`.
- It is called only on a failed price check with OCR disabled, with `enumerateWindows = process.platform !== "linux"` in practice: `main/src/shortcuts/Shortcuts.ts:333-336`.

---

#### 3. macOS analysis

##### 3.1 Permissions

**Accessibility**

- Checked with `systemPreferences.isTrustedAccessibilityClient(false)` before the app registers its ready handler: `main/src/main.ts:33-36`.
- If missing: a modal warning with "Open Accessibility Settings" / "Quit" (`:37-46`); Quit ends the app (`:48`, `:70-74`); otherwise the system prompt is requested with `isTrustedAccessibilityClient(true)` (`:50`), the settings deep link is opened (`:51-57`), and the grant is polled every 1 s for up to 60 s (`:59-63`, `ipc/waitUntil.ts:1-18`); on timeout the dialog is shown again (`:36`).
- What needs it: `uiohook-napi` for global key/mouse events and synthetic key presses (`main/src/main.ts:178`, `main/src/shortcuts/CopyInput.ts:21-25`), and window tracking by `electron-overlay-window` (`main/src/windowing/GameWindow.ts:83-85`). That these libraries require Accessibility on macOS is UNVERIFIED from this repository.

**Screen Recording**

- Only ever read with `systemPreferences.getMediaAccessStatus("screen")`: `main/src/windowing/GameWindow.ts:104-106`, `:166-168`. Used to skip window-title enumeration when not granted.
- Never requested explicitly. The one ungated capture call is `desktopCapturer.getSources` in `captureScreenshot` (`main/src/windowing/GameWindow.ts:140-146`), reached only from the OCR paths (`main/src/shortcuts/Shortcuts.ts:129`, `:394`). Whether that call shows the system prompt, and what it returns before consent, is UNVERIFIED.
- Without the permission at start-up the target resolves to `permission-required` with the default title, and the log tells the user to restart after granting: `main/src/main.ts:151-154`. The restart is required because the resolution is cached (`main/src/windowing/GameWindow.ts:45`).

No other permission is referenced. There is no `Info.plist` extension, entitlements file, or usage-description string in the repository (file listing of `main/` and a search for `entitlements`/`.plist` returned nothing).

##### 3.2 Item copying differences

- The copy chord uses `Ctrl` (not Command) on every platform: `ipc/CopyChord.ts:8-12`; the Electron accelerator map deliberately keeps `Ctrl` on macOS: `ipc/KeyToCode.ts:220-222`.
- macOS presses every chord modifier even if the user holds it, and releases all of them 10 ms later: `main/src/shortcuts/CopyInput.ts:16-19`, `:28-32`; flag passed at `main/src/shortcuts/Shortcuts.ts:363`. With `keepModKeys` hotkeys this releases a modifier the user is still physically holding. Effect on the hold-to-keep-open behaviour (`main/src/windowing/WidgetAreaTracker.ts:71-73`) is UNVERIFIED.
- Chat paste and stash search use Command+V on macOS but Ctrl+F for the stash search box: `main/src/shortcuts/text-box.ts:24`, `:68-70`.
- Default game config path on macOS: `~/Library/Application Support/Path of Exile 2/Preferences/poe2_production_Config.ini`: `main/src/host-files/GameConfig.ts:29-35`. Default log path on macOS: `~/Library/Caches/com.GGG.PathOfExile/Logs/Client.txt`: `main/src/host-files/GameLogWatcher.ts:26-32`. That identifier has no "2" in it; whether a native macOS PoE 2 client uses either path is UNVERIFIED. `docs/macos-setup.md:11` frames macOS use as CrossOver/Wine.

##### 3.3 Hotkeys

- Electron `globalShortcut`, registered only while the tracked window is focused: `main/src/shortcuts/Shortcuts.ts:79-89`, `:241-243`.
- Key logging and Ctrl+wheel stash scrolling use the `uiohook` global hook: `main/src/shortcuts/Shortcuts.ts:97-121`.
- In-overlay keys (Escape, Ctrl+W, overlay key) are handled through `before-input-event`; the handler reads `control`, `shift`, `alt` and ignores `meta`: `main/src/windowing/OverlayWindow.ts:141-175`.

##### 3.4 Overlay and focus

- Attachment: `OverlayController.attachByTitle(window, title, { hasTitleBarOnMac: true })`: `main/src/windowing/GameWindow.ts:83-85`. Window options come from the library's `OVERLAY_WINDOW_OPTS`: `main/src/windowing/OverlayWindow.ts:44-54`.
- Focus hand-over: `OverlayController.activateOverlay()` / `focusTarget()`: `main/src/windowing/OverlayWindow.ts:95-114`.
- With "hide overlay on blur": `showInactive()` + `setAlwaysOnTop(true, "screen-saver")`: `main/src/windowing/OverlayWindow.ts:215-234`.
- Widget-area mouse tracking applies no DPI conversion on macOS (the `else` branch): `main/src/windowing/WidgetAreaTracker.ts:54-58`.
- Hardware acceleration stays on only on macOS: `main/src/main.ts:25-27`. Tray icon is resized to 22 px: `main/src/AppTray.ts:19-23`.
- No `app.dock` call exists in `main/src` (search returned nothing), so Dock behaviour is the Electron default.

##### 3.5 Packaging, signing, notarization

What `main/electron-builder.yml` configures for macOS (`:29-36`):

- `minimumSystemVersion: "13.0"` (`:30`). This is the only declared minimum.
- One target: `dmg`, arch `universal` (`:31-34`).
- `identity: null` (`:35`), which tells electron-builder not to code-sign.
- `x64ArchFiles: "*"` (`:36`).

What it does not configure: `notarize`, `hardenedRuntime`, `entitlements`, `entitlementsInherit`, `gatekeeperAssess`, `extendInfo`, `category`, a `zip` target, or any signing identity. The release workflow passes only `GH_TOKEN` to the packaging step, no certificate or Apple ID variables: `.github/workflows/main.yml:58-61`. The macOS build therefore ships unsigned and un-notarized; `docs/download.md:23-24` says so and `docs/download.md:19` lists no automatic updates for macOS.

Auto-update on macOS is reported as `not-supported`: `main/src/AppUpdater.ts:40-41` (see bug B-14 for a side effect).

##### 3.6 Only verifiable on real hardware

- Whether the app starts at all after the first-run Accessibility dialog (bug B-1).
- Whether `dialog.showMessageBox` works before `ready` on macOS (`main/src/main.ts:37`).
- Whether an unsigned universal build launches on Apple Silicon and Intel, and the Gatekeeper flow (`main/electron-builder.yml:35`).
- Whether Accessibility and Screen Recording grants survive an upgrade of an unsigned build (`docs/macos-qa.md:29` lists this as an open check).
- Screen Recording prompt timing, what `desktopCapturer` returns before consent, and whether a restart is needed after granting (`main/src/windowing/GameWindow.ts:140-146`).
- Overlay attachment, stacking over windowed and fullscreen game windows, and focus return (`main/src/windowing/GameWindow.ts:83-85`, `main/src/windowing/OverlayWindow.ts:95-114`).
- Whether the Ctrl-based copy chord reaches the game under CrossOver/Wine or a GFN client (`ipc/CopyChord.ts:8-12`).
- Thumbnail resolution on Retina displays, since the requested size is the tracked bounds (`main/src/windowing/GameWindow.ts:142-145`).
- Mouse-coordinate units from `uiohook` versus Electron DIPs (`main/src/windowing/WidgetAreaTracker.ts:54-58`).

---

#### 4. GeForce NOW

##### 4.1 What the code does today

- **Detection** is title matching only: `ipc/HostEnvironment.ts:119-121`. It feeds three things: the `cloudProvider` field of the resolved target (`ipc/HostEnvironment.ts:47,69,88`), a log line "Auto-detected ... through GeForce NOW" (`main/src/main.ts:127-141`), and the GFN-specific hint shown after a failed copy when OCR is off (`main/src/shortcuts/Shortcuts.ts:333-351`, `renderer/src/web/price-check/PriceCheckWindow.vue:63-71`).
- **Targeting**: a single PoE title wins; otherwise a single GFN title is used as the window to attach to and capture: `ipc/HostEnvironment.ts:61-91`.
- **Capture and OCR**: no GFN-specific code. The generic fallback of section 2.1 steps 10-13 runs: the synthetic copy chord is still sent, the local clipboard is polled for about half a second, then the whole window frame is captured and OCR'd, and the user completes class and rarity by hand.
- **Nothing reads a remote clipboard.** There is no GFN API use anywhere in `main/src` or `ipc`.
- **Tests** cover the pure resolver and detector only: `renderer/specs/host-environment.test.ts:8-100`. Capture, attachment, hotkey delivery and OCR accuracy have no tests; CI checks only that each language model initialises: `.github/workflows/test.yml:46`, `main/scripts/verify-ocr-models.mjs:19-32`.

##### 4.2 What the docs claim

- `docs/download.md:46`: not compatible with GeForce NOW or other cloud services that do not forward clipboard data.
- `docs/gfn-feasibility.md:5`, `:38`, `:56`, `:72`: OCR path is "technically plausible", "no live-session evidence", "do not claim GFN compatibility".
- `docs/ocr-guide.md:31`: GFN capture quality, fullscreen behaviour, accuracy and latency "have not been validated"; support "remains experimental and unverified".
- `FORK_ROADMAP.md:60-61`, `PROJECT_STATUS.md:86,196`: live validation outstanding.

The docs are consistently cautious about GFN. The gaps are narrower:

##### 4.3 Places where docs say more than code or tests support

| # | Doc statement | What the code does | Gap |
|---|---|---|---|
| G-1 | `docs/ocr-guide.md:25`: "EE2 captures the configured game window and reads the visible item tooltip." | OCR runs on the entire window frame with automatic page segmentation; no tooltip localisation or crop: `main/src/vision/link-worker.ts:52-65`, `main/src/shortcuts/Shortcuts.ts:394-398`. | All visible text in the window is returned, not the tooltip. |
| G-2 | `docs/gfn-feasibility.md:58-59` checklist: set options in EE2, then "Start a GFN session". | Target resolution runs once at the first host config and is cached: `main/src/windowing/GameWindow.ts:45`. A stream window that appears later is never detected; the target stays at the `fallback` default title: `ipc/HostEnvironment.ts:100-104`. | Followed in the written order, the checklist cannot exercise auto-detection. The doc mentions a restart only for macOS permission and manual-title changes (`docs/gfn-feasibility.md:19,59`). |
| G-3 | `docs/gfn-feasibility.md:13`: "The same resolved title is used for overlay attachment and screenshot selection." | Same string, different matching: capture uses a case-insensitive substring match and takes the first hit (`main/src/windowing/GameWindow.ts:147-153`); attachment matching is inside `electron-overlay-window` (UNVERIFIED). | The two can select different windows. |
| G-4 | `docs/ocr-guide.md:31`: "detecting GeForce NOW does not request screen access." | True on macOS by the status check (`main/src/windowing/GameWindow.ts:104-106,166-168`). On Linux Wayland with OCR enabled, start-up detection calls `desktopCapturer.getSources` (`main/src/windowing/GameWindow.ts:112`, `:119-123`). | Whether that call opens the desktop portal picker at every start is UNVERIFIED; if it does, the statement is false for that configuration. |
| G-5 | `docs/macos-setup.md:9`: "The app asks for this [Screen Recording] only when screen capture is used." | The app never asks; it relies on an implicit OS prompt from `desktopCapturer` (`main/src/windowing/GameWindow.ts:140-146`). | Prompt behaviour is UNVERIFIED; the first OCR attempt necessarily fails with `capture-failed` while consent is missing (`:157-159`). |
| G-6 | `docs/macos-setup.md:5`, `docs/macos-qa.md:9`: after granting Accessibility the app continues without a relaunch. | See bug B-1: the ready handler may never be registered in time. | Unsupported until verified on hardware. |
| G-7 | `docs/cmd-flags.md:12-17` recommends `--listen=0.0.0.0`. | The server has no authentication (section 5). | No warning that this exposes key logging, file read and input injection to the network. |

Also relevant to GFN, from code only:

- Detection false positives: `cloudProvider` is derived from every enumerated window title, not from the selected window (`ipc/HostEnvironment.ts:47,69`), and `\bgfn\b` matches any title containing the token, including a file named `gfn-feasibility.md` open in an editor (`ipc/HostEnvironment.ts:120`).
- The whole flow depends on `electron-overlay-window` tracking the GFN host window, because hotkeys register only on its focus events (`main/src/shortcuts/Shortcuts.ts:79-89`).
- On GFN every price check pays the full clipboard timeout before OCR starts (section 2.1 step 8).

---

#### 5. Security review

Trust model as implemented: anything that can open a TCP connection to the server port is a fully trusted client. There is no token, no cookie, no `Origin` check, no `Host` check. Verified by reading every `request` and `upgrade` listener: `main/src/server.ts:21-46`, `:81-88`, `:119-129`, `main/src/proxy.ts:24-76`, `main/src/host-files/file-uploads.ts:10-38`.

Who can connect:

- Any local process of any local user (loopback is not per-user).
- Any host on the network if the user starts with `--listen=0.0.0.0` (`main/src/server.ts:133-139`, recommended at `docs/cmd-flags.md:15`).
- A web page open in a browser on the same machine, for WebSocket and for "simple" HTTP requests, if it finds the ephemeral port. WebSocket connections are not subject to the same-origin policy and the upgrade handler does not look at `Origin` (`main/src/server.ts:81-88`). Port discovery by scanning and browser restrictions on public-to-loopback requests are UNVERIFIED and reduce likelihood; they are not a control this code provides.

##### S-1 (HIGH) Unauthenticated WebSocket control channel

Location: `main/src/server.ts:81-88`, `:96-105`.
Precondition for all sub-items: ability to open `ws://<host>:<port>/events`.

- **S-1a System-wide keystroke capture.** A client sends `update-host-config` with `logKeys: true` (`main/src/main.ts:160-163`). From then on every key-down and key-up on the machine, in any application, is written to the log (`main/src/shortcuts/Shortcuts.ts:97-109`; no check that the game is focused) and each log entry is broadcast to all sockets (`main/src/RemoteLogger.ts:8-15`). New sockets also get the full history (`main/src/server.ts:113-116`). The flag is stored at `main/src/shortcuts/Shortcuts.ts:173`, before any later statement in `updateActions` can throw. On macOS this lets a process without its own Accessibility grant use EE2's grant.
- **S-1b Arbitrary file read.** `update-host-config` with `readClientLog: true` and `clientLog: "<any path>"` makes main open that path (`main/src/main.ts:171`, `main/src/host-files/GameLogWatcher.ts:112-121`). Additional precondition: the payload must carry a `shortcuts` array, otherwise `updateActions` throws (`main/src/shortcuts/Shortcuts.ts:188` or `:209`) and line 171 is not reached. `CLIENT->MAIN::re-parse-log` then resets the offset to 0 and broadcasts the entire file as lines (`main/src/host-files/GameLogWatcher.ts:54-61`, `:135-151`). Limits: the file must be readable by the EE2 user; content is decoded as UTF-8 and blank lines are dropped.
- **S-1c Clipboard overwrite and keystroke injection.** `user-action` with `action: "stash-search"` and attacker text (`main/src/shortcuts/Shortcuts.ts:91-95`) writes the text to the clipboard and sends Ctrl+F, Ctrl/Cmd+V, Enter to whatever window has focus (`main/src/shortcuts/text-box.ts:59-73`). `assertGameActive` only refocuses the game if the overlay was interactable (`main/src/windowing/OverlayWindow.ts:106-114`). Rate limit: one per 120 ms (`main/src/shortcuts/HostClipboard.ts:110-117`, `:138-152`). The clipboard is restored only if the user enabled restore (`:141-143`); the attacker can turn restore off through `update-host-config` (`main/src/main.ts:164`). Concrete worst case: a focused terminal where Ctrl+F is harmless and paste+Enter runs the pasted line (plausible on macOS Terminal; UNVERIFIED).
- **S-1d Constrained file write.** `update-host-config` with `libraryAlpha: true` and `libraryOutputPath: "<dir>"` (`main/src/main.ts:175`, `main/src/host-files/FileWriter.ts:79-85`), then `write-data` `session` start with `name` and `header`: creates `<dir>` recursively and opens `path.join(<dir>, name + ".csv")` for write or append (`main/src/host-files/FileWriter.ts:93-101`, `:170-177`); `name` may contain `../`. `log-item` appends arbitrary lines (`:61-63`, `:145`). `client-log-event` truncates and writes `<dir>/client-log.ndjson` (`:43-47`, `:175`). Limits: file name must end in `.csv` or be `client-log.ndjson`; existing `.csv` files are appended to, not truncated. Same `shortcuts`-array precondition as S-1b, because line 175 runs after `updateActions`.
- **S-1e Configuration takeover and denial of service.** `save-config` overwrites `config.json` with arbitrary content and rebroadcasts it (`main/src/host-files/ConfigStore.ts:15-21`, `:32-41`); this persists attacker hotkey actions such as `paste-in-chat` text (`ipc/types.ts:49-53`, `main/src/shortcuts/Shortcuts.ts:270-277`). `user-action` `quit` terminates the app (`main/src/AppTray.ts:29-33`); `update-and-restart` calls `quitAndInstall` (`main/src/AppUpdater.ts:29-34`). Merely connecting steals `last-active` routing, so price-check results go to the attacker's socket instead of the overlay (`main/src/server.ts:96-97`, `:58-69`).

No direct code-execution primitive was found on this channel. The files it can write cannot have an executable name, and the OCR override directory needs specific file names (S-9).

##### S-2 (MEDIUM; HIGH with `--listen` on a network address) Path traversal in static and upload downloads

Location: `main/src/server.ts:29`, `:45`; `main/src/host-files/file-uploads.ts:11-15`.
The raw `req.url` is joined to a base directory with `path.join` and streamed. There is no normalisation check, so `GET /../../../../etc/passwd` or `GET /uploads/../config.json` resolves outside the base.
Precondition: a client that sends the path unnormalised (raw socket, `curl --path-as-is`). Browsers collapse `..` segments before sending and the server does no percent-decoding, so a web page cannot reach this.
Impact: read any file the EE2 user can read. For a same-user local process this adds nothing; for another local user or a network peer it is arbitrary file read.

##### S-3 (MEDIUM) Unauthenticated upload served back from the app origin

Location: `main/src/host-files/file-uploads.ts:18-38` (write), `:10-16` (read).
`POST /uploads/<anything>.<ext>` stores the body as `<md5>.<ext>` with a caller-chosen extension (`:29-33`). `GET /uploads/<name>` serves it with no `Content-Type` and no `X-Content-Type-Options` (`:13-15`).
Precondition: attacker page can send a cross-origin simple `POST` to the port and then navigate a frame or tab to `http://127.0.0.1:<port>/uploads/<md5>.html`; the browser must sniff the body as HTML (UNVERIFIED).
Impact: script running in the app's own origin. That turns the write-only cross-origin position into a read position: `/config` contents (`main/src/server.ts:119-128`) and proxied responses (S-4).
Path handling of the write itself is safe: the stored name is a hex digest plus `path.extname`, which cannot contain a separator (`:29-30`).
Also: no quota or cleanup, so the endpoint can fill the disk; the 16 MB check runs before appending the chunk (`:22-26`).

##### S-4 (MEDIUM) Proxy acts with the user's trade-site session for any caller

Location: `main/src/proxy.ts:24-54`.
The proxy forwards any method and body (`:47`, `:75`) to an allow-listed host with `useSessionCookies: true` (`:52`), that is, the Electron default session. The built-in browser `<webview>` has no `partition`, so a trade-site login made there lives in the same session: `renderer/src/web/price-check/PriceCheckWindow.vue:155-161`, `:510-514`.
Precondition: caller can reach the port, and the user has logged in to pathofexile.com in the built-in browser.
Impact: a local process or network peer can make authenticated requests to `www.pathofexile.com` and the regional hosts (`:6-14`) and read the responses. A cross-origin web page can send such requests blind; it can read them if it first gains the app origin through S-3, or if the upstream response carries a permissive `Access-Control-Allow-Origin`, which the proxy copies through unchanged (`:57-63`; whether any allow-listed endpoint sends one is UNVERIFIED).

What is sound here:

- Host allow-list check is exact string equality on the path segment that becomes the URL authority, so it cannot be bypassed with `@`, `\`, `?` or a suffix: `main/src/proxy.ts:26-31`, `:46`.
- Scheme is fixed to `https` (`:46`).
- `sec-*`, `host`, `origin`, `content-length` request headers are dropped and the user agent is replaced (`:33-43`, `:48-51`).

Other notes:

- All other client headers are forwarded, including `cookie` and `referer` (`:48-49`). How Electron `net.request` treats them is UNVERIFIED.
- The `official` flag is looked up but only tested for `undefined`; it has no effect (`:28-31`).
- `api.exiledexchange2.dev` is on the allow-list and marked by the upstream author as theirs (`:17-18`); the fork's renderer calls it (`renderer/src/web/background/Prices.ts:173,193,200`).
- A global `onHeadersReceived` hook removes the `Partitioned` attribute from every `Set-Cookie` in the default session, not only for proxied hosts (`:77-90`). Severity: low.

##### S-5 (LOW to MEDIUM) `window.open` goes straight to `shell.openExternal`

Location: `main/src/windowing/OverlayWindow.ts:72-75`.
No scheme allow-list. Most renderer call sites pass `https` literals, but one passes a URL taken from remote price data: `renderer/src/web/price-check/trends/PriceTrend.vue:244-246`.
Precondition: a remote data source the renderer trusts returns a non-http URL (for example `file:` or a custom protocol) and the user clicks the link; or any script runs in the overlay.
The handler always returns `deny`, so no child window is created (`:74`). That part is safe.

##### S-6 (LOW) `webPreferences` and `<webview>`

Location: `main/src/windowing/OverlayWindow.ts:49-53`.

- Set explicitly: `allowRunningInsecureContent: false`, `webviewTag: true`, `spellcheck: false`.
- Not set: `contextIsolation`, `nodeIntegration`, `sandbox`, `preload`. They take Electron defaults (UNVERIFIED from source; Electron documents `contextIsolation: true`, `nodeIntegration: false`). `app.enableSandbox()` forces the sandbox for every renderer including webviews: `main/src/main.ts:28`.
- There is no `will-attach-webview` handler; `did-attach-webview` only adds a key handler (`:65-70`). A script in the overlay could create a `<webview>` with arbitrary attributes.
- Why this is low: no preload exists, no `ipcMain` handler exists (section 1.1), and the sandbox is forced, so a compromised renderer or webview gains no Node or Electron API. What it does gain is same-origin access to the local server, which is already unauthenticated.

##### S-7 (LOW) No navigation restriction

There is no `will-navigate` handler in `main/src` (search returned nothing). The overlay window can be navigated to a remote origin, and the window menu exposes `reload` and `toggleDevTools` in production (`main/src/windowing/OverlayWindow.ts:56-62`). No privilege is gained for the reasons in S-6.

##### S-8 (LOW) Auto-update feed and integrity

- Feed: GitHub releases of `foo-l/Exiled-Exchange-2`: `main/electron-builder.yml:1-4`. No custom feed URL or `setFeedURL` in `main/src/AppUpdater.ts`.
- No code-signing configuration for Windows (`main/electron-builder.yml:22-25`) and `identity: null` for macOS (`:35`); the release job supplies no certificate (`.github/workflows/main.yml:58-61`). Update integrity therefore rests on HTTPS to GitHub plus the hash in `latest*.yml`; there is no publisher-signature check to fall back on (electron-updater behaviour for unsigned builds is UNVERIFIED).
- Precondition for abuse: write access to the fork's releases, or a compromised `GITHUB_TOKEN` in the `package` job, which has `contents: write` (`.github/workflows/main.yml:39-40`).
- Download is automatic except for the portable build and `--no-updates`: `main/src/AppUpdater.ts:38-45`.
- `quitAndInstall` is reachable by any socket client (S-1e).

##### S-9 (LOW) User-directory OCR override executes unsigned JavaScript in the main process

Location: `main/src/vision/link-main.ts:52-78`, `main/src/vision/wasm-bindings.ts:11-18`.
If `userData/apt-data/cv-ocr` contains all sixteen expected file names, the worker imports `tesseract-core-simd.js` and `opencv.js` from there instead of the bundled resources. The worker is a Node thread, not sandboxed.
Precondition: write access to the user-data directory with exact file names. S-1d cannot produce those names, so this is a persistence vector for a same-user process, not a remote one. The override is not mentioned in `docs/ocr-guide.md`.

##### S-10 (SAFE) Build-time downloads

- `cv-ocr.zip` from an upstream release is fetched, hashed with SHA-256 and compared to a pinned value before extraction: `main/build/script.mjs:11-12`, `:27-31`.
- Each language model is fetched from a pinned `tessdata_fast` commit and compared to a pinned SHA-256: `main/build/script.mjs:14`, `:39-45`, `main/ocr-languages.json:2`, `:15-26`.
- Caveat (info): if the marker file matches, the step returns without re-hashing the files already on disk: `main/build/script.mjs:22-23`. On CI the checkout is fresh, so this only matters for a local working tree.

##### S-11 (LOW) Workflow permissions and pinning

- `main.yml` (release build) has no top-level `permissions` block (`.github/workflows/main.yml:1-13`); the `renderer` job inherits the repository default (UNVERIFIED which). The `package` job has `contents: write` (`:39-40`), checks out with default credential persistence (`:46`), runs `npm ci` and the build with third-party code (`:54-59`), and runs on every push to `master` as well as tags (`:3-8`, `:58`).
- `test.yml` has no `permissions` block (`.github/workflows/test.yml:1-13`).
- `main.yml`, `test.yml` and `pages.yml` reference actions by tag (`.github/workflows/main.yml:17-18,31,46-47,50`; `test.yml:18,21,24,29,34,37`; `pages.yml:22-23,30-31,35`). `codeql.yml`, `scorecard.yml`, `zizmor.yml` and `dependency-review.yml` pin by commit and set `permissions: {}` or read-only at top level (`.github/workflows/codeql.yml:14,31-37`; `scorecard.yml:12-13,24-32`; `zizmor.yml:14,25-28`; `dependency-review.yml:9,18-21`).
- `pages.yml` uses `npm install` rather than `npm ci` (`.github/workflows/pages.yml:26`).
- The release workflow lints the renderer only and runs no tests before publishing (`.github/workflows/main.yml:25-30`); tests run in a separate workflow (`.github/workflows/test.yml:30-53`).

##### S-12 (LOW, privacy) Clipboard restore can paste the wrong content into chat

Location: `main/src/shortcuts/HostClipboard.ts:8-12`, `:138-152`; `main/src/shortcuts/text-box.ts:46-55`.
The clipboard is restored 120 ms after the paste keys are sent. The source comment states that a lagging game will read the restored content, "potentially containing password". With `send: true` that content is submitted to chat.
Precondition: user enabled clipboard restore, uses a chat hotkey, and the game takes longer than 120 ms to process the paste.

##### Safe by inspection

- Default bind is loopback only: `main/src/server.ts:132`.
- No CORS headers are sent anywhere, so a cross-origin page cannot read plain HTTP responses from `/config` or `/proxy` without S-3 or permissive upstream headers.
- Detection logs carry no window titles, clipboard content or item text: `main/src/main.ts:126-159`, `main/src/shortcuts/HostClipboard.ts:77-80`, `:94-96`.
- OCR is off by default and only reached from the existing hotkey after clipboard failure: `main/src/shortcuts/Shortcuts.ts:36`, `:324-331`; `renderer/src/web/Config.ts:183`.

---

#### 6. Reliability and performance

##### 6.1 Unbounded growth

- Log history is a string that only grows; it is re-sent whole to each new client: `main/src/RemoteLogger.ts:4,10`, `main/src/server.ts:113-116`. With key logging on, every key-down and key-up appends a line (`main/src/shortcuts/Shortcuts.ts:97-109`). The renderer keeps a second copy (`renderer/src/web/background/IPC.ts:18-20`).
- Uploaded files are never deleted: `main/src/host-files/file-uploads.ts:32-33`.
- OCR jobs queue without limit or coalescing: `main/src/vision/link-worker.ts:10-19`; each failed hotkey press enqueues its own capture + OCR (`main/src/shortcuts/Shortcuts.ts:324-331`), even when presses shared one clipboard poll (`main/src/shortcuts/HostClipboard.ts:40-42`).
- `FileWriter` can leak file handles (bug B-16).
- HTTP requests that no listener answers stay open (bug B-5).

##### 6.2 Timers and polling

| What | Interval | Location |
|---|---|---|
| Update check | every 16 h, plus once after first host config | `main/src/AppUpdater.ts:27`, `main/src/main.ts:173` |
| Game log | `fs.watchFile` stat poll every 450 ms | `main/src/host-files/GameLogWatcher.ts:115` |
| Clipboard | 48 ms poll, 500 ms limit, configurable first delay | `main/src/shortcuts/HostClipboard.ts:5-6,104` |
| Clipboard restore | 120 ms after chat/stash input | `main/src/shortcuts/HostClipboard.ts:12,138-152` |
| Copy modifiers release | 10 ms | `main/src/shortcuts/CopyInput.ts:28-32` |
| Alt-to-hide overlay | 85 ms (overlay active) or 275 ms | `main/src/windowing/OverlayVisibility.ts:59-69` |
| Start-up delay | 1000 ms on Linux, 0 elsewhere | `main/src/main.ts:186-187` |
| Accessibility wait | 1 s poll, 60 s per round | `main/src/main.ts:59-63` |
| Global hooks | key down/up, mouse move, wheel handlers run for every system event | `main/src/shortcuts/Shortcuts.ts:97-121`, `main/src/windowing/OverlayVisibility.ts:15-38` |

##### 6.3 Error-handling gaps

- Global handlers convert every uncaught exception and rejection into an in-memory log line and keep running: `main/src/main.ts:98-103`. They are installed only inside `ready`, write nowhere persistent, and print `undefined` for non-`Error` rejection reasons (`:102`).
- Swallowed errors:
  - OCR worker init and language change: `main/src/vision/link-main.ts:20-22`, `:27-29`.
  - Config read, any cause, becomes "no config": `main/src/host-files/ConfigStore.ts:24-30`.
  - Heist capture errors, no log: `main/src/shortcuts/Shortcuts.ts:144-155`.
  - Update check: `main/src/AppUpdater.ts:76-82`.
  - File probing: `main/src/host-files/utils.ts:16`.
- Config write failure exits the process with code 1 and no message: `main/src/host-files/ConfigStore.ts:39-44`. The write is not atomic (`:41`).
- Promises started and not awaited or caught:
  - `gameLogWatcher.restart`, `gameConfig.readConfig`, `fileWriter.restart`: `main/src/main.ts:171-172,175`.
  - `readToEOF`: `main/src/host-files/GameLogWatcher.ts:61,131,155`.
  - `openChannel`, `FileHandle.write`, `FileHandle.close`: `main/src/host-files/FileWriter.ts:46,115,126,145,154`.
  - `window.loadURL`: `main/src/windowing/OverlayWindow.ts:88,91`.
- The host-config handler is one sequence with no isolation; a throw in any step skips the rest (`main/src/main.ts:119-176`).
- WebSocket input: malformed JSON throws in the message listener (`main/src/server.ts:100`); a payload of the wrong shape throws in the subscriber (for example destructuring at `main/src/AppTray.ts:29`); an event named `error` makes the `EventEmitter` throw (`main/src/server.ts:104`). All end up as log lines through the global handler.
- `sendEventTo("last-active")` dereferences `lastActiveClient` without a null check: `main/src/server.ts:68`. After the last client closes it keeps pointing at the closed socket (`:106-112`).
- Proxy: no handler for an upstream stream error after headers; the local response is not ended in that case (`main/src/proxy.ts:55-69`).
- No `render-process-gone`, `did-fail-load`, `unresponsive` or `window-all-closed` handling exists (search over `main/src` returned nothing). A crashed or failed overlay page is not reloaded.

##### 6.4 Native-module crash paths

- `uiohook-napi` and `electron-overlay-window` are imported at module top level (`main/src/main.ts:4`, `main/src/windowing/GameWindow.ts:4`); a missing or incompatible prebuilt binary fails before any error handler exists (`main/src/main.ts:98`). With `npmRebuild: false` the package relies on the binaries shipped in the npm tarballs (`main/electron-builder.yml:6`). UNVERIFIED which architectures those cover.
- Key codes are looked up by name and passed to native calls without checking for `undefined`: `main/src/shortcuts/Shortcuts.ts:254-264`, `:362`. Behaviour of `keyToggle(undefined, ...)` is UNVERIFIED.
- An accelerator built from an unknown key name becomes the string `undefined` (`main/src/shortcuts/Shortcuts.ts:508-513`). If `globalShortcut.register` throws on it (UNVERIFIED), the loop at `:240-385` aborts and later hotkeys are not registered.
- `attachByTitle` is guarded to run once per process: `main/src/windowing/GameWindow.ts:76-87`.
- The hook is never stopped on quit (no `uIOhook.stop` in `main/src`).

##### 6.5 Start-up cost

- OCR initialisation is on the critical path. `Shortcuts.create` awaits worker creation, Tesseract WASM, OpenCV WASM and the Heist template before the host-config handler is registered, before the hook starts, before the server listens and before the overlay page loads: `main/src/main.ts:110-183`, `main/src/shortcuts/Shortcuts.ts:52`, `main/src/vision/link-worker.ts:36-39`, `main/src/vision/wasm-bindings.ts:10-19`. This happens whether or not OCR is enabled.
- There is no timeout and no worker `error`/`exit` listener (`main/src/vision/link-main.ts:14-15`). If the worker thread fails to start or dies during init, the awaited call never settles and start-up stops with only the tray icon (the tray is created earlier, `main/src/main.ts:79`).
- The first host config also loads the English or Russian model: `main/src/shortcuts/Shortcuts.ts:176-181`.
- `GameConfig` and `GameLogWatcher` probe default paths at first config: `main/src/host-files/GameConfig.ts:67-77`, `main/src/host-files/GameLogWatcher.ts:93-110`.

##### 6.6 OCR worker lifecycle and memory

- One worker for the life of the process; never terminated or restarted: `main/src/vision/link-main.ts:13-16`.
- Tesseract and OpenCV WASM instances stay resident from start-up: `main/src/vision/wasm-bindings.ts:14-18`.
- Language switching ends the previous Tesseract instance before initialising the next and deletes the model files from the in-memory filesystem afterwards: `main/src/vision/wasm-bindings.ts:37-57`. Two layers cache the current language independently: `main/src/vision/link-worker.ts:9,21-33` and `main/src/vision/wasm-bindings.ts:8,27`.
- `updateActions` forces the app language on every host config (`main/src/shortcuts/Shortcuts.ts:181`). If the item OCR language differs (for example Italian), every settings change is followed by a full model reload on the next item OCR (`main/src/vision/link-worker.ts:54`, `main/src/vision/wasm-bindings.ts:31-46`).
- Per item OCR: PNG encode on the main thread (`main/src/windowing/GameWindow.ts:161`), one copy (`main/src/vision/link-main.ts:43`), synchronous pure-JS PNG decode in the worker (`main/src/vision/image.ts:8`), a grayscale buffer, and a copy into the WASM heap that is freed right after `SetImage` (`main/src/vision/wasm-bindings.ts:66-73`). There is no `Clear()` after recognition, so Tesseract keeps the last frame until the next call (`main/src/vision/link-worker.ts:56-59`). Sizes and timings are UNVERIFIED (nothing was run).
- If init failed silently, every later OCR call rejects and is reported as `capture-failed` (bug B-12).

##### 6.7 Clipboard races

- Clear-after-copy ordering: bug B-19.
- Restore after 120 ms regardless of whether the game consumed the paste: S-12.
- On Linux the clipboard is overwritten with a sentinel before every price check, and stays that way on failure unless restore is enabled: `main/src/shortcuts/HostClipboard.ts:59-69`, `:90-93`.
- If the clipboard already held item text, the saved "previous" value is replaced by an empty string, so restore writes an empty clipboard: `main/src/shortcuts/HostClipboard.ts:57-60`, `:82-84`.
- A second hotkey press resets the shared `elapsed` counter, so the 500 ms limit is not a hard bound under key repeat: `main/src/shortcuts/HostClipboard.ts:39`, `:87-88`.
- `restoreShortly` drops the callback entirely while a previous restore is pending, so a chat or stash action within 120 ms of another is silently ignored: `main/src/shortcuts/HostClipboard.ts:113-115`.

---

#### 7. Architectural weaknesses and technical debt

| # | Weakness | Location | Smallest viable change |
|---|---|---|---|
| A-1 | The privileged control plane is an open local web server. | `main/src/server.ts:81-88`, `:96-105` | Generate a random token per launch; put it in the URL the overlay loads and the tray "Open in Browser" link; reject HTTP requests and WebSocket upgrades without it. Also reject requests whose `Host` is not `localhost:<port>` or `127.0.0.1:<port>` and upgrades with a foreign `Origin`. |
| A-2 | Four modules attach independent `request` listeners with prefix checks; nothing owns 404s or errors. | `main/src/server.ts:21-46`, `:119-129`; `main/src/proxy.ts:24`; `main/src/host-files/file-uploads.ts:10,18` | One dispatcher that parses the URL once, routes by pathname, attaches `error` handlers to streams, and ends unmatched requests with 404. |
| A-3 | File paths are built from raw URLs. | `main/src/server.ts:29,45`; `main/src/host-files/file-uploads.ts:13-15` | `path.resolve` the candidate and require it to start with the base directory; strip the query string first. |
| A-4 | Event payloads are trusted casts; types exist only at compile time. | `main/src/server.ts:100`; `ipc/types.ts:83-110` | Validate in main at the four handlers that touch the OS: host config paths, `write-data`, `save-config`, `user-action`. |
| A-5 | Key logging is global and feeds a broadcast log. | `main/src/shortcuts/Shortcuts.ts:97-109` | Add `if (!this.poeWindow.isActive) return;` to both handlers. |
| A-6 | Host-config application is one un-isolated sequence with un-awaited steps and an ordering dependency (game config is read after shortcuts are computed). | `main/src/main.ts:119-176` | Await `gameConfig.readConfig` before `updateActions`; wrap each step in its own try/catch that logs. |
| A-7 | Window targeting is one-shot and cached, including failure results. | `main/src/windowing/GameWindow.ts:45,76-89` | While the result is `fallback`, `ambiguous` or `unavailable`, re-run detection on a timer and call `attachByTitle` only once a target is found. |
| A-8 | OCR, including a PoE 1 Heist feature and OpenCV, is initialised eagerly on the start-up path. | `main/src/shortcuts/Shortcuts.ts:52`; `main/src/vision/link-worker.ts:36-39` | Create and initialise the worker on first OCR use; add `error`/`exit` listeners that reject pending calls. |
| A-9 | Duplicate language state and a forced language reset on every config. | `main/src/vision/link-worker.ts:9,21-33`; `main/src/vision/wasm-bindings.ts:8,27`; `main/src/shortcuts/Shortcuts.ts:181` | Delete the `updateOptions` call at `Shortcuts.ts:181`; each OCR call already ensures its language. |
| A-10 | Logger is an unbounded string with no persistence. | `main/src/RemoteLogger.ts:4-15` | Cap history (for example keep the last N kilobytes). |
| A-11 | `FileWriter` mixes fire-and-forget async calls with synchronous state checks. | `main/src/host-files/FileWriter.ts:43-58`, `:136-161`, `:170-191` | Await `openChannel` before `writeLine`; create the directory in `openChannel`; await `write` and `close`. |
| A-12 | Module-level side effects (server creation, `app.getPath` at import) make main code hard to test; main has no test script and its few tests live under the renderer. | `main/src/server.ts:14-18`; `main/package.json:5-14`; `renderer/specs/host-clipboard.test.ts:8` | No change required now; if main tests are added, export a `createServer()` factory. |
| A-13 | Platform branches are spread across modules while the port interfaces cover only input and item text. | `main/src/shortcuts/HostClipboard.ts:59-69`; `main/src/shortcuts/text-box.ts:24,70`; `main/src/windowing/WidgetAreaTracker.ts:18-58`; `main/src/platform/GameServices.ts:36-40` | None needed; note that `GamePlatformPorts.gameWindow` is declared but never injected (`main/src/shortcuts/Shortcuts.ts:50`). |
| A-14 | Leftovers from upstream and PoE 1: dead `official` flag, dead `test-only` path, PoE 1 log path on macOS, Heist OCR, `apt-data`/`csv-data` names. | `main/src/proxy.ts:28-31`; `main/src/shortcuts/Shortcuts.ts:382-384`; `main/src/host-files/GameLogWatcher.ts:26-32`; `main/src/host-files/FileWriter.ts:13-18` | Remove the dead branches; leave directory names (changing them breaks existing installs). |
| A-15 | `--listen` parsing is positional string splitting. | `main/src/server.ts:134-139` | Guard the missing `=` and document the security effect of non-loopback values in `docs/cmd-flags.md`. |
| A-16 | macOS start-up gate runs before `ready` and delays handler registration. | `main/src/main.ts:31-78` | Replace `app.on("ready", ...)` with `app.whenReady().then(...)` and run the permission gate inside it. |

---

#### 8. Bug inventory

All "not reproduced, from source reading" unless stated.

| # | Location | Why it is a bug | Severity |
|---|---|---|---|
| B-1 | `main/src/main.ts:69`, `:78` | On macOS the `ready` listener is registered only after the Accessibility flow finishes. When the dialog path is taken, that takes seconds of real time with the event loop running; `ready` will already have been emitted and `app.on("ready")` does not replay it, so tray, server and overlay are never created. The process then holds the single-instance lock (`:21-23`), so a second launch exits silently. Applies only to launches where permission is initially missing. The Electron timing is UNVERIFIED; needs a macOS first-run test. | High (macOS first run) if confirmed |
| B-2 | `main/src/main.ts:182` | `os.release` is interpolated without being called, so the log line contains the function's string form instead of the OS release. Provable from the line itself. | Low |
| B-3 | `main/src/host-files/GameLogWatcher.ts:72-91` | Turning log reading off closes the watcher but leaves `_wantedPath` set. Turning it on again with the same path hits `else return` at `:89-91`; the log is not watched again until the path changes or the app restarts. The same early return means a failed open (`:123-125`) is never retried. | Medium |
| B-4 | `main/src/host-files/GameLogWatcher.ts:139-146` | Each 64 KB read is decoded and split on its own. A line or a multi-byte character that straddles a chunk boundary is emitted as two broken lines; an unterminated last line is emitted as if complete. Most visible on re-parse, which reads the whole file from offset 0 (`:59-61`). | Low to medium |
| B-5 | `main/src/host-files/GameLogWatcher.ts:135-158` | A rejected `file.read` leaves `isReading` true forever; later changes and re-parse requests are ignored (`:57-66`, `:129`). Truncation or replacement of the log file is also not handled: the offset stays beyond the new end. | Low |
| B-6 | `main/src/server.ts:29,45`; `main/src/host-files/file-uploads.ts:13-15` | A request for a missing file emits an unhandled stream `error`: an `uncaughtException` log entry is written and the response is never ended. Query strings are not stripped, so `/index.html?x` is treated as a file name. Requests such as `/configx`, `/proxy`, or `PUT /uploads/x` match no listener and hang (`main/src/server.ts:22-27`, `:120`). | Low |
| B-7 | `main/src/server.ts:134-136` | `--listen` without `=` makes `split("=")[1]` undefined and the next `.split` throws; `startServer` rejects inside the start-up timer and the overlay never loads (`main/src/main.ts:180-183`). IPv6 literals cannot be expressed because the value is split on `:`. | Low |
| B-8 | `main/src/shortcuts/Shortcuts.ts:183-219`, `:382-384` | The `test-only` action for the copy chord is pushed, then removed by the filter at `:219` because its shortcut is in `allShortcuts` (`:206`). The availability probe at `:382-384` can never run. | Low |
| B-9 | `main/src/main.ts:160-172`; `main/src/shortcuts/Shortcuts.ts:183-186` | `updateActions` computes the reserved copy chord from `gameConfig.showModsKey` before `readConfig` has run for the first time, so the first computation uses the default `Alt`. The key actually pressed is read at press time (`main/src/shortcuts/Shortcuts.ts:359`), so the effect is limited to the reserved-chord check. | Low |
| B-10 | `ipc/HostEnvironment.ts:47`, `:69`, `:119-121` | `cloudProvider` is set if any enumerated window title matches, not the selected one, and `\bgfn\b` matches unrelated titles. A native session with an unrelated matching window is logged and hinted as GeForce NOW (`main/src/main.ts:127-141`). | Low |
| B-11 | `ipc/HostEnvironment.ts:26-30`, `:61-79` | Any window whose title contains "Path of Exile" counts as a game window: a browser tab on the trade site, a chat channel, a folder. One such window with no game running is "detected" and the overlay is attached to it for the rest of the process (`main/src/windowing/GameWindow.ts:45`); one plus the game is "ambiguous". | Medium |
| B-12 | `main/src/windowing/GameWindow.ts:147-156` | Screenshot source is the first window whose title contains the resolved title. With the default title, any other window containing "Path of Exile 2" can be captured instead of the game. | Low to medium |
| B-13 | `main/src/windowing/GameWindow.ts:45`; `ipc/HostEnvironment.ts:100-104` | If no game window exists when the first host config arrives, the result `fallback` is cached. A window that appears later is used only if its title matches the default; a GFN client window would not be picked up until restart. | Medium for GFN |
| B-14 | `main/src/AppUpdater.ts:38-41`, `:60-62` | On macOS `autoDownload` stays true while the reason is reported as `not-supported`. The download attempt with a dmg-only build (`main/electron-builder.yml:31-34`) is expected to fail and the `error` event would replace the `update-available` state. Library behaviour UNVERIFIED. | Low |
| B-15 | `main/src/vision/link-main.ts:20-22`; `main/src/shortcuts/Shortcuts.ts:417-422` | OCR init failures are swallowed; later calls fail inside the worker and the user is told `capture-failed`, which the UI explains as a screen-capture or window-title problem (`renderer/public/data/en/app_i18n.json:29`). | Low |
| B-16 | `main/src/host-files/FileWriter.ts:43-58` | `openChannel` is not awaited, so the `writeLine` at `:54` runs while `clientLogFile` is still null and the event is dropped with an error log (`:148-153`). Each further event before the open resolves opens another handle in truncate mode (`:175-177`); earlier handles are overwritten in state and never closed (`:182-184`). The directory is created only for CSV sessions (`:95-97`). | Medium |
| B-17 | `main/src/vision/wasm-bindings.ts:12,17` | Module URLs are built as `"file://" + path`. A resource or user-data path containing `#`, `?` or `%` yields a wrong URL; init fails and is swallowed (B-15). The installer lets the user choose the directory (`main/electron-builder.yml:19-21`). | Low |
| B-18 | `main/src/windowing/OverlayWindow.ts:155-160` | The in-window key matcher checks `shift && alt` first, so Ctrl+Shift+Alt+X is reported as `Shift + Alt + X`. The canonical form is `Ctrl + Shift + Alt + X` (`ipc/KeyToCode.ts:234`). An overlay key with three modifiers never matches inside the overlay, and a `Shift + Alt` key also fires with Ctrl held. | Low |
| B-19 | `main/src/shortcuts/Shortcuts.ts:307-364`; `main/src/shortcuts/HostClipboard.ts:56-69` | The clipboard clear (or Linux sentinel write) sits after the first `await`, so it runs after the copy keys have been injected. If the game writes the clipboard before that microtask, the fresh item text is erased and the poll times out. The window is the remainder of one synchronous callback, so the chance is small. | Low |
| B-20 | `main/src/server.ts:106-112` | When one client remains after a close, main emits `used-recently` with `isOverlay: true` without knowing whether the remaining client is the overlay; with `--no-overlay` or a closed overlay this makes `wasUsedRecently` true for a browser client (`main/src/windowing/OverlayWindow.ts:33-35`). | Low |
| B-21 | `main/src/host-files/ConfigStore.ts:24-30` | Any read error is reported as "no config". Whether the renderer then writes defaults over the existing file is UNVERIFIED (renderer logic not reviewed); if it does, a transient read error loses the user's configuration. | Medium if confirmed |
| B-22 | `main/src/host-files/ConfigStore.ts:35-38` | After one temporary save the path stays `config.json.tmp` for the rest of the process, including later non-temporary saves. May be intended; the intent is not stated in the source. | Low |
| B-23 | `main/src/proxy.ts:57-63` | Upstream `content-length` is forwarded while `content-encoding` is removed. If an upstream sends a length for a compressed body, the forwarded length is wrong. Whether Electron exposes the header in that case is UNVERIFIED. | Low |
| B-24 | `main/src/shortcuts/Shortcuts.ts:324-331` | N hotkey presses that shared one clipboard poll each start their own capture and OCR; results arrive late and in order, each replacing the previous draft with a stale `position`. | Low to medium on GFN |
| B-25 | `main/src/host-files/file-uploads.ts:22-27` | When the size limit trips, the request is destroyed and no response is sent; the limit is checked before appending, so one extra chunk is accepted. | Low |

### Appendix 2. Renderer, data pipeline, tests


Source: `origin/master` at `19537de1aefa6b3abdb9bf4512ee5fc06acef578` (`git rev-parse origin/master`). Read with `git show` / `git ls-tree` / `git grep` only. Nothing was run (no app, tests, builds). All paths are repo-relative; `path:line` refers to that commit. "UNVERIFIED" marks an inference not provable from the tree. All bug reproduction statuses are "from source reading" unless stated.

Abbreviations: `R/` = `renderer/src/`, `PT` = `R/web/price-check/trade/pathofexile-trade.ts`, `P` = `R/parser/Parser.ts`.

---

#### 1. Renderer architecture

##### Entry point
- `R/main.ts:7-28`: one async IIFE. Order: `initConfig()` (8) -> `I18n.init(lang)` (9) -> `Data.init(lang)` (10) -> `Host.init()` (11) -> language watcher (13-19) -> `createApp(App).mount` (21-23). No `try/catch`; any rejection before line 21 leaves the app unmounted (see B4).
- `R/web/App.vue:1-9` renders only `OverlayWindow`.
- Counts (`git ls-tree -r --name-only origin/master -- renderer/src | grep -c`): 94 `.vue`, 65 `.ts`.

##### Main-process transport (`R/web/background/IPC.ts`, `ipc/types.ts`)
- WebSocket via Sockette to `ws://<host>/events` (`IPC.ts:25`); messages are JSON `{name, payload}` (`IPC.ts:27`, `43`). Incoming JSON is not validated (`IPC.ts:27`).
- Events are re-dispatched on a local `EventTarget` (`IPC.ts:11`, `34-40`); `onEvent` returns an `AbortController` (`IPC.ts:46-63`). Non-Electron (browser) clients ignore `MAIN->OVERLAY::*` (`IPC.ts:51-53`, `88-90`).
- HTTP side channels: `GET /config` (`IPC.ts:65-72`), `POST /uploads/<name>` (`IPC.ts:74-82`), `fetch('/proxy/<url>')` (`IPC.ts:84-86`). The proxy host allowlist lives in the main process (`main/src/proxy.ts:5-19`, rejection at `:31`).
- Event contract: `IpcEvent` is a union of 20 event types (`ipc/types.ts:83-105`); payload typing via `IpcEventPayload` (`ipc/types.ts:107-110`). `MAIN->CLIENT::item-text` carries `clipboard`, optional `ocrDraft`, `ocrError`, `ocrSuggestion`, `hostEnvironment` (`ipc/types.ts:190-203`).
- `selfDispatch` is also used to inject events locally: manual paste (`R/web/overlay/WidgetMenu.vue:189-192`), fallback retry (`R/web/price-check/fallback/ReloadTradeData.vue:80-88`).
- `Host.logs` is a string appended on every log entry, never truncated (`IPC.ts:13`, `18-20`).

##### Widget system (`R/web/overlay`)
- Registry: 12 components pushed into `registry.widgets` (`widget-registry.ts:27-38`); lookup by `wmType` (`widget-registry.ts:21-23`). Each component exposes a static `widget: WidgetSpec` (`widgets.ts:10-16`; example `R/web/item-check/WidgetItemCheck.vue:19-56`) with `instances: "single" | "multi"`.
- Widget state is plain config data (`widgets.ts:1-8`: `wmId`, `wmType`, `wmWants`, `wmZorder`, `wmFlags`). Default widgets are built from the registry (`R/web/Config.ts:228-246`).
- `OverlayWindow.vue` renders one `<component :is>` per config widget (`:13-20`), owns the `WidgetManager` and provides it as `"wm"` (`:335-346`; interface `interfaces.ts:5-16`): `show/hide/remove/bringToTop/create/setFlag` (`:194-247`). Visibility rules: `:249-273`; overlay render state pushed to main (`:284-295`).
- Config is saved on window blur (`:114-118`) and when an exclusive non-settings widget closes (`:312-326`, marked "TODO: hack").

##### Config store and migrations (`R/web/Config.ts`)
- Store: module-level `shallowRef` holding a deep-reactive clone (`:13`, `26-29`); `AppConfig()` accessor (`:16-24`).
- Current `configVersion`: **39** (`:175`).
- `upgradeConfig` (`:253-739`) is a linear chain of 35 `if (config.configVersion < N)` blocks (`git show origin/master:renderer/src/web/Config.ts | grep -cE 'if \(config\.configVersion < [0-9]+\)'` = 35), each mutating in place and then setting the version. Irregularities:
  - no step 20: `< 19` is followed by `< 21` (`:502-515`);
  - step `< 33` sets version 34, with the comment "why is this one higher?" (`:682-692`); there is no `< 34` block;
  - three unversioned fix-ups run on every load (`:517-532`);
  - `itemCopyMode` is re-validated on every load via `getItemCopyMode` (`:706-717`, `ipc/itemCopyMode.ts:5-12`).
- No handling of a config newer than the app (commented-out dialog, `:80-86`). Unparseable JSON silently falls back to defaults and saves as temporary (`:72-78`); main then writes to `config.json.tmp` for the rest of the session (`main/src/host-files/ConfigStore.ts:35-38`).
- `saveConfig` skips saving while an exclusive widget is shown and deduplicates by deep-equal (`:31-51`). Main re-broadcasts every save (`ConfigStore.ts:15-21`), and the renderer replaces the whole reactive config on that broadcast (`Config.ts:61-64`).
- `getConfigForHost` flattens widget hotkeys into `HostConfig.shortcuts` (`:741-898`). `screenOcrLanguage: "auto"` resolves to the app language (`:888-891`).

##### Parser pipeline (`R/parser/Parser.ts`, 2303 lines)
- `parseClipboard` (`P:189-230`): split text into sections on `--------` (`P:266-285`), parse the name plate (`P:573-662`), then run the ordered `parsers` array (`P:132-187`). Rule (`P:206-222`): each parser consumes at most one section, each section is consumed by at most one parser. Any thrown exception becomes `err("item.parse_error")` (`P:226-229`).
- Ordered stages (53 entries, `P:133-186`):
  1. name/identity: `parseUnidentified`, virtual `parseSuperior`, `parseExceptional`, `parseRuneforged` (empty body, `P:1651-1664`), `parseSynthesised`, `parseCategoryByHelpText`, virtual `normalizeName`, virtual `findInDatabase` (`P:133-140`);
  2. properties: `parseItemLevel`, `parseRequirements`, `parseTalismanTier`, `parseGem`, `parseArmour`, `parseWeapon`, `parseCaster`, `parseFlask`, `parseJewelery`, `parseCharmSlots`, `parseSpirit`, `parsePriceNote`, `parseTimelostRadius`, `parseStackSize`, `parseCorrupted`, `parseFoil`, `parseInfluence`, `parseMap`, `parseWaystone`, `parseSockets`, `parseAugmentSockets`, `parseHeistBlueprint`, `parseTrials`, `parseAreaLevel`, `parseAtzoatlRooms`, `parseMirroredTablet`, `parseFilledCoffin`, `parseMirrored`, `parseSanctified`, `parseSentinelCharge`, `parseLogbookArea` x3 (`P:142-174`);
  3. modifiers: `parseModifiers` x5, labelled enchant / augment / implicit / grant skill / explicit (`P:175-179`);
  4. virtual post-processing: `transformToLegacyModifiers`, `parseFractured`, `parseBlightedMap`, `applyAugmentSockets`, `applyElementalAdded`, `pickCorrectVariant`, `calcBasePercentile` (`P:180-186`).
- Item lookup order in `findInDatabase`: `ITEM_BY_REF` -> `ITEM_BY_TRANSLATED` -> `TRADE_ITEM_BY_REF` (live trade-site list) -> `err("item.unknown")` (`P:335-383`).
- Wrong-language detection uses a hard-coded 11-entry `LANGUAGE_DETECTOR` (`P:57-124`, used at `P:586-593`).
- **Advanced vs plain text.** The pipeline's modifier stage is `parseModifiers`, which returns `SECTION_SKIPPED` unless the section contains a line ending in ` (enchant)` / ` (rune)`, a `Grants Skill` line, or a `{ ... }` mod-info line (`P:1309-1319`; `isModInfoLine` at `R/parser/advanced-mod-desc.ts:170-172`). A plain-text variant, `parseModifiersPoe2` (`P:1229-1296`), exists but is not in the `parsers` array; its only caller is `R/web/price-check/filters/fill-augments.ts:93` (`git grep -n parseModifiersPoe2 origin/master -- renderer/src`). Consequence: see B1.
- The copy mode itself is a main-process concern (`ipc/types.ts:23`, `main/src/shortcuts/CopyInput.ts:10-15`); the renderer only stores and forwards it (`Config.ts:136`, `879`). The UI hint says plain copy needs the in-game "Advanced Mod Descriptions" option to include modifier details (`renderer/public/data/en/app_i18n.json:419`).
- **OCR drafts.** Main sends `item-text` with `ocrDraft: true`; `PriceCheckWindow.vue` shows an editable draft with a free-text item class and a rarity select (`R/web/price-check/PriceCheckWindow.vue:72-114`, `360-367`). On submit, `createClipboardFromOcr` (`P:232-264`) synthesises: item-class line, rarity line, OCR line 1, OCR line 2, one `--------`, then all remaining lines as a single section (`P:256-263`). It returns `undefined` for an empty class or fewer than 2 lines (`P:242`). Rarity is limited to Normal/Magic/Rare/Unique (`P:244-249`). The item-class value is never read by the parser, only its prefix is checked (`P:579`).
- OCR fallback is triggered in main only for target `price-check` (`main/src/shortcuts/Shortcuts.ts:324-325`).

##### Price-check pipeline
1. `item-text` event -> `PriceCheckWindow.vue:326-387` -> `handleItemPaste` (`:389-418`) -> `parseClipboard`.
2. `CheckedItem.vue:147-210` builds presets with `createPresets` (`R/web/price-check/filters/create-presets.ts:14-114`): item filters from `createFilters` (`filters/create-item-filters.ts:40`), stat filters from `initUiModFilters` / `createExactStatFilters` (`filters/create-stat-filters.ts:222`, `38`).
3. API choice: `apiToSatisfySearch` returns `"trade"` or `"bulk"` (`trade/common.ts:26-45`).
4. Trade: `useTradeApi().search` (`trade/trade-api.ts:51-129`) -> `createTradeRequest` (`PT:567-1253`) -> `POST /api/trade2/search/<league>` (`PT:1257-1299`) -> `GET /api/trade2/fetch/<ids>?query=` in batches of 10 (`PT:1301-1334`); first two batches in parallel, then on demand up to 100 results (`trade-api.ts:13`, `74-125`).
5. Bulk: `POST /api/trade2/exchange/<league>` (`trade/pathofexile-bulk.ts:67-106`).
6. Rate limiting: per-endpoint limiter sets start at 1 request / 5 s (`trade/common.ts:51-57`) and are rebuilt from `x-rate-limit-*` response headers (`common.ts:59-148`), with the user-set `apiLatencySeconds` added to each window (`common.ts:81-82`, `93`). `preventQueueCreation` throws `Retry after N seconds` when the estimated wait is >= 1500 ms (`common.ts:150-171`). Waiting: `RateLimiter.waitMulti` (`trade/RateLimiter.ts:43-66`).
7. Cache: in-memory, key = SHA-1 of the JSON request, fixed 300 s TTL (`trade/Cache.ts:4`, `10-22`, `30-32`).
8. poe.ninja data is not fetched from poe.ninja: it comes from `api.exiledexchange2.dev/proxy/...` (`R/web/background/Prices.ts:173`, `193`, `200`), only for a listed league on realm `pc-ggg` (`Prices.ts:160`). Lookups are substring searches on the raw JSON blob (`Prices.ts:264-291`). Refresh: 31 min update interval, 4 min retry tick, 20 min interest window (`Prices.ts:62-64`, `436-438`).
9. poeprices.info: code exists (`R/web/price-check/price-prediction/poeprices.ts:31-90`) but the component is commented out of the template (`CheckedItem.vue:4`); the setting checkbox still exists (`R/web/price-check/settings-price-check.vue:139`).
10. Leagues: `GET <tradeHost>/api/trade2/data/leagues` (`R/web/background/Leagues.ts:46-79`).

##### Localisation model
- Languages with full data in `renderer/public/data` (`git ls-tree -r -l origin/master -- renderer/public/data`): `en`, `ru`, `cmn-Hant`, `ko`, `ja`, `de`, `es`, `pt`, `fr`, each with `app_i18n.json`, `client_strings.js`, `items.ndjson`, `stats.ndjson`. `th` has only `app_i18n.json` and is not selectable (`Config.ts:161`, `R/web/settings/general.vue:6-14`).
- UI strings: vue-i18n, `en` always loaded as fallback, one extra locale loaded on demand (`R/web/i18n.ts:7-19`, `25-41`).
- Client strings: dynamic `import()` of `data/<lang>/client_strings.js` (`R/assets/client-string-loader.ts:3-11`); `CLIENT_STRINGS_REF` is always English (`R/assets/data/index.ts:287`).
- Items / stat translations: `items.ndjson`, `stats.ndjson` fetched as text plus four `*.index.bin` files per language (`index.ts:157-176`, `220-239`); language switch reloads all of it and the trade data (`index.ts:318-324`, `main.ts:13-19`).
- Trade host per language: `poeWebApi()` (`Config.ts:92-117`).
- **Italian:** no `renderer/public/data/it` directory; `"it"` is absent from the app-language type (`Config.ts:161`), the index builder (`R/assets/make-index-files.mjs:7`), the language detector (`P:57-124`) and the generator (`dataParser/src/constants/lang.py:3`, `21-31`). `"it"` exists only as an OCR recognition language (`Config.ts:149`, `general.vue:75`). Italian OCR output therefore cannot be parsed or mapped to trade data with what is on `origin/master`. Whether the game client ships Italian at all is UNVERIFIED (the generator's list of in-game languages, `lang.py:4-6`, has no Italian).
- OCR and copy-mode UI strings exist only in English: `grep -c '"ocr_'` gives 13 for `en/app_i18n.json` and 1 for each of the other 9 files; `grep -c item_copy_mode` gives 4 for `en`, 0 elsewhere. Other locales fall back to English (`i18n.ts:10-11`).

---

#### 2. Data pipeline

##### What `dataParser` generates
- Per language: `output/<lang>/stats.ndjson`, `output/<lang>/items.ndjson`, `output/<lang>/client_strings.js` (`dataParser/src/main.py:52-83`). With `--push`, the three files are copied into `<main-repo-path>/renderer/public/data/<lang>/` (`main.py:86-99`).
- A second entry point, `dataParser/src/create-styles.py`, and `output/css/*.user.css` (3 files) are also committed; not reviewed.

##### Sources
- Game files: `GameDataProvider.run_export` shells out to `pathofexile-dat` in `data/vendor` (`dataParser/src/providers/game_api.py:12-19`), configured by `dataParser/data/vendor/config.json` (hard-coded Windows Steam path at `:2`, 23 stat-description files `:4-26`, 9 translations `:28-38`, 28 tables per `grep -n '"name"'`).
- Trade site: `TradeApiProvider.pull` fetches `/api/trade2/data/{filters,stats,items,static}` per language through `cloudscraper` (`dataParser/src/providers/trade_api.py:25-73`, `dataParser/src/constants/urls.py:13-30`) into `data/json/<lang>/`.
- Assembly: `NdBuilderService.build_stats_ndjson` / `build_items_ndjson` (`dataParser/src/services/nd_builder_service.py:58`, `296`), `ClientStringsBuilder.build` (`dataParser/src/services/client_strings_builder.py:29-54`) from constants in `dataParser/src/constants/client_string_data.py`.

##### How it is run
- `python ./src/main.py` from `dataParser/`, flags `--pull`, `--image-mode`, `--push`, `--main-repo-path` (`dataParser/README.md:3-9`, `main.py:102-128`). Default `--main-repo-path` is `../exiled-exchange-2`, a sibling checkout (`main.py:121`).
- README states development happens in a different private repo and this copy may be stale (`dataParser/README.md:13`); `copymain.sh` rsyncs from that repo (`dataParser/copymain.sh:3-7`).
- No workflow runs the generator or its tests (section 3).

##### What is committed
- Shipped data: `renderer/public/data/<9 langs>/{app_i18n.json,client_strings.js,items.ndjson,stats.ndjson}`, `th/app_i18n.json`, `item-drop.json`, `item-drop.jsonc`, `patrons.json`, `remnants.json`. Total 24,353,756 bytes (`git ls-tree -r -l origin/master -- renderer/public/data | awk '{s+=$4} END{print s}'`).
- Generator copies: `dataParser/output/<9 langs>/{client_strings.js,items.ndjson,stats.ndjson}`.
- Stray: `dataParser/src/output.ndjson` (1,603,696 bytes) and `dataParser/src/output_i.ndjson` (766,529 bytes), referenced nowhere (`git grep -n -E 'output(_i)?\.ndjson' origin/master -- dataParser/src dataParser/tests docs renderer/src main` returns nothing).
- Not committed: generator inputs. `dataParser/data/json/<lang>/` and `data/vendor/{files,tables}` hold only `.gitkeep`; there is no `data/json/fr/.gitkeep` although `fr` is a generated language (`git ls-tree -r --name-only origin/master -- dataParser/data`).
- Not committed: index files. `*.bin` is ignored (`.gitignore:31`, `renderer/public/data/.gitignore`).

##### How index files are built
- `npm run make-index-files` -> `node src/assets/make-index-files.mjs` (`renderer/package.json:13`), run from `renderer/` (relative paths, `make-index-files.mjs:18`, `54`).
- For each of 9 hard-coded languages (`make-index-files.mjs:7`): `stats-ref.index.bin` (FNV-1a-32 of `stat.ref` -> line byte offset) and `stats-matcher.index.bin` (hash of every `matcher.string` and `matcher.advanced`) (`:17-70`); `items-name.index.bin` and `items-ref.index.bin` keyed on `namespace::name` / `namespace::refName`, first line per `namespace::refName` only (`:73-128`). Format: sorted `Uint32Array` pairs `[hash, offset]`.
- Runtime lookup: binary search then `JSON.parse` of the line at that offset (`R/assets/data/index.ts:95-115`, `178-205`, `241-274`).
- The build script does not detect hash collisions (`make-index-files.mjs:26-41`, `87-97`).

##### Manual steps
1. Install Python deps by hand: no requirements/lock file exists (`git ls-tree --name-only origin/master dataParser/`; `pyproject.toml` holds only pytest config, `dataParser/pyproject.toml:1-2`). Third-party imports in `dataParser/src`: `pandas`, `numpy`, `tqdm`, `cloudscraper` (`git grep -h -E '^(import|from) ' origin/master -- dataParser/src`).
2. Install `pathofexile-dat` (not declared anywhere) and edit the Steam path (`config.json:2`).
3. Run with `--pull --push --main-repo-path <path>`.
4. Run `npm run make-index-files` in `renderer/` (dev and CI both need it; CI does it at `.github/workflows/test.yml:48-49`, `main.yml:25-26`).
5. Commit data. `app_i18n.json` files are hand-maintained (not produced by `main.py`).

##### Drift points (generator vs shipped data vs renderer)
| # | Drift | Evidence |
|---|---|---|
| D1 | The committed generator cannot produce the shipped `client_strings.js`. 19 keys present in shipped files and required by the renderer's `TranslationDict` are defined nowhere in `dataParser/src`: `ARMOUR_TAG`, `ATTACK_TAG`, `ATTRIBUTE_TAG`, `CASTER_TAG`, `CHAOS_TAG`, `COLD_TAG`, `CORRUPTED_MODIFIER`, `ENCHANT_MODIFIER`, `ENERGY_SHIELD_TAG`, `EVASION_TAG`, `FIRE_TAG`, `LIFE_TAG`, `LIGHTNING_TAG`, `MANA_TAG`, `MINION_TAG`, `PHYSICAL_TAG`, `SPEED_TAG`, `WAYSTONE_EFFECTIVENESS`, `WAYSTONE_MONSTER_RARITY`. | Key diff of `dataParser/output/en/client_strings.js` (139 keys) vs `renderer/public/data/en/client_strings.js` (156 keys) by `grep -oE '^[[:space:]]+[A-Z_0-9]+:'` + `comm`; `git grep -c '"<KEY>"' origin/master -- dataParser/src` = 0 files for each of the 19. Renderer uses them at `R/assets/data/index.ts:353-386`, `R/parser/advanced-mod-desc.ts:128`, `P:479-493`. Running the committed generator with `--push` would overwrite shipped files (`main.py:96-99`) and drop these keys. |
| D2 | Generator still emits 2 keys the renderer no longer declares: `ITEM_RUNEFORGED`, `WAYSTONE_GOLD`. | `dataParser/src/constants/client_string_data.py:201`, `281`; `R/assets/data/interfaces.ts:250` (commented out). |
| D3 | All 27 `dataParser/output/*` files differ from their shipped counterparts. | `git rev-parse origin/master:<path>` blob-hash comparison: 27/27 DIFF. Last commits: `dataParser/output` 2026-05-08 (`9ebb3e76`), `renderer/public/data/en/items.ndjson` 2026-09-05 (`572c1925`). |
| D4 | Table lists disagree: `SoulCoresPerClass.json` is a generator constant but not exported by `config.json`; `NPCTextAudio`, `NPCs`, `WorldAreas`, `MonsterVarieties` are exported but not in the generator's table type. | `dataParser/src/constants/filenames.py:19-45`, `66`; `config.json` table names. |
| D5 | Language list is hard-coded in 7 places with no shared source. | `Config.ts:161`; `general.vue:6-14`; `make-index-files.mjs:7`; `P:57-124`; `R/web/item-check/hotkeyable-actions.ts:7-17`; `dataParser/src/constants/lang.py:21-31`; `config.json:28-38`. |
| D6 | Trade hosts differ: generator uses `poe.game.daum.net` for Korean, the app and proxy allowlist use `poe.kakaogames.com`. | `dataParser/src/constants/urls.py:16`; `Config.ts:105`; `main/src/proxy.ts:9`. |
| D7 | Renderer depends on the generator's exact JSON spacing and key order: it finds records by substring, e.g. `'": "GEM"'`, `'"craftable": {"category": "SoulCore"}'`, `'"tags": ["catalyst"'`. A serialisation change silently empties these sets. | `R/assets/data/index.ts:210-212`, `215`, `328`, `342-345`; produced by default `json.dumps` separators (`main.py:57`, `65`). |
| D8 | `CATALYST_TO_TAG` is a hand-written 13-key map indexed by generated data; an unknown catalyst tag throws inside `parseQualityNested` and turns every quality ring/amulet/jewel into `item.parse_error`. Currently in sync (13 distinct tags in `en/items.ndjson`). | `index.ts:352-370`; `P:962-973`; `P:226-229`. |
| D9 | Stat regression guard is disabled: missing stats are only `console.log`ged. | `index.ts:297-314` (throws commented out). |
| D10 | Row counts differ between languages: `en/stats.ndjson` 2526 lines, `ru/stats.ndjson` 2524 lines (`git show ... | wc -l`). Cause not determined. | counts above |
| D11 | Generator failures do not stop the build: export errors and non-200 trade responses are logged only, so stale inputs are reused. | `game_api.py:18-19`; `trade_api.py:70-73`. |
| D12 | The OCR path duplicates the item-class / rarity prefixes in code instead of using client strings. In sync today for all 9 languages (compared `LANGUAGE_DETECTOR` with `ITEM_CLASS` / `RARITY` in each `client_strings.js`). | `P:57-124`, `P:250-254`. |

---

#### 3. Automated test inventory

##### Renderer specs (vitest)
Command per file: `git -C <repo> show origin/master:<file> | grep -cE '^[[:space:]]*(it|test)(\.(each|skip|only|todo|concurrent))*[[:space:]]*[(\`]'`. An `it.each` block counts once (it expands to more cases at run time). 32 spec files, 179 occurrences in total.

| File (`renderer/specs/`) | Count | of which `.each` | Area |
|---|---|---|---|
| `Parser/advanced-mod-desc.test.ts` | 6 | 6 | `parseModType`, `parseModInfoLine` |
| `Parser/augment.test.ts` | 17 | 2 | `determineAugments`, BFS, `parseAugmentSockets`, `applyAugmentSockets` |
| `Parser/example.test.ts` | 2 | 0 | placeholder `sum(1,2)` and a bare `init("en")` (`:4-15`) |
| `Parser/fractureParsers.test.ts` | 2 | 0 | `parseFractured` |
| `Parser/integration.test.ts` | 6 | 0 | `parseClipboard` on 4 English fixtures; `createClipboardFromOcr` (2) |
| `Parser/magic-name.test.ts` | 12 | 0 | `magicBasetype`, `en` and `cmn-Hant` |
| `Parser/mapParser.test.ts` | 2 | 2 | `parseWaystone` |
| `Parser/modifiersParsers.test.ts` | 8 | 2 | `parseModifiers`, advanced text only |
| `Parser/parsers.test.ts` | 10 | 3 | `itemTextToSections`, `parseWeapon`, `parseArmour`, `parseRequirements` |
| `Parser/sectionUnit.test.ts` | 6 | 4 | `parseUnidentified`, `parseTrials` |
| `Parser/skillGem.test.ts` | 8 | 1 | gem parsing, `isItemMissingItemClass`, `createFilters` for uncut gems |
| `Parser/stat-translation.test.ts` | 10 | 0 | `tryParseTranslation` |
| `copy-chord.test.ts` | 3 | 0 | `ipc/CopyChord` |
| `copy-input-adapter.test.ts` | 3 | 0 | `main/src/shortcuts/CopyInput.ts` |
| `data/dataLoader.test.ts` | 2 | 0 | `augmentsToLookup([])`, `STAT_BY_REF` presence for 12 refs |
| `host-clipboard.test.ts` | 2 | 0 | `main/src/shortcuts/HostClipboard.ts` |
| `host-environment.test.ts` | 11 | 3 | `ipc/HostEnvironment` (OS / GeForce NOW detection) |
| `item-copy-mode.test.ts` | 3 | 0 | `ipc/itemCopyMode` |
| `manual-item-text.test.ts` | 2 | 0 | `createManualItemTextPayload` |
| `ocr-image.test.ts` | 2 | 0 | `main/src/vision/image.ts` |
| `ocr-language.test.ts` | 4 | 0 | `main/ocr-languages.json`, `ipc/OcrLanguage` |
| `wait-until.test.ts` | 2 | 0 | `ipc/waitUntil` |
| `web/client-log.test.ts` | 18 | 12 | `useClientLog`; 2 are permanently skipped (`:1169`, `:1184`) |
| `web/item-check.test.ts` | 4 | 0 | `encodePoe2dbUri` |
| `web/library/libraryChaos.test.ts` | 1 | 1 | library `modFilter` |
| `web/price-check/filters/create-item-filters.test.ts` | 7 | 4 | unidentified filters, ascendancy-point calc |
| `web/price-check/filters/create-stat-filters.test.ts` | 2 | 2 | modifier count |
| `web/price-check/filters/missing-fracture-rules.test.ts` | 4 | 0 | `missing-fractured-rules.applyRules` |
| `web/price-check/filters/pseudo/index.test.ts` | 11 | 0 | `filterPseudoSources`, `filterPseudo` |
| `web/price-check/trade/pathofexile-trade.test.ts` | 4 | 0 | `parseFetchResult` tier labels only |
| `web/prices.test.ts` | 2 | 0 | `parseXchg`, `splitJsonBlob` |
| `web/useTradeApi.test.ts` | 3 | 1 | `useTradeApi` with the whole trade module mocked (`:14-20`) |

Test harness facts:
- `renderer/specs/vitest.setup.ts:7-20` replaces `@/web/Config` with a mock exposing only `AppConfig` and `TipsFrequency.Always`; no real `Config.ts` code runs in any spec.
- `vitest.setup.ts:95-122` mocks `Host`; trade `data/stats` and `data/items` come from fixtures `specs/data/*.json`.
- No DOM environment and no component-test library: `git grep -n -E 'playwright|cypress|spectron|wdio|@vue/test-utils|happy-dom|jsdom' origin/master -- renderer/package.json main/package.json` returns 0 lines; `renderer/vitest.config.ts:6-13` sets no `environment`.
- `main/` has no test script (`main/package.json:5-14`); the three main-process modules that are tested are tested from `renderer/specs` via relative imports.
- Stale config: alias `"@/assets/data/en": "./src/parser/en"` points at a directory that does not exist (`renderer/vitest.config.ts:17-21`); `includeSource` is set (`:7`) but no in-source tests exist (`git grep -n 'import.meta.vitest' origin/master -- renderer/src main/src` returns nothing).

##### Python specs (pytest, `dataParser/tests`)
Command: `git show origin/master:<file> | grep -cE '^[[:space:]]*(async )?def test_'`. 15 files, 70 test functions: `integration/stores/helpers/test_description_i.py` 4, `integration/stores/test_game_store_i.py` 2, `test_main.py` 2, `unit/constants/test_css_rules.py` 1, `unit/models/test_client_string.py` 1, `unit/models/test_gender_block.py` 6, `unit/providers/test_game_api.py` 2, `unit/providers/test_trade_api.py` 2, `unit/services/test_nd_builder_service.py` 18, `unit/services/test_tagged_stats.py` 3, `unit/services/test_value_converter_service.py` 6, `unit/stores/helpers/test_description.py` 15, `unit/stores/helpers/test_hash_computer.py` 2, `unit/stores/test_game_store.py` 3, `unit/stores/test_trade_store.py` 3.
- `test_main.py:6-7` calls `main()` for real, which needs `data/vendor` and `data/json` inputs that are not in the repo; whether any Python test passes on a clean clone is UNVERIFIED.

##### Coverage gaps
| Source area | Exercised by a spec? | Evidence |
|---|---|---|
| Main process, 27 files under `main/src` | 3 of 27: `shortcuts/CopyInput.ts`, `shortcuts/HostClipboard.ts`, `vision/image.ts`. Not covered: `Shortcuts.ts` (513 lines), `windowing/*` (4 files), `host-files/*` (6), `proxy.ts`, `server.ts`, `AppUpdater.ts`, `AppTray.ts`, `RemoteLogger.ts`, `platform/GameServices.ts`, `vision/HeistGemFinder.ts`, `link-main.ts`, `link-worker.ts`, `wasm-bindings.ts`, `text-box.ts`, `main.ts` | `git grep -n -E "from ['\"](\.\./)+(main|ipc)/" origin/master -- renderer/specs` |
| Shared `ipc/*` | 5 of 7: `CopyChord`, `HostEnvironment`, `itemCopyMode`, `OcrLanguage`, `waitUntil`. Not: `KeyToCode.ts`; `types.ts` is types only | same grep |
| Parser, advanced English text | Yes, 89 occurrences in `specs/Parser` | table above |
| Parser, plain text (no `{...}` lines) | No. `parseModifiersPoe2` has 0 references in specs | `git grep -c parseModifiersPoe2 origin/master -- renderer/specs` |
| Parser, non-English | Only `magicBasetype` for `cmn-Hant` (`specs/Parser/magic-name.test.ts:32`, `:55`); 0 full-item parses in any other language | `git grep -n -E 'init\("[a-zA-Z-]+"\)' origin/master -- renderer/specs | grep -v '"en"'` |
| Parser error paths (`item.wrong_language`, `item.unknown`) | No | `git grep -c wrong_language origin/master -- renderer/specs` = 0 |
| `calc-q20.ts`, `calc-base.ts` | No direct spec | 0 matches in specs |
| Filters: `createPresets`, `initUiModFilters`, `createExactStatFilters`, unique presets | No direct spec (0 references); sub-helpers only | grep counts = 0 |
| Trade request builder `createTradeRequest` (686 lines, `PT:567-1253`) | No. Only referenced as a mock in `specs/web/useTradeApi.test.ts:16` | grep |
| `requestTradeResultList`, `requestResults`, `RateLimiter`, `Cache`, `adjustRateLimits`, bulk API | No | 0 references to `RateLimiter`, `adjustRateLimits`, `pathofexile-bulk` |
| poe.ninja `load`, `findPriceByQuery`, currency math; `Leagues`; `TradeData`; `poeprices` | Only `parseXchg` / `splitJsonBlob` | `specs/web/prices.test.ts` |
| Widgets / Vue components (94 `.vue`) | No component is mounted in any spec | no DOM env (above) |
| Config migrations (`upgradeConfig`, `defaultConfig`, `getConfigForHost`) | No; module is mocked globally. Only `getItemCopyMode` (the v36 helper) is tested | `vitest.setup.ts:7-20`; `specs/item-copy-mode.test.ts` |
| OCR path | Partial: image decode, language manifest, host detection, `createClipboardFromOcr` with 2 tests. The positive test feeds advanced-format text that still contains `--------` separators and `{...}` lines (only the first separator is removed, `specs/Parser/integration.test.ts:19-21`) and asserts only `isOk` and rarity (`:26-28`). No test for OCR worker, capture, the draft UI, or OCR-shaped text | files above |
| Platform adapters | `HostClipboard`, `CopyInput`, `HostEnvironment` yes; `GameWindow`, `OverlayWindow`, `GameServices`, `OverlayVisibility` no | grep above |
| Index builder `make-index-files.mjs` | No spec; exercised indirectly because specs read the `.bin` files it writes (`vitest.setup.ts:75-81`) | `test.yml:48-53` order |
| Data generator (Python) | 70 test functions exist; never run by CI | workflows below |
| End-to-end (Electron launch, overlay, hotkey) | None | no e2e dependency (grep above) |

Coverage threshold / report: not configured. `renderer/vitest.config.ts:10-12` only sets `coverage.exclude: ["*.vue"]`; `@vitest/coverage-v8` is installed (`renderer/package.json:41`) but the `test` script is plain `vitest` (`package.json:14`) and no workflow passes `--coverage`.

##### What each GitHub workflow runs
| Workflow | Triggers | Jobs and steps |
|---|---|---|
| `.github/workflows/test.yml` (unnamed) | push to `master`, `dev`; PR to `master`, `dev`, `work/**`; manual (`:1-11`) | **`lint-and-format` "Lint & Format"** (ubuntu): checkout, Node 24, setup-python, `npm ci` in `renderer` and `main`, `pre-commit/action@v3.0.1` (`:14-29`). Hooks from `.pre-commit-config.yaml`: trailing-whitespace, end-of-file-fixer, check-yaml, check-added-large-files 2048 KB (`:5-9`), `versionCheck.py` (`:12-16`), eslint `--fix` for main and renderer (`:18-30`), prettier `--write` for both (`:32-44`), `tsc --noemit` for both (`:46-58`). **`test` "Tests"** (ubuntu): `npm ci` x2, `main: npm run build` (tsc + esbuild), `main: npm run verify:ocr-models`, `renderer: npm run make-index-files`, `renderer: npm run build` (vue-tsc + vite build), `renderer: npm run test` (`:30-53`). |
| `.github/workflows/main.yml` "Build" | push to `master` or tag `v*`, ignoring `docs/**` and `README.md` (`:3-11`) | **`renderer`**: `npm ci` x2, make-index-files, `npm run lint`, `npm run build`, upload `renderer/dist` (`:14-35`). **`package`** matrix `windows-2025`, `ubuntu-22.04`, `macos-15`: download dist, `npm ci`, `main: npm run build`, `npm run package -- -p onTagOrDraft` with `GH_TOKEN`, print `latest*.yml` (`:37-71`). |
| `.github/workflows/pages.yml` "Docs" | push to `master` touching `docs/**` (`:3-10`) | vitepress build and Pages deploy (`:22-35`) |
| `codeql.yml` | push/PR to `master`, weekly, manual (`:3-12`) | CodeQL for `javascript-typescript` and `python` (`:26-37`) |
| `dependency-review.yml` | PR to `master`, manual | dependency-review, fail on moderate (`:21-23`) |
| `scorecard.yml` | push to `master`, branch-protection change, weekly, manual | OpenSSF Scorecard + SARIF upload |
| `zizmor.yml` | push/PR to `master`, weekly, manual | zizmor workflow lint |

What is not run:
- **Packaging on pull requests:** no. `electron-builder` runs only in `main.yml`, which has no `pull_request` trigger (`main.yml:3-11`, `58`).
- **Windows / macOS on pull requests:** no. Both `test.yml` jobs are `ubuntu-latest` (`test.yml:16`, `32`).
- **Tests before release packaging:** no. `main.yml` never runs `npm run test`.
- **Python generator tests, ruff, bandit:** no. No workflow invokes pytest; `dataParser/.pre-commit-config.yaml` is a nested config that the root config does not reference. Only CodeQL scans Python.
- **Vue component tests, end-to-end tests:** none exist.
- **Coverage:** not collected.
- **ESLint on specs:** no; lint scope is `src` (`renderer/package.json:9-10`).
- That `vitest` exits after one run in CI (no `run` argument) is UNVERIFIED from the repo; it relies on vitest's CI detection. That `pre-commit/action` runs with `--all-files` is its documented default, UNVERIFIED here.
- `test.yml` uses floating action tags and two different `setup-node` majors (`@v6` at `:21`, `@v7` at `:37`); the four security workflows pin SHAs.

---

#### 4. Recommended test strategy (ordered by value)

Unit / integration (all vitest, no new dependency unless stated):
1. **Plain-text and OCR-shaped items** -> gap "Parser, plain text" and "OCR path", bugs B1, B2. Add `renderer/specs/Parser/plain-text.test.ts` with three fixtures added to `specs/Parser/items.ts`: a rare without `{...}` lines, the same text flattened to OCR shape (no separators), and a magic item (one name line). Assert `newMods.length`, `itemLevel`, and the resolved `info.refName`. These assertions are expected to fail today (from source reading); they define the target behaviour for the OCR feature.
2. **Config migrations** -> gap "Config migrations", bugs B4, B20. Add `renderer/specs/web/config-migrations.test.ts` using `vi.importActual("@/web/Config")`; export `upgradeConfig` through a `__testExports` like other modules. Fixtures: one saved config at versions 2, 19, 32, 35, 38. Assert final version 39, widget ids unique, `itemCopyMode`, `screenOcrEnabled === false`. One case with a missing `price-check` widget to pin the failure mode.
3. **Trade request builder** -> gap "createTradeRequest". Add `renderer/specs/web/price-check/trade/create-trade-request.test.ts`: `parseClipboard(fixture)` -> `createPresets` -> `createTradeRequest`, with `toMatchInlineSnapshot` for 5 existing fixtures (rare weapon, rare armour, unique, gem, waystone). This also covers `createPresets` / `initUiModFilters`.
4. **Rate limiter and cache** -> gap "RateLimiter / adjustRateLimits", bugs B8, B13. Add `renderer/specs/web/price-check/trade/rate-limit.test.ts` with `vi.useFakeTimers()`: header parsing in `adjustRateLimits`, the 1500 ms threshold in `preventQueueCreation`, `waitMulti` release order, and a regression test that calling `requestResults` twice with cached data returns the same `priceCurrencyRank`.
5. **Stale-search race** -> bug B6. Extend `renderer/specs/web/useTradeApi.test.ts` with one test: first search rejects after the second resolves; assert `error.value` stays `null`.
6. **Data integrity across languages** -> gaps "non-English parser", "index builder", drift D1/D7/D8/D10. Add `renderer/specs/data/data-integrity.test.ts`: for each of the 9 languages `init(lang)`; assert every `TranslationDict` key is present, no duplicate hashes inside each index (compute with the same `fnv1a`), `GROUPED_AUGMENTS` and `CATALYST_TYPES` non-empty, every catalyst tag is a key of `CATALYST_TO_TAG`. Cheaper alternative for collisions: make `make-index-files.mjs` throw on a duplicate hash with a different key.
7. **Trade-data fallback** -> bugs B5, B7. Add `renderer/specs/web/trade-data.test.ts`: first `load(true)` rejects, second succeeds, then `TRADE_ITEM_BY_REF` must resolve a known item.

CI:
8. Run tests in the release path: add `npm run test` (as `vitest run`) to the `renderer` job of `.github/workflows/main.yml` before upload. Gap: "tests before release packaging".
9. PR packaging smoke: add a `package-smoke` job to `test.yml` on the same 3-OS matrix running `electron-builder --dir` (no publish). Gap: "packaging on PRs", "Windows/macOS on PRs". If cost matters, macOS only (the fork's stated priority).
10. Coverage report without a gate first: change the test step to `vitest run --coverage` and set `coverage.include: ["src/parser/**", "src/web/price-check/**", "src/assets/data/**"]` in `renderer/vitest.config.ts`; add thresholds after items 1-4 land. Remove the dead alias at `vitest.config.ts:17-21` in the same change.
11. Python unit tests: add a `dataParser` job running `pytest tests/unit` after adding `dataParser/requirements.txt` (pandas, numpy, tqdm, cloudscraper, pytest). Gap: "data generator". Blocked on D1: the committed generator is not the one that produced shipped data, so decide first whether this copy is authoritative.

Component level (one new dev dependency pair, `happy-dom` + `@vue/test-utils`):
12. One test file, `renderer/specs/web/price-check/ocr-draft.test.ts`, mounting `PriceCheckWindow.vue`: `item-text` with `ocrDraft` shows the draft; `ocrSuggestion` shows the hint keyed by platform / GeForce NOW; submit with a one-line draft shows feedback (after UX item 2). Gap: "Vue components", "OCR draft UI". Skip if adding dependencies is not acceptable; the logic can instead be extracted into a pure function and unit-tested.

Manual validation (cannot be automated here):
13. Per OS (Windows, macOS, Linux): price-check hotkey with advanced copy; with plain copy and the in-game advanced-descriptions option on and off; OCR fallback on a rare, a magic and a unique item; language switch at run time; start with no network. Record results in `PROJECT_STATUS.md`.
14. GeForce NOW: OCR suggestion text and OCR draft on a real session.

---

#### 5. Performance and reliability in the renderer

##### Data loading cost
Sizes from `git cat-file -s origin/master:<path>`; line counts from `git show ... | wc -l`.

| File | Bytes | Lines |
|---|---|---|
| `renderer/public/data/en/items.ndjson` | 1,671,319 | 4,063 |
| `renderer/public/data/en/stats.ndjson` | 895,065 | 2,526 |
| `renderer/public/data/remnants.json` | 165,749 | - |
| `renderer/public/data/en/app_i18n.json` | 27,032 | 561 |
| `renderer/public/data/item-drop.json` | 23,700 | - |
| `renderer/public/data/patrons.json` | 9,398 | - |
| `renderer/public/data/en/client_strings.js` | 7,049 | 182 |
| largest language: `ru/items.ndjson` / `ru/stats.ndjson` | 1,774,540 / 1,128,723 | 4,063 / 2,524 |

- Per language the renderer holds about 2.6-2.9 MB of ndjson as two JS strings plus four `Uint32Array` indexes (`index.ts:158-176`, `221-239`). English has 4,774 matcher strings (`grep -o '"string":' | wc -l`), so the matcher index is at least that many 8-byte rows.
- The six data fetches are sequential `await`s, not parallel (`index.ts:158-176`, `221-239`), and none checks `response.ok`.
- Startup blocks on the network: `Data.init` -> `loadForLang` -> `loadTradeData` -> `trade.load(true)` awaits two requests to `www.pathofexile.com` before the app mounts (`index.ts:318-324`, `517-519`; `R/web/background/TradeData.ts:52-58`, `102-108`, `159-162`; `main.ts:10`, `21-23`). Neither the renderer nor the proxy sets a timeout (`main/src/proxy.ts:45-54`). A slow trade site delays the overlay; UNVERIFIED how long Electron's `net.request` waits by default.
- `item-drop.json` is fetched at startup into `ITEM_DROP` (`index.ts:288-290`), which no other file imports; the list actually used comes from the remote copy (`Prices.ts:116`, `172-176`; `R/web/price-check/related-items/RelatedItems.vue:57`).
- `loadUltraLateItems` scans the items string 3 times and parses every matching line (`index.ts:326-345`); it runs at startup and again on every league change (`PriceCheckWindow.vue:294-301`).
- Item icons are remote URLs (`https://web.poecdn.com/...` in `items.ndjson` line 1), so images depend on the network.

##### Lookups
- `dataBinarySearch` over `[hash, offset]` rows, then `indexOf("\n")` and `JSON.parse` of one line (`index.ts:95-115`, `183-203`, `242-273`). Cost per lookup is O(log n) plus one line parse. No memoisation: the same item or stat is re-parsed on every call.
- `STAT_BY_MATCH_STR` verifies the match after the hash hit (`index.ts:266-272`); item lookups verify namespace and name (`index.ts:195`). `STAT_BY_REF` does not verify, so a 32-bit collision returns the wrong stat (`index.ts:241-252`).
- Per stat line, `tryParseTranslation` tries up to 16 placeholder combinations plus an exact-text fallback, each one index lookup (`R/parser/stat-translations.ts:76-104`, `147-168`, `179-188`).
- poe.ninja price lookup is `indexOf` on the raw blob per namespace (`Prices.ts:273-282`); only `cachedCurrencyByQuery` memoises (`Prices.ts:348-362`).
- `ndjsonFindLines` is a linear substring scan (`index.ts:117-137`); used by item search (`R/web/item-search/WidgetItemSearch.vue:249`, `354-366`) and map settings (`R/web/map-check/settings-maps.vue:71`).

##### Repeated parsing and re-computation
- `CheckedItem.vue` watches the item with `deep: true` and rebuilds all presets on any nested change (`CheckedItem.vue:147-210`); three further watchers on the same sources follow (`:212-264`).
- The same clipboard is parsed independently by each `item-text` listener that matches its target (`PriceCheckWindow.vue:390`, `WidgetItemCheck.vue:86`, `hotkeyable-actions.ts:98`); targets are disjoint, so in practice one parse per hotkey.
- `performance.mark` is called 55 times in `Parser.ts` (`git grep -n -E 'clearMarks|performance\.(mark|measure)' origin/master -- renderer/src | awk -F: '{print $1}' | sort | uniq -c`) and marks are never cleared (`git grep -n clearMarks origin/master -- renderer/src` returns nothing). Whether Chromium bounds this buffer is UNVERIFIED; if not, memory grows with every price check.
- Every config save round-trips through main and replaces the whole reactive config in the sender (`Config.ts:43-49`, `61-64`; `ConfigStore.ts:15-21`).

##### Trade API rate limits and retries
- No automatic retry anywhere. Errors surface as a message with a manual "Retry" button (`trade/TradeListing.vue:116-126`).
- No HTTP status check on search, fetch or exchange: the body is parsed as JSON and only `error.message` is inspected (`PT:1282-1289`, `1318-1327`; `pathofexile-bulk.ts:89-96`). A non-JSON response (HTML error page) surfaces as a raw `SyntaxError` message.
- `git grep -n -i -E 'retry-after|\b429\b' origin/master -- renderer/src` returns nothing. `_adjustRateLimits` reads only the first field of each `x-rate-limit-*-state` entry (`common.ts:84-87`); an active restriction period reported by the server is ignored (B13).
- Initial client assumption is 1 request / 5 s per endpoint until the first response arrives (`common.ts:51-57`).
- `preventQueueCreation` refuses to queue when the wait would be >= 1.5 s and throws an English string (`common.ts:167-170`).
- Cache TTL 300 s regardless of limits (`Cache.ts:4`, `30-32`); entries are evicted by `setTimeout`, with no size bound.
- poe.ninja load failures are only `console.warn`ed; retried on the 4-minute tick while the user has shown interest in the last 20 minutes (`Prices.ts:161-166`, `233-234`, `436-438`).
- Trade-data refresh: 30-minute tick, at most every 2 h, only within 60 minutes of last use (the comment says 20) (`TradeData.ts:6-8`, `137-145`, `194-196`).

##### Error surfaces shown to the user
| Situation | What the user sees | Location |
|---|---|---|
| Item parse failure / unknown item / wrong game language | Error box with translated name + help text, raw item text, "Reload fallback data" button | `PriceCheckWindow.vue:115-134`, `399-415`; `P:590-595` |
| Leagues failed to load | Error box with Retry and Browser (captcha) buttons; the internal message is the response headers as JSON | `BackgroundInfo.vue:10-17`; `Leagues.ts:55-56` |
| Trade search/fetch failure | Error box, literal `Error: <message>` (prefix not translated), Retry and Browser buttons; hint only for "Query is too complex." | `TradeListing.vue:116-126`, `257-264` |
| Rate-limit queue would form | Same box with `Retry after N seconds` | `common.ts:167-170` |
| Clipboard copy failed, OCR off | Platform- or GeForce-NOW-specific hint | `PriceCheckWindow.vue:63-71` |
| OCR capture failed / no text | Translated error inside the draft panel | `PriceCheckWindow.vue:74-76` |
| OCR draft too short | Nothing; the button does nothing | `PriceCheckWindow.vue:427`; `P:242` |
| poe.ninja unavailable | Nothing; price trend and exchange rate are simply absent (spinner while first load) | `Prices.ts:233-234`; `PriceCheckWindow.vue:53-54` |
| Startup failure (config, data, i18n) | Nothing; the app does not mount | `main.ts:7-28` |
| Corrupt config file | Nothing; defaults are used | `Config.ts:72-78` |
| Wiki / poedb / Craft of Exile / stash-search hotkey on an unparseable item | Nothing | `hotkeyable-actions.ts:98-99` |
| Item-check hotkey on an unparseable item | Nothing; widget does not open | `WidgetItemCheck.vue:86-89` |

---

#### 6. UX and trading-workflow opportunities (10)

| # | Opportunity | Grounding | Smallest viable change | Size |
|---|---|---|---|---|
| 1 | Remove the mandatory "Item class" field from the OCR draft | The parser checks only the prefix, never the value (`P:579`); the button is disabled until the field is filled (`PriceCheckWindow.vue:78-84`, `108`) | Pass a fixed placeholder in `handleOcrDraft`; drop the input | S, about 15 lines |
| 2 | Feedback when the OCR draft cannot be submitted | Silent return (`PriceCheckWindow.vue:427`) | Set `ocrError` to a new key when `createClipboardFromOcr` returns `undefined` | S, about 10 lines + 1 string |
| 3 | Tell the user when an item was parsed with zero modifiers because the text has no advanced descriptions | Sections without `{...}` are skipped without trace (`P:1317-1319`); the hint exists only in settings (`app_i18n.json:419`) | In `CheckedItem.vue`, show a one-line notice when a magic/rare identified item has `newMods.length === 0` | S, about 15 lines + 1 string |
| 4 | Make OCR drafts for one-name-line items work | Line 2 is always used as base type (`P:259-260`) | For Normal/Magic, emit only one name line; add a test (strategy item 1) | S-M, about 20 lines |
| 5 | Feedback for non-price-check hotkeys | Silent returns at `hotkeyable-actions.ts:98-99`, `WidgetItemCheck.vue:86-89`; main drops copy failures for other targets (`Shortcuts.ts:325`) | Append a line to `Host.logs` / show the existing overlay log strip for 2 s | M |
| 6 | Rate-limit message with countdown and auto-retry | Static English `Retry after N seconds` (`common.ts:167-170`) shown in a generic error box (`TradeListing.vue:116-126`) | Throw a typed error carrying milliseconds; in `TradeListing` render a countdown (a `UiTimeout.vue` component exists) and call `execSearch` at zero | M |
| 7 | Copy trade link | On `origin/master` the buttons only open the link (`trade/TradeLinks.vue:4-23`, `56-63`). A right-click copy exists on the unmerged branch commit `dcdfb5b8` (`git merge-base --is-ancestor dcdfb5b8 origin/master` fails) | Merge that branch | done off-master |
| 8 | Show that price data is unavailable or stale | Failures are swallowed (`Prices.ts:233-234`); title bar shows a spinner or nothing (`PriceCheckWindow.vue:53-54`) | Expose `lastUpdateTime` / an error flag from `usePoeninja` and show an icon with tooltip in the title bar | S-M |
| 9 | Translate the fork's new strings | 12 extra `ocr_` keys and 4 `item_copy_mode` keys exist only in `en` (counts in section 1) | Add the 16 keys to the 8 other shipped locales | S per locale |
| 10 | Safer league fallback | When the saved league disappears, index 2 of the list is selected silently (`Leagues.ts:62-73`) | Prefer the first non-Standard/Hardcore id and show the chosen league once in `BackgroundInfo.vue` | S |

Also noted, not counted: the OCR rarity select cannot express currency, gems or other non-gear items (`PriceCheckWindow.vue:91-98`, `P:244-249`).

---

#### 7. Bug inventory (from reading, not from the issue tracker)

Severity: High = wrong result or feature unusable in a main flow; Medium = wrong behaviour in a plausible situation; Low = cosmetic, rare, or dormant. Status is "from source reading" for all; none was executed.

| ID | Location | Why it is a bug | Severity |
|---|---|---|---|
| B1 | `P:175-179`, `P:1309-1319`, `P:256-263`, `P:206-222` | Item text without `{...}` mod-info lines yields no implicit or explicit modifiers, and the lines are not recorded in `unknownModifiers` either: `parseModifiers` skips the section. For OCR drafts it is worse: everything after the name is one section, so the first matching parser (for example `parseItemLevel`, `P:741-755`) consumes it and all other properties are lost. Affects OCR drafts, manual paste of plain text, and plain copy mode when the in-game advanced-descriptions option is off. The only OCR test feeds advanced text with separators (`specs/Parser/integration.test.ts:19-28`). Whether real OCR output ever contains `{...}` lines is UNVERIFIED. | High (for the OCR feature) |
| B2 | `P:259-260`, `P:613-614`, `P:351`, `P:381` | `createClipboardFromOcr` always places OCR line 2 in the base-type slot. Normal, Magic and unidentified items have one name line, so a property line becomes `baseType`, lookup uses it (`item.baseType ?? item.name`) and the result is `item.unknown`. | High (for the OCR feature) |
| B3 | `dataParser/src/main.py:96-99`; `dataParser/src/constants/client_string_data.py` | Latent: running the committed generator with `--push` replaces shipped `client_strings.js` with files missing 19 keys the renderer reads (D1). Verified by grep, not by running. | High (process), no runtime effect until run |
| B4 | `R/main.ts:7-28`; `Config.ts:89`, `517-522` | No error handling around startup. A config without a `price-check` widget throws at `Config.ts:520` on every load (the block is unversioned); a failed data fetch rejects `Data.init`. Result: unmounted app, no message. | Medium |
| B5 | `R/assets/data/index.ts:517-523`; `TradeData.ts:174-186`; `fallback/ReloadTradeData.vue:61-69` | If the first trade-data load fails, `loadTradeData` returns before assigning `TRADE_ITEM_BY_REF`, `TRADE_STAT_BY_STAT_ID`, `TRADE_STAT_BY_MATCH_STR`; they stay as no-op stubs (`index.ts:80-93`) until a language change or restart. "Reload fallback data" then loads the sets but the stubs never read them. Also, with `force=true` `load` always returns an object, so the failure branch at `ReloadTradeData.vue:65` is unreachable and a failed reload is reported as "no new data". | Medium |
| B6 | `trade/trade-api.ts:56-71`, `126-128` | A superseded search that fails still writes `error.value`; the shared ref then shows the old search's error over the current item's results. The success path checks `_searchId`, the catch block does not. | Medium |
| B7 | `TradeData.ts:164-171` | Refreshed data is accepted only when both the item count and the stat count grow. New stats without new items (or any removal) are discarded for the rest of the session. | Medium |
| B13 | `trade/common.ts:84-87`; `PT:1282-1289` | Server-reported active restriction time and HTTP 429 are ignored; only the hit count is synced. After a rate-limit violation the client resumes when its own window frees, which can extend the restriction. | Medium |
| B8 | `PT:1329-1356` | `requestResults` rewrites `result.listing.price.currency` on the object stored in the cache. On a cache hit the value is already converted, the `in CONVERT_CURRENCY` test fails, and `priceCurrencyRank` is `undefined`; greater/perfect-orb listings lose their rank marker on re-check within 300 s. | Low |
| B9 | `P:928-932`; `filters/create-item-filters.ts:262-264` | All non-space, non-dash characters are replaced with `#` before counting `W`, so `gemSockets.white` is always 0 and the white-socket filter is never created. Deterministic from the two lines. | Low |
| B10 | `PT:1385-1391` | Comment says "sort in descending order"; comparator `a.length - b.length` sorts ascending and `[0]` picks the smallest socket count. | Low |
| B11 | `item-check/hotkeyable-actions.ts:118-120`, `160` | `getPoe2dbPath` returns `undefined` when the item has no category; the opened URL ends in `/undefined`. | Low |
| B12 | `CheckedItem.vue:356`; `TradeListing.vue:207` | The trade request JSON and the league id are interpolated into the URL without `encodeURIComponent`. Breaks for characters such as `#`, `&`, `%` in names. | Low |
| B14 | `Prices.ts:304`, `322`, `345` | When no exchange rate is loaded, conversions use `9999` as the rate, so displayed values are multiplied by 9999 instead of being hidden. Reachability depends on callers checking `xchgRate` first; not traced for all callers. | Low |
| B15 | `Leagues.ts:55-56`, `66-72` | Error text is the JSON of response headers; fallback league is chosen by array position (index 2, else 0), and an empty list throws at `:71`. | Low |
| B16 | `index.ts:241-252`; `make-index-files.mjs:26-41` | `STAT_BY_REF` returns whatever line the hash points to without comparing `ref`; the index builder does not detect duplicate hashes. No collision is known in the current data (not checked). | Low |
| B17 | `IPC.ts:18-20` | `logs` grows without bound for the lifetime of the window. | Low |
| B18 | `P` (55 `performance.mark` calls); no `clearMarks` in `renderer/src` | Marks accumulate per parse. Impact UNVERIFIED. | Low |
| B19 | `index.ts:297-314` | Missing-stat validation only logs; message has no separator between "stats" and the first name. Stats registered through `stat()` after the first `init` are never validated (`index.ts:315`). | Low |
| B20 | `Config.ts:650-657` | Migration to v30 uses a widget's `wmId` as an array index for `splice`. Position in the menu can be wrong for configs where ids and indexes diverged; no data loss. | Low |
| B21 | `Config.ts:72-78`; `main/src/host-files/ConfigStore.ts:35-38` | After a corrupt config, every save in that session goes to `config.json.tmp`; changes are lost on restart with no notice. | Low |
| B22 | `TradeListing.vue:118`, `258`; `common.ts:168-170`; `ReloadTradeData.vue:14`, `26`, `28`, `73`, `79` | Untranslated user-facing strings and a `console.log` inside a computed property. | Low |
| B23 | `price-prediction/poeprices.ts:73-75`, `81` | Mutates the cached response and maps any non-divine result to `"exalted"` even when the core currency is chaos. Dormant: the component is commented out (`CheckedItem.vue:4`). | Low (dead path) |
| B24 | `trade/trade-api.ts:39-40` | `existingRes.stackSize += result.stackSize!` yields `NaN` if the merged listing has no stack size. | Low |

---

#### 8. Technical debt

##### Oversized files (> 800 lines)
Command: for each `.ts/.vue/.py/.mjs` under `renderer/src main/src ipc dataParser/src renderer/specs`, `git show origin/master:<f> | wc -l`, sorted.

| Lines | File |
|---|---|
| 2303 | `renderer/src/parser/Parser.ts` |
| 2103 | `renderer/src/web/price-check/trade/pathofexile-trade.ts` |
| 1413 | `renderer/specs/Parser/items.ts` (fixtures) |
| 1196 | `renderer/specs/web/client-log.test.ts` |
| 974 | `renderer/src/web/price-check/filters/create-stat-filters.ts` |
| 898 | `renderer/src/web/Config.ts` |

Next largest are below the limit: `filters/pseudo/item-property.ts` 723, `filters/create-item-filters.ts` 708. No file in `main/src` or `dataParser/src` exceeds 800 (largest: `main/src/shortcuts/Shortcuts.ts` 513, `dataParser/src/services/nd_builder_service.py` 563). `createTradeRequest` alone spans `PT:567-1253` (686 lines); `upgradeConfig` spans `Config.ts:253-739` (486 lines).

##### Duplicated logic
- Language / host tables in 8 places (D5 plus `main/src/proxy.ts:5-19` and `dataParser/src/constants/urls.py:13-23`). The trade-host switch exists twice in the renderer: `Config.ts:92-117` and `settings/general.vue:212-235`.
- `makeTradeLink` twice: `CheckedItem.vue:355-357`, `TradeListing.vue:204-208`.
- `augmentsToLookup` and `augmentsToLookupTradeId` differ only in the map key (`index.ts:390-442`).
- `findInDatabase` repeats the same seven-branch chain for `ITEM_BY_REF` and `ITEM_BY_TRANSLATED` (`P:338-352`, `356-370`).
- `parseSuperior` / `parseExceptional` are the same function with a different regex (`P:1619-1649`); `normalizeName` repeats four regex branches twice (`P:297-317`).
- `parseModifiers` and `parseModifiersPoe2` overlap (`P:1229-1352`).
- Request + rate-limit + cache scaffolding is copied between `PT:1257-1334` and `pathofexile-bulk.ts:67-106`.
- Background loader pattern (interval constants, `load(force)`, interest window) copied from `Prices.ts:62-64`, `158-166` into `TradeData.ts:6-8`, `137-145` (the file says so at `TradeData.ts:5`).
- OCR prefix strings duplicated from client strings (D12).

##### Dead or dormant code and assets
- `PricePrediction` imported and registered but commented out of the template (`CheckedItem.vue:4`, `82`, `103`); with it `poeprices.ts`, `PricePrediction.vue`, `FeedbackOption.vue`, and the still-visible setting (`settings-price-check.vue:139`).
- `DevWidget` imported and registered, used only in a commented block (`OverlayWindow.vue:50-52`, `80`, `87`).
- `parseRuneforged` is an empty stage (`P:1651-1664`); `parseVaalGemName` is disabled with an eslint suppression (`P:792-795`).
- `ITEM_DROP` and `HIGH_VALUE_AUGMENTS_HARDCODED` exports have no importer (`index.ts:20`, `27`; `git grep` shows no use outside `index.ts`).
- `findAndResolveTranslation` accepts `modType`, `itemCategory`, `roll` and ignores them (`stat-translations.ts:361-375`).
- Commented-out blocks kept in place: `P:1918-1929`, `create-presets.ts:85-98`, `TradeListing.vue:98-113`, `Config.ts:80-86`, `dataLoader.test.ts:19-25`.
- Assets with no reference in `renderer/src` or `main/src`: `renderer/public/data/remnants.json` (165,749 bytes), `item-drop.jsonc`, `th/app_i18n.json` (`git grep -n -E 'remnants|item-drop' origin/master -- renderer/src main/src` shows only `item-drop.json`). Other consumers UNVERIFIED.
- Generator leftovers: `dataParser/src/output.ndjson`, `output_i.ndjson` (2.37 MB together, unreferenced); `SOUL_CORES_PER_CLASS` constant with no user (`filenames.py:66`).
- Test leftovers: `specs/Parser/example.test.ts` (placeholder); two permanently skipped tests whose `beforeEach` reads a hard-coded Windows path (`specs/web/client-log.test.ts:1156-1196`); dead vitest alias and `includeSource` (`vitest.config.ts:7`, `17-21`).
- PoE1-era stages remain in the pipeline (`parseHeistBlueprint`, `parseSentinelCharge`, `parseLogbookArea` x3, `parseSynthesised`, `parseInfluence`, Metamorph handling at `P:320-332`); `create-presets.ts:33` says "logbooks aren't real anymore". Which of these are still reachable for PoE2 items is UNVERIFIED.

##### TODO / HACK / FIXME comments
`git grep -c -E 'TODO|FIXME|HACK|XXX' origin/master -- renderer/src` sums to 34; none in `dataParser/src`; 1 in `main/src/main.ts`. Those describing unfinished behaviour:
- `Config.ts:80` (incompatible-config dialog never implemented)
- `IPC.ts:68` ("refactor this": `getConfig` also sets version and updater state)
- `OverlayWindow.vue:316` ("hack, should find a better way to save config")
- `overlay/Widget.vue:301` ("why null check?")
- `P:580` (HACK: meta skill gems without item class), `P:768` (requirements regex "remove once validated in other langs"; it throws at `P:770`), `P:799` (blocked by forum thread 3231236)
- `R/parser/modifiers.ts:147` (reduced-is-better stats)
- `index.ts:567` (currency without trade tag)
- `Leagues.ts:51` (switch back to `/api/leagues?realm=poe2`)
- `Prices.ts:115`, `211` (item-drop placement; rate lookup hard-wired to divine)
- `TradeData.ts:193` (periodic reload "remove possibly")
- `PT:1106` (FIXME: should include `*.max`), `PT:1231` (HACK: veiled-count pseudo stat), `PT:1713` (swap to dps from extended)
- `filters/create-item-filters.ts:176` (filter disabled, blocked by forum thread 3109852), `:396`
- `filters/create-presets.ts:78`, `filters/create-stat-filters.ts:251`, `:712`, `filters/pseudo/item-property.ts:644`, `filters/FilterModifier.vue:336`
- `item-editor/item-editor.ts:10`, `:15`; `item-editor/AugmentEditor.vue:212`
- `price-prediction/poeprices.ts:69` (FIXME), `:139`
- `trade/TradeBulk.vue:3`, `:229` ("not scalable" beyond exalted and chaos)
- `trends/getDetailsId.ts:104`, `:106`; `unidentified-resolver/UnidentifiedResolver.vue:47` (variants ignored); `notepad/WidgetNotepad.vue:117`
- Stale comment: `TradeData.ts:8` says "20 min", the value is 60 minutes.

##### Other
- 12 `console.log` calls remain in `renderer/src` (`git grep -c -E 'console\.log\(' origin/master -- renderer/src`); `no-console` is only a warning in production builds (`renderer/eslint.config.mjs:39`).
- External runtime dependency on the upstream author's host `api.exiledexchange2.dev` for all price data (`Prices.ts:173`, `193`, `200`; allowlisted at `main/src/proxy.ts:17-18`). Its availability and terms for a fork are UNVERIFIED.
- `renderer/package.json:16-35` lists `tailwindcss` under `dependencies`; `node-fetch` is a dev dependency used only for `Headers` in the test setup (`specs/vitest.setup.ts:4`).

---

#### Not determined
- Whether the test suites pass (nothing was run), and actual coverage percentages.
- Whether real OCR output contains separators or `{...}` lines (drives the real-world severity of B1/B2).
- Whether the generator in this repo reproduces shipped data, and which copy (this one or the private repo, `dataParser/README.md:13`) is authoritative.
- Whether the PoE2 client offers Italian text at all.
- Chromium behaviour for uncleared user-timing marks (B18) and the default timeout of Electron `net.request`.
- Existence of FNV-1a collisions in current index data (B16).
- Reachability of the `9999` fallback rate for every caller (B14).
- Not reviewed line by line: `PT:660-1250` (request body details), `filters/create-stat-filters.ts`, `filters/pseudo/*`, `overlay/Widget.vue`, `client-log/*`, `library/*`, `item-editor/*`, `map-check/*`, `stash-search/*`, `dataParser/src/services/*` internals, `dataParser/src/create-styles.py`.

### Appendix 3. Lineage, licence, attribution, rebranding


Scope: read-only research on 2026-12-10. Source was read only through `git show/ls-tree/grep/log/diff` on fixed refs and GET-only `gh api` calls. Nothing was built or run, so every statement about runtime behaviour is derived from source or vendor documentation and is marked UNVERIFIED where it was not observed.

Refs used (all dates are as recorded in git):

| Short name | Ref | Commit | Date |
|---|---|---|---|
| APT | `origin/awakened-upstream` (same commit as `upstream/awakened-upstream`) | `3942f3de` "add Facetor's Lens support (#1830)" | 2026-11-27 |
| EE2 master | `upstream/master` (Kvan7) | `cca30662` "Merge pull request #1043 from Kvan7/dev" | 2026-09-06 |
| EE2 dev | `upstream/dev` (Kvan7) | `d0cd3edf` "Add trap category?" | 2026-12-09 |
| Fork | `origin/master` (foo-l) | `19537de1` "Merge pull request #11" | 2026-12-07 |
| PR #46 | `origin/chore/fork-docs-and-setup` | `819f9a27` | 2026-12-10 |

`origin/awakened-upstream` is Awakened PoE Trade's real history: `gh api repos/SnosMe/awakened-poe-trade/commits/3942f3de…` returns the same commit, and `gh api …/compare/3942f3de…master` returns `ahead_by: 2, behind_by: 0` (the two missing commits are `b9a1b9c1` "update data" and `038ff623` "bump site ver", 2026-11-30). The branch is therefore two data/version commits behind SnosMe `master`.

GitHub's own fork graph agrees with git: `gh api repos/Kvan7/Exiled-Exchange-2` gives `parent: SnosMe/awakened-poe-trade`; `gh api repos/foo-l/Exiled-Exchange-2` gives `parent: Kvan7/Exiled-Exchange-2, source: SnosMe/awakened-poe-trade`.

---

#### 1. Lineage, with git evidence

##### 1.1 Fork point from Awakened PoE Trade

- `git merge-base origin/master origin/awakened-upstream` = `73788f07bba7288ea68ee8396e045c018fb86655`, "migrate renderer to npm, update deps, remove components from global namespace", Alexander Drozdov, 2024-11-24 23:59 +0200. `git merge-base --all` returns only this commit; `upstream/master` and `upstream/dev` give the same base.
- Both histories share the root commit `31dfcfd5` "Initial commit", Alexander Drozdov, 2020-01-07.
- First EE2-only commits after the base: `17955b45` "feat(Update to 2): Adds dev + replace with poe 2", `066364e9` "feat(Update to 2): Switch from trade to trade2", `789e10ea` "Overrides leagues api call" (all kvan7, 2024-12-09).

Commits since the fork point (`git rev-list --left-right --count A...B`):

| Comparison | Left only | Right only | Notes |
|---|---|---|---|
| `origin/master...origin/awakened-upstream` | 934 (742 non-merge) | 224 (224 non-merge) | fork vs APT |
| `upstream/master...origin/awakened-upstream` | 760 | 224 | Kvan7 vs APT |

Total reachable commits: fork 2029, EE2 master 1855, EE2 dev 1894, APT 1319 (`git rev-list --count`). APT's 224 post-fork commits run 2024-11-30 to 2026-11-27, 210 of them by Alexander Drozdov (`git shortlog -sn 73788f07..origin/awakened-upstream`); 38 have data/version-bump subjects.

Size of the divergence: `git diff --shortstat origin/awakened-upstream origin/master` = 669 files changed, 249,846 insertions, 83,531 deletions (dominated by generated game data under `renderer/public/data` and `dataParser`).

##### 1.2 Does Kvan7 still port Awakened PoE Trade commits?

Yes, selectively and by hand; there is no merge of APT history after the fork point.

- No shared history after `73788f07`. The one merge whose message names APT, `4a375285` (2024-12-10, "Merge branch 'dev' of github.com:Kvan7/awakened-poe-trade into dev"), merges Kvan7's own branch.
- `git log --cherry-mark --left-right --no-merges upstream/dev...origin/awakened-upstream | grep -c '^='` = 0: no patch-identical commits. EE2 reformatted the code with Prettier (see 2.1), so APT patches cannot apply unchanged.
- Six commits in `73788f07..upstream/dev` keep Alexander Drozdov as author and were committed by kvan7 (`git log --author='Drozdov'`): `932ebd3b` "switch main to npm too" (authored 2024-11-30, committed 2024-12-10; APT `5da97486`), `d2ffa468` "update regex length" (2025-06-05; APT `f591d58f`), `456c5db5` "refactor hotkeys" (authored 2026-03-20, committed 2026-04-12; APT `05af0304`), `f5d2a614` "fix results being cached for 6h with the new rate limits #1878" (2026-07-27; APT `91b5a05b`), `d72afb83` "fix for captcha, from upstream May fix #910?" (2026-07-27), `e131141f` "Better support twice corrupted" (authored 2026-11-18, committed 2026-11-29).
- Commit messages that say the change came from APT: `d03163a9` "update eslint config, adjacent to changes upstream apt" (2026-04-12), `0a8fe61b` "add support for match v2 from upstream" (2026-09-12), `420f2a60` "save online filter from upstream" (2026-12-04), `7bb7ba86` "Force X11 on Linux, like awakened-poe-trade (#1081)" (2026-12-07, body cites APT `00dc45bb` and carries `Co-authored-by: Alexander Drozdov`).
- Most recent port by commit date: `7bb7ba86`, 2026-12-07. All of the 2026-09-12 and later ports are on `upstream/dev` only, not `upstream/master`.

##### 1.3 Distance between the fork and Kvan7

| Comparison | Fork only | Upstream only | `git diff --shortstat` |
|---|---|---|---|
| `origin/master...upstream/master` | 174 (114 merges, 60 non-merge: 29 fool, 31 dependabot) | 0 | 67 files, +4886 / −3293 (64 files, +2880 / −312 excluding `package-lock.json`) |
| `origin/master...upstream/dev` | 175 (60 non-merge) | 40 (37 non-merge) | 222 files, +8435 / −14904 |

- `git merge-base origin/master upstream/master` = `cca30662`, i.e. the fork contains all of `upstream/master` and is based on the v0.16.3 release commit.
- The fork is 40 commits behind `upstream/dev`. Fork PR #48 (`sync/upstream-dev`, "merge: sync upstream dev (40 commits)") is open (`gh api repos/foo-l/Exiled-Exchange-2/pulls?state=open` lists 8 open PRs: #46–#53).
- All fork-only commits on `origin/master` are dated 2026-12-07 (`git log --reverse upstream/master..origin/master`, first `37085612`, last `19537de1`).

---

#### 2. What was inherited and what diverged

##### 2.1 Reading the numbers

Line-level diff counts between APT and EE2 overstate the change. EE2 switched formatting (double quotes, semicolons, trailing commas), so untouched logic shows as changed: `git diff 73788f07 origin/master -- main/src/AppTray.ts` is +38/−38 for a file whose only semantic edits are two strings ("Awakened PoE Trade" to "Exiled Exchange 2", "Path of Exile" to "Path of Exile 2"). File presence and structure are the more reliable evidence below; line counts are given for scale only.

Code size in `.ts`/`.vue` lines (`git show` piped to `wc -l`): `main/src` 1,878 at the fork point, 3,215 on the fork; `ipc` 442 to 808; `renderer/src/parser` 1,834 to 4,159; `renderer/src/web` 12,699 to 25,254.

##### 2.2 Area by area

Columns: `A..U` = APT to EE2 master, `U..O` = EE2 master to fork (`git diff --shortstat <a> <b> -- <path>`).

| Area | Status | Evidence |
|---|---|---|
| Repository layout (`main/`, `renderer/`, `ipc/`, `docs/`) | Inherited | Top-level trees match except EE2 adds `dataParser/`, `AI_POLICY.md`, `.pre-commit-config.yaml`, `testUpdate.sh`, `versionCheck.py`; the fork adds `AGENTS.md`, `FORK_ROADMAP.md`, `PROJECT_STATUS.md` (`git ls-tree --name-only`). |
| Main process modules (`main/src`) | Inherited structure, modified content; fork adds 4 files | All 23 APT files still exist under the same paths. EE2 adds `host-files/FileWriter.ts`. Fork adds `platform/GameServices.ts`, `shortcuts/CopyInput.ts`, `vision/image.ts`. `A..U`: 24 files +1927/−1194. `U..O`: 12 files +790/−204 (`main.ts`, `shortcuts/{HostClipboard,Shortcuts,text-box}.ts`, `vision/{link-main,link-worker,wasm-bindings}.ts`, `windowing/{GameWindow,OverlayWindow}.ts`). |
| IPC types (`ipc/`) | Inherited, extended | `ipc/types.ts` and `ipc/KeyToCode.ts` exist in both. Event names of the form `CLIENT->MAIN::*` / `MAIN->CLIENT::*`: 11 in APT, 13 on the fork (added: `CLIENT->MAIN::re-parse-log`, `CLIENT->MAIN::write-data`). Fork adds 5 files: `CopyChord.ts`, `HostEnvironment.ts`, `OcrLanguage.ts`, `itemCopyMode.ts`, `waitUntil.ts` (`U..O`: 6 files, +200). |
| Overlay and widget system (`renderer/src/web/overlay`, widget registry) | Inherited; EE2 adds 3 widgets; fork adds none | `widget-registry.ts` has the same shape in both. APT registers 9 widgets (`origin/awakened-upstream:renderer/src/web/overlay/widget-registry.ts:24-33`); the fork registers 12, adding `WidgetXpTracker`, `WidgetNotepad`, `WidgetLibrary` (`origin/master:…/widget-registry.ts:27-39`). The fork changes only `WidgetMenu.vue` and adds `manual-item-text.ts` (`U..O` overlay: 2 files +67/−20). |
| Item parser (`renderer/src/parser`) | Heavily modified by EE2; fork near-unchanged | `A..U`: 12 files +3270/−1679. New files `augment-builder.ts`, `calc-base.ts`, `utils.ts`. `U..O`: 2 files +35/−1. |
| Price check (`renderer/src/web/price-check`) | Heavily modified by EE2; fork near-unchanged | 54 files in APT, 64 on the fork. `A..U`: 76 files +12361/−6888. `U..O`: 1 file (`PriceCheckWindow.vue`) +106/−3. |
| Other widgets (`item-check`, `map-check`, `stash-search`, `item-search`, `stopwatch`, `ui`) | Inherited, modified by EE2 | Same directories in both. `U..O` is empty for all except `item-search` (1 file, +10). |
| New EE2 renderer areas | New in EE2 | `renderer/src/web/{leveling,library,notepad,help}` do not exist in APT. `U..O` is empty for them. |
| Settings (`renderer/src/web/settings`) | Inherited; EE2 adds `help.vue`; fork edits `general.vue` | Same 10 files plus `help.vue`. `U..O`: `general.vue` +41 (copy mode, screen OCR, OCR language). |
| Game data (`renderer/public/data`) | Replaced by EE2 | Same four files per locale (`app_i18n.json`, `client_strings.js`, `items.ndjson`, `stats.ndjson`). APT has `en, ru, cmn-Hant, ko`; EE2 adds `de, es, fr, ja, pt, th`. `A..U`: 41 files +73220/−60339. `U..O`: 1 file (`en/app_i18n.json`) +45/−2. |
| Data generator (`dataParser/`) | New in EE2 | Absent from APT; 118 files, +57,162 lines; first commit `835e43a1` (2024-12-24). Python (`dataParser/src/main.py`, `providers/{game_api,trade_api}.py`, `services/*`). `U..O` is empty. `dataParser/README.md` states the author develops it in a separate private repository and pushes copies here. |
| Docs site | Rewritten by EE2; fork adds 3 pages | APT uses Astro (`docs/astro.config.ts`, `docs/src/**`, 34 files). EE2 uses VitePress (`docs/.vitepress/config.js`, flat `docs/*.md`, 81 `docs/reference-images/*`). Fork adds `docs/gfn-feasibility.md`, `docs/macos-setup.md`, `docs/macos-qa.md` and edits `ocr-guide.md`, `quick-start.md` (`U..O` docs: 7 files +485/−248, including lockfile). |
| Packaging (`main/electron-builder.yml`, `main/package.json`) | Inherited, renamed by EE2; fork repoints publishing and bundles OCR | See section 6. `U..O` `electron-builder.yml`: explicit `publish` owner/repo, `extraResources: build/cv-ocr`, `mac.minimumSystemVersion: "13.0"`. |
| Tests (`renderer/specs`) | New in EE2, extended by fork | Absent in APT. 32 files in EE2 master, 41 on the fork (`U..O`: 11 files +434/−1). |
| CI (`.github`) | Inherited, extended | APT: 3 files. EE2: adds issue templates and a third workflow. Fork: adds `codeql.yml`, `dependency-review.yml`, `scorecard.yml`, `zizmor.yml`, `dependabot.yml`, `agents/ee2-maintainer.agent.md`. |

Summary: the fork's own code is concentrated in the main process (input, window targeting, OCR) and `ipc/`. The parser, price check, data, and data generator are Kvan7's work on APT's structure and are essentially untouched by the fork.

##### 2.3 PoE 2 divergences the source supports

- **Trade API.** APT calls `api/trade/search`, `api/trade/fetch`, `api/trade/exchange` and opens `/trade/search/<league>` (`origin/awakened-upstream:renderer/src/web/price-check/trade/pathofexile-trade.ts:796,829`, `pathofexile-bulk.ts:69`). The fork calls `api/trade2/search`, `api/trade2/fetch`, `api/trade2/exchange`, `api/trade2/data` and opens `/trade2/search/poe2/<league>` (`origin/master:…/pathofexile-trade.ts:1272,1316`, `pathofexile-bulk.ts:79`, `background/Leagues.ts:53`, `CheckedItem.vue:356`). `pathofexile-trade.ts` grew from 970 to 2,103 lines (`git show <ref>:… | wc -l`).
- **Price sources.** APT reads poe.ninja directly (`poe.ninja/poe1/api/economy/…`, `origin/awakened-upstream:renderer/src/web/background/Prices.ts:54`). EE2 reads three JSON resources from `api.exiledexchange2.dev` (`origin/master:renderer/src/web/background/Prices.ts:173,193,200`), a host added by kvan7 in `d4eed621` (2025-09-09) and allow-listed in `origin/master:main/src/proxy.ts:17-18` under the comment `// me :)`. The fork depends on this Kvan7-operated service for price trends.
- **Item model.** Field names in `ParsedItem.ts` differ in both directions. Removed PoE 1 fields include `heistBlueprint`, `heistContract`, `imbuedGem`, `isFoulborn`, `isSplit`, `isVestigial`, `memoryStrands`, `mercenaryBuild`, `vaalGem`, `sockets`. Added PoE 2 fields include `augmentSockets`, `augments`, `gemSockets`, `requires`, `isSanctified`, `socketBound`, `trials`, `numberOfTrials`, `unidentifiedTier`, `weaponSPIRIT`, `weaponRELOAD`, per-element weapon damage, and waystone map fields (`mapRevives`, `mapMagicMonsters`, …). `ItemCategory` enum entries in `parser/meta.ts`: 57 in APT, 65 on the fork.
- **Parser pipeline.** The `parsers` array in `Parser.ts` drops `parseVaalGem`, `parseTincture`, `parseImbuedGem`, `parseHeistContract`, `parseChart`, `parseMercenary*`, `parseFoulborn`, `parseVestigial`, `parseSplit`, `calcDisenchantDust`, and adds `parseExceptional`, `parseRuneforged`, `parseRequirements`, `parseCaster`, `parseJewelery`, `parseCharmSlots`, `parseSpirit`, `parsePriceNote`, `parseTimelostRadius`, `parseWaystone`, `parseAugmentSockets`, `parseTrials`, `parseSanctified`, `applyAugmentSockets`, `applyElementalAdded`, and two extra modifier passes (augment, granted skill).
- **Runes and augments.** Case-insensitive matches in `renderer/src`: "rune" 4 in APT, 113 on the fork; "augment" 6 in APT, 482 on the fork (`git grep -i -c`). New assets `renderer/public/images/augments/*` (rune, soul core, talismans) and `parser/augment-builder.ts`.
- **Data pipeline.** APT ships generated data with no generator in the repository. EE2 commits a Python generator (`dataParser/`) plus its output (`dataParser/output/<lang>/*.ndjson`).
- **Config schema.** APT `configVersion` is 18 (`origin/awakened-upstream:renderer/src/web/Config.ts:126`); EE2 master is 35, EE2 dev 36, fork 39 (`Config.ts:160`, `:163`, `:175`). Versions 17 and 18 mean different things in APT (`useIntlSite`, line 433-436) and EE2 (`enableAlphas`, `preferredTradeSite`, lines 490-499). The documented "copy `apt-data` from Awakened PoE Trade" migration therefore skips EE2's version 17-18 migrations for a current APT config. Runtime effect UNVERIFIED.

---

#### 3. User-experience comparison (source and docs only)

| Aspect | Awakened PoE Trade (`origin/awakened-upstream`) | Fork (`origin/master`) |
|---|---|---|
| Game | Path of Exile 1; default `windowTitle: 'Path of Exile'` (`Config.ts:159`) | Path of Exile 2; default `windowTitle: ""`, meaning automatic detection (`Config.ts:220`; hint text `en/app_i18n.json:401`) |
| Widgets registered | menu, settings, item-search, timer, stash-search, price-check, item-check, image-strip, delve-grid (9) | The same 9 plus experience tracker, notepad, library (12). The three extra are from Kvan7. |
| Default hotkeys | `Ctrl + D` price check, `Ctrl + Alt + D` locked price check, `Alt + W` wiki, `Shift + Space` overlay, `F5` hideout, `F9` character select, `Ctrl + MouseWheel` stash scroll (`docs/src/content/docs/quick-start.md:14-24`) | Identical list (`docs/quick-start.md:16-26`); `overlayKey: "Shift + Space"` in both (`Config.ts:127` / `:176`) |
| How item text is obtained | Synthesised copy chord built from `Ctrl + C` merged with the show-mods key, then a clipboard read (`main/src/shortcuts/Shortcuts.ts:161,173,216-241`) | Same path first. Adds a copy mode setting: "advanced" (same chord) or "plain" (`Ctrl + C` only) (`ipc/CopyChord.ts`, `ipc/itemCopyMode.ts`, `Config.ts:136,182`) |
| When the copy fails | No fallback in source | If `screenOcrEnabled`, capture the game window and OCR it, then review the text in the price-check window (`main/src/shortcuts/Shortcuts.ts:326-327,388`); otherwise tell the user OCR is available (`:335`). Manual item text entry from the menu widget (`renderer/src/web/overlay/manual-item-text.ts`, `WidgetMenu.vue`). OCR is off by default (`Config.ts:183`). |
| OCR | Heist gem OCR only; assets live in `userData/apt-data/cv-ocr` (`main/src/vision/link-main.ts:10`) and the guide page describes manual setup (`docs/src/content/docs/ocr-guide.md`) | Heist gem OCR plus the item-text fallback; assets bundled via `extraResources` (`main/electron-builder.yml:14-16`), with `userData/apt-data/cv-ocr` as an override (`main/src/vision/link-main.ts:53`) |
| General settings | `overlayKey`, `restoreClipboard`, `windowTitle`, `logKeys`, `accountName`, `language`, `realm`, `fontSize`, `showAttachNotification` (`Config.ts:100-122`) | Those plus `itemCopyMode`, `screenOcrEnabled`, `screenOcrLanguage` (fork) and `preferredTradeSite`, `overlayAlwaysClose`, `enableAlphas`, `tipsFrequency`, `readClientLog` (Kvan7) (`Config.ts:129-171`) |
| App languages | `'en' \| 'ru' \| 'cmn-Hant' \| 'ko'` (`Config.ts:117`); download page lists English and Russian as supported game languages (`docs/src/pages/download.astro:87-88`) | `"en" \| "ru" \| "cmn-Hant" \| "ko" \| "ja" \| "de" \| "es" \| "pt" \| "fr"` (`Config.ts:161`); docs list those nine game languages as supported and Thai as unsupported (`docs/download.md:35-36`). OCR recognition models: the nine plus Italian (`main/ocr-languages.json`). |
| Price sources | Trade site, poe.ninja, poeprices.info | Trade site (`trade2`), `api.exiledexchange2.dev`, poeprices.info (requests still send `s: "awakened-poe-trade"`, `price-prediction/poeprices.ts:37,96,111`) |
| macOS first run | No Accessibility check in `main/src` (`git grep isTrustedAccessibilityClient` returns nothing) | Accessibility permission is required before the app starts. Kvan7 added the check with a 15-second wait (`upstream/master:main/src/main.ts:31-57`); the fork replaced it with an explanatory dialog that offers to open System Settings and re-checks for 60 seconds per attempt (`origin/master:main/src/main.ts:32-76`) |
| Auto-update | `electron-updater`, GitHub provider | Same class (`main/src/AppUpdater.ts`); disabled for portable builds and on macOS (`AppUpdater.ts:38-45`). Feed owner/repo set to `foo-l/Exiled-Exchange-2` (`main/electron-builder.yml:1-4`). |

Not compared: visual layout, performance, accuracy of pricing. Those need a running build.

---

#### 4. Platform and GeForce NOW claims

##### 4.1 Fork, `origin/master`

`README.md` on `origin/master` is byte-identical to Kvan7's (`git rev-parse` gives blob `d05849c1` for both). It contains no statement about macOS, Linux, or GeForce NOW. Its only platform-specific text is the Windows path in the migration steps: "Copy `apt-data` from `%APPDATA%\awakened-poe-trade` to `%APPDATA%\exiled-exchange-2`" (`README.md:21`).

`docs/download.md` (blob `a0ab8c5e`, identical to Kvan7's):

- `:16-19` download table: "Windows 10+ (installer)" auto-update ✔; "Windows 10+ (portable)" ❌; "Linux (AppImage)" ✔; "macOS (dmg)" ❌.
- `:23-24` "The app is unsigned, which means you'll have to bypass security warnings on Windows and macOS to open it."
- `:31-33` "PoE display mode ✔ Windowed Fullscreen, Windowed ❌ Fullscreen".
- `:42-44` "No Administrator rights required, but ⚠ If you run PoE client as Admin, OS security boundaries take effect. In order for Exiled Exchange 2 to have access to the PoE window, it must be started with Administrator rights."
- `:46` "❌ **Not compatible with "GeForce Now" or any other cloud gaming service that do not forward clipboard data.**"

`docs/issues.md` (identical to Kvan7's): `:7-8` GeForce Experience can silently enable Fullscreen; `:44-47` "## Windows" items; `:49-53` "## Linux": tray icon not shown, "Screen is black", "Some issues with running in Wayland" (link to `Kvan7/Exiled-Exchange-2/issues/673`).

`docs/cmd-flags.md:10` "Can be useful for Linux users using APT in the browser." (inherited wording, still says APT).

`docs/ocr-guide.md` (fork-edited):

- `:25` "Enable **Experimental screen OCR fallback** in General settings to opt in. It is off by default. … There is no separate capture action."
- `:31` "Screen capture can require OS permission. … detecting GeForce NOW does not request screen access. … OCR does not read remote-game clipboard contents. GeForce NOW capture quality, fullscreen behavior, OCR accuracy, and latency have not been validated in a live streaming session, so GFN support remains experimental and unverified."

`docs/gfn-feasibility.md` (fork-only):

- `:5` "Visible-tooltip OCR is technically plausible when the local GeForce NOW client or browser exposes the streamed game as a capturable host window. … The current evidence supports an experimental visual path, not clipboard parity or a compatibility claim."
- `:7` "This phase investigates GeForce NOW only. It does not add other cloud providers."
- `:32` "macOS screen capture requires user consent. On Linux with PipeWire, Electron may return a single capture source. These platform constraints mean the route is technically plausible but must be validated on each supported desktop environment."
- `:36` "Validate the existing shortcut registration and copy chord on Windows and macOS GFN clients, plus the browser client if it remains in scope."
- `:38` "The current branch has no live-session evidence for this behavior."
- `:56` "The host-side implementation is ready for a live check, but this repository environment has no active GFN stream."
- `:68-72` "Remote clipboard read-back: not supported by the public NVIDIA documentation found for this assessment." … "Status: no live GFN session was available for this phase. Keep support experimental and do not claim GFN compatibility until the measurement list above is completed."

`docs/macos-setup.md` (fork-only): `:3` "Exiled Exchange 2 needs Accessibility permission on macOS to receive its game hotkeys and send the item-copy shortcut." `:9` "Screen OCR may also require **Screen Recording** permission. The app asks for this only when screen capture is used." `:11` "For PoE2 running through CrossOver or Wine, see the **Item copy mode** setting".

`docs/macos-qa.md` (fork-only): a checklist, not a claim. `:3` "Run this checklist on both Apple Silicon and Intel Macs where available." `:30` "Record whether the tested build is signed and notarized."

`AGENTS.md`: `:9` "Never claim platform or GeForce NOW compatibility without evidence from the relevant runtime." `:13` "Windows, macOS, and Linux must have the same features and user journeys." `:16` "detect GeForce NOW on a best-effort basis … GFN detection must not itself trigger screen-capture permission prompts." `:18` "Current cloud investigation scope is GeForce NOW only."

`FORK_ROADMAP.md`: `:5` "Keep the same features and user journeys on Windows, macOS, and Linux." `:9` "Detect PoE 1, PoE 2, and GFN host windows automatically where available". `:60` "Live GFN validation remains outstanding." `:61` "do not claim compatibility until it passes." `:74` "OCR remains experimental until tested with real game windows and streaming clients on each operating system." `:89` "Do not claim GFN support until live validation."

`PROJECT_STATUS.md`: `:7` "priority on macOS and GeForce NOW compatibility". `:11` "All product features and user journeys must be shared across Windows, macOS, and Linux." `:86` "no live GeForce NOW session was available for host-window naming, fullscreen, capture permissions, or OCR-accuracy validation." `:96` "`npm run package -- --dir --mac` succeeded for arm64 … macOS code signing was skipped because no signing identity is configured". `:196` "No live GFN test has been performed yet; do not describe GFN OCR as supported until it has." `:197` "macOS screen recording consent and Linux compositor capture behavior cannot be validated by CI alone."

In-app strings (`renderer/public/data/en/app_i18n.json`): `:401` "Leave blank to detect a running PoE 1, PoE 2, or GeForce NOW window." `:421` "Screen capture requires OS permission on some platforms. OCR is experimental and may not recognize every item correctly."

**Inconsistency on `origin/master`:** `docs/download.md:46` says "Not compatible with GeForce Now", while `docs/ocr-guide.md:31`, `docs/gfn-feasibility.md`, and the settings hint describe an experimental GFN path. Neither is wrong on its own terms (the clipboard path is incompatible; the OCR path is unverified), but the site states both without connecting them. PR #46 resolves this (4.2).

##### 4.2 What PR #46 (`origin/chore/fork-docs-and-setup`) changes

PR #46 is 4 commits ahead of `origin/master` and touches 15 files (+372/−282). `AGENTS.md`, `docs/gfn-feasibility.md`, `docs/macos-setup.md`, `docs/macos-qa.md`, `docs/ocr-guide.md`, and `docs/quick-start.md` are unchanged (`git diff --stat` empty for those paths).

| Location | `origin/master` | PR #46 |
|---|---|---|
| `README.md` platform line | none | `:7` "Windows, macOS, and Linux builds are packaged by this repository's CI and will be published on its Releases page." |
| `README.md` release status | "The ONLY official download sites are <kvan7 …>" (`:12`) | `:9` "**No fork release has been published yet.** Until the first one is, the download links below and on the documentation site do not resolve; build from source" |
| `README.md` artifacts | Kvan7 badge naming `Exiled-Exchange-2-Setup-0.16.3.exe` (`:3`) | `:19` names `Exiled-Exchange-2-Setup-0.16.3.exe`, `Exiled-Exchange-2-0.16.3-universal.dmg`, `Exiled-Exchange-2-0.16.3.AppImage` |
| `README.md` cross-platform claim | none | `:26` "Hotkeys, item copying, manual item text entry, and experimental screen OCR are available through the same app flow across supported platforms. macOS may require Accessibility and Screen Recording permissions." |
| `docs/download.md` GFN line | `:46` "❌ Not compatible with "GeForce Now" or any other cloud gaming service that do not forward clipboard data." | `:45` "**GeForce NOW:** Copying item text from the remote game's clipboard is unavailable. The shared screen OCR and manual item text paths are experimental alternatives; see GeForce NOW feasibility for current status and live-validation limits." |
| `docs/download.md` signing note | `:23-24` "bypass security warnings on Windows and macOS" | `:24` "Current builds are unsigned. The operating system may ask you to confirm before opening the app. For macOS permissions, see the macOS setup guide." |
| `docs/download.md` asset names | lowercase `exiled-exchange-2-Setup-<ver>.exe` etc. (`:16-19`) | capitalised `Exiled-Exchange-2-Setup-<ver>.exe` etc. (`:17-20`) |
| `docs/download.md` release status | none | `:13` "**No fork release has been published yet.**" |
| `docs/faq.md` | "Is exiledexchange2.com an official website? No, the only official website is <kvan7.github.io…>" (`:72-74`) | "Where are the releases for this fork?" pointing at `foo-l` |
| `docs/.vitepress/config.js` | `releasesUrl` and social link point to Kvan7 (`:25,31`); Kvan7's `google-site-verification` meta tag (`:12`); sidebar has no macOS or GFN pages | Links point to `foo-l`; verification tag removed; sidebar adds "macOS Setup" and "GeForce NOW Feasibility" |

Two observations about the PR's claims:

- The README sentence at `:26` ("available through the same app flow across supported platforms") is a statement of design, backed by shared code, not by a recorded run on each OS. `PROJECT_STATUS.md:96` records one local macOS arm64 packaging run; `PROJECT_STATUS.md` in the PR records that Windows and Linux packaging succeeded in CI and that the macOS job was mostly cancelled for lack of a runner. No runtime validation on Windows or Linux is recorded in any ref read here.
- The asset-name capitalisation matters: Kvan7's v0.16.3 release assets are `Exiled-Exchange-2-Setup-0.16.3.exe`, `Exiled-Exchange-2-0.16.3.exe`, `Exiled-Exchange-2-0.16.3.AppImage`, `Exiled-Exchange-2-0.16.3-universal.dmg` (`gh api repos/Kvan7/Exiled-Exchange-2/releases/latest`), while `origin/master:docs/download.md:16-19` links lowercase names. Whether GitHub serves the lowercase URLs was not tested (UNVERIFIED).

##### 4.3 The same statements upstream

- **Awakened PoE Trade README** (`origin/awakened-upstream:README.md:8`): "➡ Download for Windows & Linux ⬅". macOS is not mentioned in the README.
- **Awakened PoE Trade download page** (`docs/src/pages/download.astro`): the same four-row table, including "macOS (dmg)" with no auto-update (`:24-59`); "The app is unsigned … Windows and macOS" (`:68-69`); "❌ **Not compatible with "GeForce Now" or any other cloud gaming service that do not forward clipboard data.**" (`:100`). EE2's and the fork's GFN sentence is this sentence, inherited verbatim.
- **Awakened PoE Trade issues page**: "## Windows" and "## Linux" sections (`docs/src/content/docs/issues.md:39,44`), without the Wayland line.
- **Kvan7 README** (`upstream/master:README.md`): no platform or GFN statement; `:12` "The ONLY official download sites are <https://kvan7.github.io/Exiled-Exchange-2/download> or <https://github.com/Kvan7/Exiled-Exchange-2/releases>, any other locations are not official and may be malicious."
- **Kvan7 docs**: `docs/download.md` and `docs/issues.md` are the blobs quoted in 4.1.

Neither ancestor claims GeForce NOW support; both state incompatibility. The fork is the only one of the three with GFN-specific code and it states that the path is unverified.

---

#### 5. Licence and attribution

##### 5.1 Licence files

- `LICENSE` is the same blob (`f93131fb`) at `origin/awakened-upstream`, `upstream/master`, `origin/master`, and PR #46. It is the MIT licence with one copyright line: "Copyright (c) 2020 Alexander Drozdov" (`LICENSE:3`). Its only commit is the 2020 initial commit (`git log -- LICENSE` gives `31dfcfd5`).
- No `package.json` at any of the four refs has a `license` field (`git show <ref>:main/package.json | grep license` and the same for `renderer/package.json` return nothing). `author.name` is "Alexander Drozdov" in APT and "Garrett Parker" in EE2 and the fork (`main/package.json:15-16`); the fork did not change it. `repository.url` is `SnosMe/awakened-poe-trade` in APT, `Kvan7/exiled-exchange-2` in EE2, `foo-l/Exiled-Exchange-2` on the fork (`main/package.json:20`).
- GitHub reports `license: MIT` for all three repositories (`gh api repos/<owner>/<repo>`).
- Named copyright holders: Alexander Drozdov only. Neither Kvan7 nor the fork owner added a copyright line. MIT does not require one.

##### 5.2 What MIT requires

- On redistribution of the software or substantial portions, in source or binary: include the copyright notice and the permission notice (`LICENSE:12-13`). Nothing else.
- On rename: nothing. MIT neither requires nor forbids a rename, and it grants no rights to names or marks. Keeping "Exiled Exchange 2" is permitted by the licence; so is changing it.
- Not covered by MIT: game artwork from Grinding Gear Games. The app icon, tray icon, docs favicon, and README header image are one blob (`b91b5338`: `main/build/icons/icon.png`, `renderer/public/icon.png`, `docs/public/favicon.png`, `renderer/public/images/jeweler.png`), described in `README.md:1` as "Perfect Jewelers Orb". APT's README likewise uses an in-game orb image from `web.poecdn.com`. Terms for that artwork were not researched (UNVERIFIED). A rebrand is the natural moment to replace it.

##### 5.3 Third-party notices shipped by the fork

- `main/third-party-licenses/LICENSE-Apache-2.0.txt` (202 lines, Apache-2.0 text) and `main/third-party-licenses/LICENSE-Awakened-PoE-Trade-MIT.txt` (blob `f93131fb`, identical to `LICENSE`). Both were added by the fork in `6b653d57` "Add opt-in screen OCR fallback"; neither exists in APT or EE2.
- The build script downloads `cv-ocr.zip` from APT release `v3.20.10007` with a pinned SHA-256 and ten `tessdata_fast` models at a pinned revision with per-model SHA-256 (`main/build/script.mjs:11-14,39-46`; hashes in `main/ocr-languages.json`). It then writes into `build/cv-ocr/`: `licenses/LICENSE-Apache-2.0.txt`, `licenses/LICENSE-Awakened-PoE-Trade-MIT.txt`, `OCR_LANGUAGES.json`, and a generated `THIRD_PARTY_NOTICES.md` (`script.mjs:47-59`) stating that Tesseract, its language data, and OpenCV are Apache-2.0 and that APT is MIT. `build/cv-ocr` is packaged through `extraResources` (`main/electron-builder.yml:14-16`).
- Contents of the packaged directory were not inspected here. `PROJECT_STATUS.md:96` records that a local macOS arm64 package "contains all ten models, the language manifest, and third-party notices".
- Not checked: whether the binaries inside `cv-ocr.zip` (Tesseract and OpenCV builds) carry their own `NOTICE` requirements beyond the Apache-2.0 text (UNVERIFIED; the archive was not downloaded).

##### 5.4 Is the MIT obligation met?

| Distribution | Notice present? | Evidence |
|---|---|---|
| Source, all four refs | Yes | Root `LICENSE` unchanged. |
| Fork binaries | Yes, as a side effect | `electron-builder.yml:7-13` packages only `package.json`, `dist/main.js`, `dist/vision.js`, and `renderer/dist`; the root `LICENSE` is not in that list and there is no `license` option. The MIT text with Alexander Drozdov's notice reaches the package only as `cv-ocr/licenses/LICENSE-Awakened-PoE-Trade-MIT.txt`, where `THIRD_PARTY_NOTICES.md` presents it as the licence of the OCR assets, not of the application. The legal text is present; its framing understates what it covers. Not confirmed by opening a built artifact. |
| Kvan7 and APT binaries | Not evident from configuration | Same `files` list, no `extraResources`, no licence option (`git grep -i -E "license\|extraResources" upstream/master -- main/electron-builder.yml main/package.json` returns nothing). An inherited gap, not introduced by the fork. UNVERIFIED against their published artifacts. |

**Missing or weak, stated plainly:**

1. No required MIT element is missing from the fork's source tree.
2. The fork's binary carries the notice only inside the OCR resources. Shipping `LICENSE` at the top level of the package, and rewording `THIRD_PARTY_NOTICES.md` to say the application itself derives from Awakened PoE Trade and Exiled Exchange 2, would make compliance explicit instead of incidental.
3. There is no aggregated notice for bundled npm dependencies in any of the three projects (`git ls-tree -r --name-only origin/master | grep -i -E 'licen[sc]e|notice|third.party'` returns only the three files above). `dist/main.js` is an esbuild bundle minified in production (`main/build/script.mjs:88-98`), which normally strips licence comments. Inherited from APT; low severity; UNVERIFIED which dependency licences are affected.
4. `main/package.json:15-16` still names "Garrett Parker" as author on the fork. Accurate as attribution to Kvan7; a renamed product would need a deliberate decision about that field.

##### 5.5 README attribution to both ancestors

| Ref | Awakened PoE Trade | Kvan7 / Exiled Exchange 2 | Identifies itself as foo-l's fork |
|---|---|---|---|
| `origin/master` `README.md` | Yes: `:10` "Fork of Awakened PoE Trade", `:44` acknowledgments | Named throughout because the file is Kvan7's README verbatim (`:3-5`, `:12`, `:16`, `:30`) | **No.** The README presents the repository as Kvan7's project and lists Kvan7's sites as the only official downloads. |
| PR #46 `README.md` | Yes: `:13`, `:41` | Yes: `:13`, `:15`, `:40` | Yes: `:11-15` "This is foo-l's personal fork of Exiled Exchange 2, which was itself derived from Awakened PoE Trade. … independent of the upstream project and is not endorsed by Grinding Gear Games." |

PR #46 also adds `SECURITY.md:15` naming both ancestors. Until PR #46 merges, the fork's default branch has correct licence attribution but an incorrect self-description.

Not fixed by PR #46 (it changes no file under `renderer/` or `main/`):

- The in-app About page links "release notes" and "report bug" to `github.com/Kvan7/exiled-exchange-2` and shows Kvan7's Discord user id as the contact (`renderer/src/web/settings/about.vue:10,16,35,76`; the id at `:35` differs from the one in APT's `about.vue:19` and is unchanged from `upstream/master`). A user of a fork build is sent to Kvan7 for bugs in fork-only code. Kvan7's `AI_POLICY.md:1` reads "Maximum generally allowed is end of line completion. Please do not use agents or copy-paste blocks of code from llms."
- `.github/FUNDING.yml:4` (`patreon: awakened_poe_trade`) and the in-app Patreon links (`CheckedItem.vue:44`, `SettingsWindow.vue:73`) point to Alexander Drozdov's Patreon. Inherited through EE2. Harmless as attribution, but the fork's Sponsor button would show another person's Patreon.
- The translation badge points at Kvan7's Weblate project (`README.md:6` on master, `docs/download.md:40` on master and `:39` in the PR).
- `DEVELOPING.md:14` links Kvan7's workflow file on `origin/master`; PR #46 removes that reference (`git grep -i kvan7 origin/chore/fork-docs-and-setup -- DEVELOPING.md` returns nothing). Remaining Kvan7 links at the PR ref outside attribution text: `about.vue:10,16,76`, `docs/issues.md:53` (an upstream issue link), `docs/item-data.md:111` (raw file URL in Kvan7's repository), and the userstyle `@updateURL` values under `dataParser/` (`git grep -n -i kvan7 origin/chore/fork-docs-and-setup`).

---

#### 6. Rebranding cost inventory

##### 6.1 Occurrence counts

Pattern `exiled|awakened|apt-data|EE2` (case-insensitive, `EE2` as a whole word), `git grep` on `origin/master`, excluding `package-lock.json` and generated `*.ndjson`:

| Directory | Lines | Files | Notes |
|---|---|---|---|
| `main/src` | 15 | 9 | 5 user-visible strings, 5 `apt-data` paths, 1 API host, 4 clipboard-marker/comment lines |
| `main` (all) | 25 | 12 | adds `electron-builder.yml`, `package.json`, `build/script.mjs` |
| `ipc` | 0 | 0 | |
| `renderer/src` | 22 | 13 | includes 3 `awakened`-as-game-term lines that are not the product name |
| `renderer/public` | 13 | 9 | all in `data/*/app_i18n.json` |
| `renderer/specs` | 1 | 1 | a chat line in a log fixture |
| `docs` | 68 | 14 | plus 81 screenshots under `docs/reference-images` (content not inspected) |
| `.github` | 15 | 4 | issue templates, agent file, `FUNDING.yml` |
| `dataParser` | 10 | 6 | default repo path `../exiled-exchange-2`, comments |
| Root files | README 16, PROJECT_STATUS 9, FORK_ROADMAP 3, AGENTS 1, DEVELOPING 1, `versionCheck.py` 1, workspace file 1 | | |

The raw pattern from the brief also matches 15,704 "awakened" lines, of which all but about 20 are the game-data field `"awakened": false` in `items.ndjson` (870 per locale under `renderer/public/data`, 813 under `dataParser/output`). Those are not product-name occurrences. Other totals on `origin/master`: `exiled.?exchange` 96 lines in 45 files; `EE2` as a word 53 lines in 30 files; `apt-data` 11 lines in 9 files; `kvan7` 38 lines in 18 files; `foo-l` 9 lines in 6 files; `snosme` 14 lines in 8 files.

##### 6.2 Identifiers, locations, and consequences

**Package identity**

| Identifier | Location | Current value | Consequence of changing it |
|---|---|---|---|
| npm `name` | `main/package.json:2`, `renderer/package.json:2`, two lines in each `package-lock.json` | `exiled-exchange-2` | This one field drives four things, below. |
| `productName` | `main/electron-builder.yml:5` | `"Exiled Exchange 2"` | Changes installer and artifact filenames, the macOS `.app` name, and Windows shortcut and uninstall names. Not present in `package.json`, so it does not affect `app.name` at runtime. |
| `appId` | not set anywhere (`git grep appId origin/master -- main` returns nothing) | electron-builder default `com.electron.${name}` = `com.electron.exiled-exchange-2` (https://www.electron.build/docs/configuration/) | Used as `CFBundleIdentifier` on macOS and Application User Model ID on Windows. The NSIS installer GUID is derived from `appId`, or from `name` when `appId` is unset; the electron-builder docs state "you should not change appId once your application in use (or name if appId was not set)" because it breaks in-place upgrades (https://www.electron.build/docs/nsis/). |
| `author` | `main/package.json:15-16` | Garrett Parker | Shown in installer metadata. UNVERIFIED where it surfaces. |
| `repository.url` | `main/package.json:20` | `foo-l/Exiled-Exchange-2` | Already fork-specific. |

What `name` drives:

1. **User-data directory.** There is no `app.setName` or `app.setPath` call (`git grep -n -E "setPath\(|app\.setName" origin/master -- main` returns nothing). Electron's default `userData` is the per-user app-data directory plus the app name (Electron `app.getPath` docs), and `app.name` is `productName` from `package.json` if present, else `name`. With no `productName` in `package.json`, the directory is `%APPDATA%\exiled-exchange-2` on Windows, `~/Library/Application Support/exiled-exchange-2` on macOS, `~/.config/exiled-exchange-2` on Linux. The Windows path is corroborated by `docs/download.md:59-61`, `docs/issues.md:17`, and `renderer/src/web/library/settings-library.vue:12`; the macOS and Linux paths are derived from the Electron docs and were not observed.
2. **NSIS upgrade identity** (GUID), as above.
3. **macOS bundle identifier**, as above. macOS privacy grants (Accessibility, Screen Recording) are tied to the app's identity, so a new identifier means new permission prompts. UNVERIFIED for unsigned builds (`mac.identity: null`, `electron-builder.yml:35`).
4. **HTTP user-agent.** `main/src/proxy.ts:50` sends `app.userAgentFallback` on every proxied request to `www.pathofexile.com` and regional hosts, `poe.ninja`, `www.poeprices.info`, and `api.exiledexchange2.dev` (`proxy.ts:5-19`). Electron builds that string as `<AppName>/<AppVersion> Chrome/<v> Electron/<v>` with spaces removed from the name (`shell/common/application_info.cc`, `BuildApplicationUserAgent`). Requests therefore carry `exiled-exchange-2/0.16.3`. A rename changes the token these services see. Whether any of them filters on it is UNVERIFIED; nothing in the source suggests an allow-list, and the APT to EE2 rename made the same kind of change.

**User data and the `apt-data` folder**

| Use | Location |
|---|---|
| Config file `apt-data/config.json` | `main/src/host-files/ConfigStore.ts:8-12` |
| Written data files `apt-data/csv-data` | `main/src/host-files/FileWriter.ts:14-18` |
| Uploaded images `apt-data/files` | `main/src/host-files/file-uploads.ts:8` |
| OCR override `apt-data/cv-ocr` | `main/src/vision/link-main.ts:53` |
| Tray "Open config folder" | `main/src/AppTray.ts:57` |
| Docs and UI text | `README.md:21-24`, `docs/download.md:59-62`, `docs/issues.md:19`, `settings-library.vue:12` |

- `apt-data` is the APT-era name, kept unchanged by EE2 (`origin/awakened-upstream:main/src/host-files/ConfigStore.ts:8`). All five code paths are relative to `app.getPath("userData")`, so renaming the package moves them together without touching these files. Renaming the `apt-data` subfolder itself would break the documented copy-from-APT migration and gains nothing.
- **If `name` changes with no migration:** `ConfigStore.load()` returns `null` when the file is missing (`ConfigStore.ts:24-30`), so the app starts with default settings. Hotkeys, widget layout, league, account name, uploaded images, and custom OCR data are not deleted, but the app no longer sees them. Electron session data (cookies, including Cloudflare cookies used by the proxy at `proxy.ts:52`, and any state of the embedded trade-site `webview`, `OverlayWindow.ts:51`) also lives under `userData` by default and is left behind.
- **The directory is currently shared with Kvan7's build.** Same `name` means the same `userData`. The single-instance lock (`main.ts:21`) is also per-`userData`, so the two builds cannot run together (UNVERIFIED at runtime).
- **Config-schema collision, already present in source.** The fork used `configVersion` 36-39 for its own migrations (`origin/master:renderer/src/web/Config.ts:706-735`: copy mode, OCR enable, OCR language, window-title reset). `upstream/dev` uses 36 for a different migration (`upstream/dev:renderer/src/web/Config.ts:695-703`, `filterBladeKey`). The open sync branch works around it by re-running upstream's migration as version 40 with the comment "Upstream runs this migration as version 36; the fork had already used 36-39." (`origin/sync/upstream-dev:renderer/src/web/Config.ts:743-744`). Because both builds read and write the same `config.json`, a user who alternates between them gets a config whose version number means different things to each. There is no downgrade guard: the "Incompatible configuration" dialog is commented out (`origin/master:renderer/src/web/Config.ts:80-86`). Every future upstream migration will need the same renumbering while the directory is shared. Runtime effect UNVERIFIED.

**Auto-update**

| Item | Location | Value |
|---|---|---|
| Feed | `main/electron-builder.yml:1-4` | GitHub provider, `owner: foo-l`, `repo: Exiled-Exchange-2` (Kvan7 and APT use bare `"github"`) |
| Updater | `main/src/AppUpdater.ts` | `electron-updater`; no auto-download for portable or macOS (`:38-45`) |
| Metadata files | `.github/workflows/main.yml:62-71` prints `latest.yml`, `latest-linux.yml`, `latest-mac.yml` | Names are fixed by electron-builder and do not contain the product name |
| Publish trigger | `.github/workflows/main.yml:58` | `npm run package -- -p onTagOrDraft` |
| Artifact names | derived from `productName` | Kvan7 v0.16.3 assets: `Exiled-Exchange-2-Setup-0.16.3.exe` (+ `.blockmap`), `Exiled-Exchange-2-0.16.3.exe`, `Exiled-Exchange-2-0.16.3.AppImage`, `Exiled-Exchange-2-0.16.3-universal.dmg` (+ `.blockmap`) |
| Places that hard-code artifact names | `docs/download.md:16-19`, `README.md:3` (master) / `:19` (PR), `versionCheck.py:10` (regex `Exiled-Exchange-2-Setup-(\d+\.\d+\.\d+)`), `testUpdate.sh` | |

- The fork has **zero published releases** (`gh api 'repos/foo-l/Exiled-Exchange-2/releases?per_page=5' --jq length` returns 0). No installed fork build exists whose update feed, installer GUID, or data directory would need migrating. This is the single most important cost fact: the expensive parts of a full rename are free today and stop being free at the first release.
- The feed is already separate from Kvan7's. A Kvan7 install never updates to a fork build, and the reverse.
- With identical NSIS identity, running the fork installer on a machine that has Kvan7's EE2 is treated as an upgrade of the same application and replaces it (derived from the electron-builder GUID documentation; UNVERIFIED).

**User-visible strings in code**

| String | Location |
|---|---|
| Tray tooltip "Exiled Exchange 2 v…" | `main/src/AppTray.ts:26` |
| macOS Accessibility dialog (name ×2, "EE2" ×1) | `main/src/main.ts:40,42` |
| Log line "restart EE2" | `main/src/main.ts:153` |
| "You need to restart Exiled Exchange 2 with administrator rights." | `main/src/windowing/OverlayWindow.ts:188` |
| HTML `<title>` (visible in the browser client) | `renderer/index.html:9` |
| Loading screen | `renderer/src/web/overlay/LoadingAnimation.vue:9` |
| About page name and Kvan7 links | `renderer/src/web/settings/about.vue:5,10,16,76` |
| League fallback label | `renderer/src/web/price-check/PriceCheckWindow.vue:452` |
| Commented-out dialog text | `renderer/src/web/Config.ts:82,84` |
| Clipboard sentinel `__EE2_FORCE_EMPTY_…` | `main/src/shortcuts/HostClipboard.ts:64,68` (internal; no need to change) |
| Build temp/marker names `ee2-ocr-`, `.ee2-source-sha256` | `main/build/script.mjs:22,25` (internal) |

No Electron window title is set in code (`git grep -n "title:" origin/master -- main/src` shows only the two dialogs above); the overlay window takes its title from `renderer/index.html`.

**Translations** (`renderer/public/data/<locale>/app_i18n.json`)

| Locale | "Exiled Exchange 2" | "EE2" | "APT" |
|---|---|---|---|
| en | 1 (`:387`) | 4 (`:140,141,401,421`) | 0 |
| de, es, fr, ja, ko, pt, th | 1 each (`settings.title`) | 0 | 0 |
| ru | 1 (`:323`) | 0 | 1 (`:343`, inherited "окно APT") |
| cmn-Hant | 0 | 0 | 0 |

Thirteen lines across nine files. Two of the four English "EE2" strings (`:401`, `:421`) are fork-added. The non-English files are synced from Kvan7's translation project, so editing `settings.title` in eight locales creates a merge conflict each time upstream touches the same line.

**Documentation site and GitHub**

| Item | Location | Value / consequence |
|---|---|---|
| VitePress base path | `docs/.vitepress/config.js:3` | `/Exiled-Exchange-2/`; equals the repository name. Changes only if the repository is renamed. |
| Pages URL | `gh api repos/foo-l/Exiled-Exchange-2/pages` | `https://foo-l.github.io/Exiled-Exchange-2/`, `build_type: workflow`. Whether GitHub redirects a project Pages URL after a repository rename was not checked (UNVERIFIED). |
| Site title, description | `config.js:6-7` | "Exiled Exchange 2" |
| Site version | `config.js:23` | `appVersion: '0.16.3'`, used to build download links |
| Releases and social links | `config.js:25,31` | Kvan7 on master; foo-l in PR #46 |
| Search-console tag | `config.js:12` | Kvan7's `google-site-verification`; removed in PR #46 |
| Docs pages with the name | 14 files, 68 lines | `download.md` 13, `LargeDemo.csv` 12, `issues.md` 10, `gfn-feasibility.md` 8, `macos-qa.md` 5, `macos-setup.md` 4, `config.js` 4, `faq.md` 3, `ocr-guide.md` 3, `xp-tracker.md` 2, others 1 |
| Issue templates | `.github/ISSUE_TEMPLATE/bug-report.yml:13,15,21,23,29,31,59`, `config.yml:4,7,10` | Kvan7 URLs on master; foo-l URLs in PR #46; "EE2" at `:59` in both |
| Agent file | `.github/agents/ee2-maintainer.agent.md` | filename and `name: EE2 Maintainer` |
| Funding | `.github/FUNDING.yml:4` | `patreon: awakened_poe_trade` |
| Workspace file | `exiled-exchange-2.code-workspace` (filename) | APT's was `awakened-poe-trade.code-workspace`; EE2 renamed it |

**Icons and images**

- Twelve files under `main/build/icons/` plus `renderer/public/icon.{ico,png}`, `docs/public/favicon.png`, `renderer/public/images/jeweler.png`. `icon.png`, the favicon, and `jeweler.png` are the same blob (`b91b5338`), an in-game orb image. Whether any icon contains the product name as text was not determined (images were not opened); the blob identity with a game-item image suggests not.
- 81 screenshots in `docs/reference-images/` and externally hosted images (`i.imgur.com`, `imgur.com` in `docs/index.md`, `ocr-guide.md`) may show the name in window chrome. Not inspected.

**External services keyed on a name**

| Service | Location | Key | Consequence |
|---|---|---|---|
| Kvan7's price API | `main/src/proxy.ts:18`, `renderer/src/web/background/Prices.ts:173,193,200` | host `api.exiledexchange2.dev` | Independent of the product name, but the fork depends on a service run by the person it would be rebranding away from. Whether that API checks the user-agent is UNVERIFIED. |
| poeprices.info | `renderer/src/web/price-check/price-prediction/poeprices.ts:37,96,111` | `s`/`source` = `"awakened-poe-trade"`, with the comment "might be required name here" | EE2 kept APT's identifier through its own rename. Leave it unchanged. |
| Trade site and poe.ninja | `main/src/proxy.ts:50` | user-agent token from `name` | See above. UNVERIFIED. |
| Weblate (Codeberg Translate) | `README.md:6`, `docs/download.md:40` | project slug `exiled-exchange-2` | Kvan7's project. The fork has no translation project; fork-only strings exist in English only (`U..O` touches `en/app_i18n.json` and no other locale). A rename does not change this, but it removes any expectation that upstream translators cover fork strings. Ownership of the Weblate project was not checked (UNVERIFIED). |
| Crowdin | `crowdin.yml` | file mapping only, no project id | Inherited from APT; no name dependency. |
| Look-alike domain | `origin/master:docs/faq.md:72-74` | "Is exiledexchange2.com an official website? No" | The existing name already has an impersonation problem that Kvan7 documents. A fork shipping binaries under the identical name adds a second unofficial source of "Exiled Exchange 2" installers. |

##### 6.3 Options

Effort figures are estimates from the inventory above, not measurements.

**(a) Keep the name and all identifiers; mark as a fork in docs only**

- Work: merge PR #46 (README, docs, templates, `SECURITY.md`). Then fix what it leaves: About-page links and contact (`about.vue:10,16,35,76`), `FUNDING.yml`, translation badge. About 6 lines in 3 files. Under half a day.
- Upstream-sync cost: lowest; no extra conflict surface.
- Risks:
  - Fork binaries are indistinguishable from Kvan7's at runtime: same tray tooltip, About name, installer filename.
  - Same NSIS identity and same data directory as Kvan7's build: the fork installer replaces an existing upstream install, and both builds share one `config.json` with colliding schema versions (36-39 vs 36), a collision that recurs on every upstream config migration.
  - Kvan7's README says his two sites are the only official downloads and that anything else "may be malicious". A third-party build with the same name is what that warning describes.
  - Deferring the decision makes option (c) expensive after the first release.

**(b) Rename the display name only; keep `name`, default `appId`, data directory, `apt-data`**

- Work: `productName` (`electron-builder.yml:5`); 5 main-process strings in 3 files; 4 renderer strings plus `index.html`; 13 translation lines in 9 files; site title; artifact names in `docs/download.md`, README, `versionCheck.py:10`, `testUpdate.sh`; about 68 doc lines; optionally new icons. About one day plus packaging checks on three operating systems.
- Upstream-sync cost: moderate and permanent. About 12 source lines and 8 non-English translation lines conflict whenever upstream edits them.
- Risks:
  - Solves recognisability but none of the technical collisions: NSIS GUID, bundle identifier, data directory, and config-version collision are all unchanged, because they follow `name`, not `productName`.
  - Changing `productName` changes the Windows install directory and shortcut names while the GUID stays the same; how the NSIS upgrade behaves in that case was not verified.
  - Two names for one thing (display name versus folder and bundle id) complicates support instructions.

**(c) Full rename: package name, explicit app id, data directory, artifacts; update feed already separate**

- Work, as migration steps:
  1. Choose a name that does not contain "Path of Exile" or "PoE" and is not confusable with `exiledexchange2.com`. Not researched here.
  2. Set `name` in `main/package.json:2` and `renderer/package.json:2` and regenerate both lockfiles; set `productName`; add an explicit reverse-DNS `appId` to `electron-builder.yml` (currently absent).
  3. Add a one-time settings import: when the new `userData/apt-data/config.json` does not exist and `<appData>/exiled-exchange-2/apt-data` does, **copy** (not move) that folder, then run the existing `upgradeConfig`. Copy, because Kvan7's build may still be installed and still uses the old folder. Natural place: `ConfigStore` (`main/src/host-files/ConfigStore.ts`). Needs a unit test and a manual check per operating system. Keep the `apt-data` subfolder name so the other four code paths need no change.
  4. Once the directory is no longer shared, config versions collide only at import time; decide whether to keep renumbering upstream migrations or to track fork migrations in a separate field.
  5. Update the strings, translations, docs, artifact names, and scripts listed under (b).
  6. Replace the icon set (16 files) if the game-art icon is to go.
  7. Leave unchanged: `LICENSE`, both ancestor attributions in README, the poeprices `source` value, `api.exiledexchange2.dev` hosts, the `apt-data` folder name.
  8. Publish the first release under the new identity. No bridge release is needed because no fork release exists. If a release under the current identifiers were published first, existing users would need a manual reinstall (a different `appId` cannot be reached by NSIS in-place upgrade), a second migration path for their data, and new macOS permission grants.
  9. Optional and separable: rename the repository. That changes the Pages base (`config.js:3`), `electron-builder.yml:4`, `package.json:20`, badges, and issue-template URLs.
- Effort: 2-3 days including the import code, its tests, and three-platform packaging checks. The platform checks need real machines; `PROJECT_STATUS.md:197` already notes CI cannot validate them.
- Upstream-sync cost: the same string conflicts as (b), plus two small permanent differences (`name`, `appId`).
- Risks:
  - Changed user-agent token toward the trade site, poe.ninja, and Kvan7's API (UNVERIFIED impact).
  - Continued dependency on Kvan7's price API under a different product name; he could restrict it.
  - Loss of the recognisable name for search and support.
  - Translation contributions for the fork have no home.
- Benefits: side-by-side installation with upstream; no shared config file; bug reports and support requests are unambiguous; the fork stops being an unofficial "Exiled Exchange 2" download.

##### 6.4 Recommendation

**Option (c), done before the first fork release, with the repository rename left out (step 9).** If the owner does not intend to publish binaries for other people, option (a) with PR #46 and the About-page fixes is enough, and the rest of this recommendation does not apply.

Reasons, in order of weight:

1. **The cost is at its minimum now and rises at the first release.** The fork has zero releases, so there is no installed base, no update feed, no NSIS GUID, and no macOS permission grant to migrate. The electron-builder documentation says the app id must not change once an application is in use. Roadmap item 14 (`FORK_ROADMAP.md:81`, release validation) is the point of no cheap return.
2. **The shared identifiers already cause a defect in source.** Fork and upstream write the same `config.json` with different meanings for versions 36-39, and the sync branch needs a renumbering workaround. Options (a) and (b) keep that for every future upstream migration.
3. **Option (b) buys the visible half and keeps the technical half of the problem**, at roughly the same string-editing cost as (c).
4. **Upstream's stated position.** Kvan7's README treats any other download location as unofficial, and his `AI_POLICY.md` rules out agent-written contributions, so the fork's OCR and input work is unlikely to be merged upstream. A build that sends its users to Kvan7's issue tracker under Kvan7's product name is the worst arrangement for that relationship.
5. **Licence position is neutral.** MIT permits either choice. A rename needs only that `LICENSE` and the attribution to both ancestors stay, which PR #46 already provides in the README.

What would change this recommendation: evidence that the trade site or Kvan7's price API rejects an unknown user-agent token (test with one request from a renamed dev build before committing), or a decision that the fork stays private.

---

#### 7. Not determined

- Any runtime behaviour: installer upgrade behaviour between Kvan7's build and the fork's, shared-config effects, single-instance interaction, macOS permission persistence, the actual user-agent string on the wire.
- Contents of a packaged fork artifact (whether `cv-ocr/licenses/*` and `THIRD_PARTY_NOTICES.md` are present, whether any other licence file is included). Relied on `PROJECT_STATUS.md:96` for the one recorded check.
- Contents and licence notices inside `cv-ocr.zip` from APT release v3.20.10007.
- Whether Kvan7's or SnosMe's published binaries include the MIT notice.
- Whether poeprices.info, poe.ninja, the trade site, or `api.exiledexchange2.dev` key on the `source` value or the user-agent.
- Who operates `exiledexchange2.com`, and the ownership and settings of the Weblate project.
- Whether icons or the 81 reference screenshots display the product name (images not opened).
- Whether lowercase release-asset URLs resolve on GitHub, and whether a project Pages URL redirects after a repository rename.
- Trademark status of "Exiled Exchange 2" or "Awakened PoE Trade", and Grinding Gear Games' terms for fan tools and game artwork.
- Which bundled npm dependencies require notice retention in the minified bundle.
- macOS and Linux user-data paths were derived from Electron documentation, not observed.
- Git dates were taken as recorded and not cross-checked against release dates.
