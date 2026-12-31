# main/

The Electron main process: global hotkeys, the clipboard and game input, game window tracking, the overlay window, the local HTTP and WebSocket server, and OCR. The interface is in `renderer/`; types and pure helpers shared with it are in `ipc/`.

## Commands

Run them in `main/`, or from the repo root with `--prefix main`. The root `package.json` only chains main and renderer.

| Task       | Command                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| Dev run    | `npm run dev`, with `npm run dev --prefix renderer` running: the overlay loads the renderer's Vite server on port 5173 |
| Build      | `npm run build` (`tsc --noEmit`, then `build/script.mjs --prod`)                                                       |
| Type check | `npm run check-types`                                                                                                  |
| Lint       | `npm run lint` (`eslint src`)                                                                                          |
| Format     | `npm run format` (prettier, rewrites files)                                                                            |
| Tests      | `npm test`; one file: `npx vitest run specs/<name>.test.ts`                                                            |
| Coverage   | `npm run test:coverage`                                                                                                |
| OCR models | `npm run verify:ocr-models`, after `npm run build`                                                                     |
| Package    | `npm run package`, after `npm run build` in main and in renderer                                                       |
| Retitle    | `npm run check:overlay-retitle`: a manual check on a Mac, takes the focus for about 17 seconds                         |

- `tsc` checks `src`, `specs` and `vitest.config.mts`, so test code must type-check (`strict`). ESLint checks only `src`. Prettier skips `build/`.
- The pre-commit hooks run `fix`, `format` and `check-types` here; the first two rewrite files.

## Package and dependencies

- `name` in `package.json` is `exile-emporium`, and Electron names the settings folder after it (`<appData>/exile-emporium`). Do not add `productName` there: the folder would become `<appData>/Exile Emporium`. The product name, the app id `io.github.foo-l.exile-emporium` and the update feed are in `electron-builder.yml`. `specs/app-identity.test.ts` checks all of this, because an upstream sync can bring upstream's name back.
- The version in `package.json` and `package-lock.json` must match three files outside `main/`; `scripts/check-versions.py` checks it (root `AGENTS.md`).
- `uiohook-napi` and `electron-overlay-window` are `external` in `build/script.mjs`, load from `node_modules` at run time, and must stay in `dependencies`. esbuild bundles every other package except `electron`.
- electron-builder copies `dependencies`, with everything they depend on, into `app.asar`. Build, test and lint tools go in `devDependencies`.
- `postinstall` applies the patches in `build/` (patch-package). `app-builder-lib+26.18.0.patch` adds `--ozone-platform=x11` to the AppImage `AppRun`. Each patch names the version of its package: look at it when electron-builder or `electron-overlay-window` is updated.
- `electron-overlay-window+5.0.1.patch` changes only the macOS code (`src/lib/mac.mm`): the library keeps the title it was started with, lets a window go when its title changes, and takes a window that gets the title. The package ships compiled binaries, so `postinstall` then runs `build/overlay-window-mac.mjs`, which on macOS compiles the package for arm64 and x64 with `node-gyp` over its two macOS prebuilds. That needs the Xcode command line tools and, the first time with each Node version, network access: the script fetches Node's headers itself, checks them against Node's `SHASUMS256.txt` and keeps them in `node_modules/.cache`. node-gyp cannot unpack its own download with the tar that `overrides` pins, so a change of that override or of `node-gyp` is checked with an empty `~/Library/Caches/node-gyp`. After a change to the patch, or an update of the package, run `npm run check:overlay-retitle` on a Mac: no automated test covers it.

## Build (`build/script.mjs`)

- It reads its paths from the working folder: run it through the npm scripts.
- It writes `dist/main.js` (from `src/main.ts`) and `dist/vision.js` (from `src/vision/link-worker.ts`). A new output must be added to the `files` filter in `electron-builder.yml`, which ships only those two from `dist`, and its metafile to the `bundledLicences` call.
- `npm run dev` rebuilds `main.js` on change and restarts Electron. `vision.js` is built once per run: restart `npm run dev` after a change to the worker code.
- `process.env.STATIC` and `process.env.VITE_DEV_SERVER_URL` are compile-time defines in the bundles. In the specs they are ordinary environment variables.
- `--prod` also writes `dist/licenses.md`, the licence texts of the bundled packages. `build/licenses.mjs` fails the build when a bundled package has neither a licence file nor a licence in its `package.json`.

## OCR assets and languages

- `build/cv-ocr/` is generated and gitignored; do not edit it. `script.mjs` fills it from the pinned Awakened PoE Trade `cv-ocr.zip` and the `tessdata_fast` models in `ocr-languages.json`, and checks the SHA-256 of every download. To change its contents, change the pinned URL and hash in `script.mjs`, or `ocr-languages.json`.
- It is rebuilt when its `.ee2-source-sha256` marker no longer matches the archive hash and `ocr-languages.json`. The first build needs network access; a failed download or checksum stops the build.
- `build/unzip.mjs` unpacks the archive. It refuses symlinks and entries outside the target folder; keep both checks.
- Keep every file in `third-party-licenses/`: `script.mjs` copies the Apache-2.0 and Awakened PoE Trade MIT texts into `cv-ocr/licenses`, and `electron-builder.yml` ships the other three. When the pinned `cv-ocr.zip` changes, check `OCR-RUNTIME-NOTICES.txt` against the new files.
- A new OCR language needs its model and SHA-256 in `ocr-languages.json`, the model file in `requiredAssets` in `src/vision/link-main.ts`, the language in `specs/ocr-language.test.ts`, the `screenOcrLanguage` type in `renderer/src/web/Config.ts`, and an option in `renderer/src/web/settings/general.vue`.
- Map languages to models only through `resolveOcrModelSet` in `ipc/OcrLanguage.ts`.
- At run time the assets come from `<userData>/apt-data/cv-ocr` when that folder holds every file in `requiredAssets`, otherwise from the bundled `cv-ocr` (`process.resourcesPath` when packaged, `build/cv-ocr` in dev).

## Packaging (`electron-builder.yml`)

- `build/check-resources.mjs` (`afterPack`) fails the package when an `extraResources` entry is missing; electron-builder alone only warns.
- `build/apprun-patch.test.mjs` is not a test. It is the `artifactBuildCompleted` hook that fails an AppImage build whose `AppRun` lacks the patch above.
- macOS packages are signed ad hoc. `build/mac-requirement.mjs` (`afterSign`) re-signs the app bundle with the designated requirement `identifier "<appId>"`, so that Squirrel.Mac accepts the next ad-hoc build as an update. macOS updates install from the zip target and `latest-mac.yml`.
- After the re-sign, `mac-requirement.mjs` runs `codesign --verify --deep --strict` and fails the build unless `codesign -d -r-` shows the designated requirement `identifier "<appId>"`. macOS matches the Accessibility permission to the app by it. `specs/app-identity.test.ts` also checks that `electron-builder.yml` keeps `identity: "-"` and the `afterSign` hook, because an upstream sync can bring `identity: null` back.
- Do not set `mac.requirements`: electron-builder applies it to every nested binary, which then fails its own requirement, and `codesign --verify` stops the build.
- For a local macOS package, set `CSC_KEYCHAIN` to an empty or missing keychain path. With `identity: "-"`, electron-builder first looks in the keychain for a signing identity whose name contains `-`. If it finds one, it signs nested code with it; `mac-requirement.mjs` then re-signs only the app bundle, which leaves mixed signatures. CI runners have no identities.
- `build/start-test.mjs` starts the unpacked app in `dist` (`win-unpacked`, `linux-unpacked`, `mac-universal`) with a temporary settings folder. It fails unless the overlay page renders, the log has the line with the system and the version, and no `error` line outside `ALLOWED_ERRORS`. The Build workflow runs it on Windows and Ubuntu after packaging. It does not start the installer, the portable exe, the AppImage or the dmg. On macOS it needs a terminal with the Accessibility permission. A new log line that starts with `error` on a machine without the game goes into `ALLOWED_ERRORS`, or the Build fails.

## Services and events (`src/`)

- Services receive `ServerEvents`, `Logger` and the services they use as constructor arguments. `main.ts` creates them (`server.ts` creates `ConfigStore`). No other file imports `eventPipe`.
- Event names and payloads come from `ipc/types.ts`.
- Log lines start with a level and a tag: `logger.write("warn [Shortcuts] ...")`.
- `docs/troubleshooting/index.md` quotes log lines of this package word for word. When a quoted message changes, change it there.
- `docs/reference/what-the-app-reads.md` tells users what this process reads, writes and contacts. Update it when that changes.
- The flags `--listen=[host][:port]`, `--no-overlay` and `--no-updates` are documented in `docs/reference/command-line.md`, and so is `--after-permission-restart`, which the app passes only to its own relaunch from the Accessibility dialog (`platform/restartMark.ts`). Any other `app.relaunch` uses `plainRelaunchArgs`, so that the mark does not stick.
- `renderer/e2e/fake-host.ts` stands in for this process (`/config`, `/events`, the proxy) in the e2e tests. Keep it in step when those change.

## Local server (`server.ts`, `proxy.ts`, `host-files/requestGuards.ts`)

- A new HTTP route calls `refuseOthers` before it reads or changes anything.
- The session token is new at every start. It reaches the page only through the overlay and tray URL (`appPageUrl`); `server.ts` trades it for the HttpOnly, SameSite=Strict `ee2-session` cookie. Keep `isSessionToken` timing-safe.
- Map request paths to files only through `resolveInside` and `serveFile`: they refuse paths outside the root and answer 404 on errors.
- The proxy forwards only to the hosts in `PROXY_HOSTS`. A new proxied site must be added there.
- Dev builds (`VITE_DEV_SERVER_URL` set): the server listens on port 8584 and the renderer's Vite server proxies to it. It serves no static files and skips the session checks, and `ConfigStore` neither saves nor imports.

## Files on the user's machine (`host-files/`)

- App data stays under `<userData>/apt-data/`. Only `FileWriter` may write elsewhere, to the user's `libraryOutputPath`.
- One exception, read-only: on the first load with no `apt-data` folder, `ConfigStore` copies `<appData>/exiled-exchange-2/apt-data` once. That folder belongs to upstream's app, and was this app's own up to v0.17.0-beta.1. Never write to it or delete it. `specs/app-identity.test.ts` checks that it is not this app's own folder.
- `ConfigStore` writes one save at a time, in the order they arrive, to a `.saving` file that it renames over the config; on Windows it retries a blocked rename. Keep all three: an older save must not replace a newer one, and a failed save must not cut the config short.
- Default game file locations are in `POSSIBLE_PATH` in `GameConfig.ts` and `GameLogWatcher.ts`. When more than one candidate exists (standalone and Steam), `guessFileLocation` returns null; do not pick one.
- `LootFilterFile` reads the user's `lootFilterPath` on `update-host-config` and on `read-loot-filter`, and sends the text only when its stamp (time, size, path) differs from the one the page holds. Never write or watch that file.

## Hotkeys and game input (`shortcuts/`, `platform/`)

- `HostClipboard` writes an empty text (a marker on Linux) before the copy chord instead of reading the old text, so the one read of a press never sees an earlier item. It never saves or restores the user's clipboard: saving it would be a read. Chat and stash search paste through `throttleClipboardInput`, which throttles them and never reads the clipboard.
- `ItemTextSource.readItemText` gets the copy chord as a callback. It calls it after it has prepared the clipboard, and at most once per read. A press during a read shares that read.
- After a failed `price-check` copy with `screenOcrEnabled`, send `ocrNotice: "press-again"`; the next press within 15 s runs `captureAndSendItemText` without the copy chord. A press while that screen read runs reads nothing. The `ocr_press-again` text in the renderer's `app_i18n.json` states the 15 seconds. With OCR off, send `ocrSuggestion` with the detected `HostEnvironment`. Other `copy-item` targets always read the clipboard.
- With `consoleStream` on (`HostConfig`), `Shortcuts` wraps the `GameInputPort` so that no key reaches the window, a `price-check` press reads the screen at once (`NextPressScreenRead.press(…, true)`) or, with OCR off, sends `ocrSuggestion`, and `paste-in-chat`, `stash-search` and the other `copy-item` targets return before they touch the clipboard. A new action that types into the game needs the same early return.
- `OVERLAY->MAIN::gamepad-price-check` (the overlay saw the controller button) runs `runAction`, the same function as a registered hotkey, only while `HostConfig.gamepadPriceCheck` is true and the game window is active and with no held modifier keys.
- The heist gem press (`ocr-text`) captures the screen only with `screenOcrEnabled`, checked at press time. The renderer also sends that hotkey only then.
- Wrap every `uIOhook` listener with `guardHookListener`: uiohook-napi aborts the process when a listener throws. A listener that is removed later must be the same wrapped function, kept in a field as in `WidgetAreaTracker`.
- Send keys through the `GameInputPort` (`this.gameInput`, or the `input` argument), not `uIOhook.keyTap`, so that tests can pass a fake. `Shortcuts.create` accepts `input`, `itemTextSource` and `ocr` overrides.
- `platform/GameServices.ts` holds types only: `import type`, never a runtime import of Electron or a native module.
- Hotkeys the game reserves (`allShortcuts` in `updateActions`) are never registered. The advanced copy chord stays in that set.
- `HostClipboard` accepts clipboard text as an item only when it starts with one of the `LANGUAGE_DETECTOR` lines. A new game language needs its lines there.
- macOS pastes and selects with Meta where other platforms use Ctrl, and Linux has clipboard and chat-focus workarounds. Keep each platform branch when changing these flows.

## OCR worker (`vision/`)

- Code reachable from `link-worker.ts` runs in a worker thread without Electron. Import `electron` only in `link-main.ts`. `link-main.ts` imports `link-worker.ts` with `import type` only, so that the worker code stays out of `dist/main.js`.
- The worker's `init` may fail only when Tesseract fails to load: item text needs nothing else. OpenCV and the Heist gem finder load after it, and a failure there is reported by `findHeistGems` alone. `OcrWorker` does not try a failed start again for 30 seconds.
- Keep the worker lazy. `OcrWorker` starts it on the first call that needs it, and `Shortcuts` calls `updateOptions` only with OCR on, so Tesseract is not loaded while OCR is unused.
- An item read calls `readItemCode` (`item-code.ts`) before `recognizeText`: the text of a QR code from the bridge page `docs/tools/qr-bridge.md` is sent as a copied item, with `fromScreen`, when it passes `isPoeItem`; any other text counts as no code. `docs/.vitepress/qr-payload.js` writes its payload; change both together. jsQR gets only the area `findCodeArea` returns: on a whole capture it costs about half a second.
- `recognizeText` inverts every image before Tesseract reads it (`readWords` in `link-worker.ts`) and sets `tessedit_do_invert` to 0 for that read: the game draws light text on dark, and Tesseract otherwise tries each line both ways. It sets the variable back afterwards, because the Heist gem lookup shares the instance.
- `readTooltipLines` (`tooltip.ts`) decides what is read. `locateTooltip` finds the tooltip without Tesseract: `findTextLines` (`text-lines.ts`) returns the places with light strokes in a line as words without letters, and `findTooltip` takes them like words that were read. It looks at the window and at half its size, at half and a quarter when it is 1600 px tall or more (`isSmallForOcr`), each with both levels of `STROKE_LIGHT` (orange, red and blue text is dimmer than the names on the ground, so one high level sees only those), and takes the place that weighs most. `readTooltip` then reads only the area close around those rows, enlarged so that its words are 36 px tall, up to `MAX_ENLARGED_PIXELS`, and reads on above and below while a row is near the edge, never beyond the top and bottom of `tooltipArea`. A row that ends near a side of the area is read again alone in a wider one (`withWholeRows`), again until it is whole; the new read counts only when the row goes on across the side, so a label of the modifier beside it ("Prefix", a tier) stays out. When it reads less than `MIN_READ_SHARE` of what was found, the whole window is read to find the tooltip by its words, and the read that scored most is returned. Without a tooltip the window is read once more, a small one doubled, and all its lines are returned. The game centres every row of a tooltip on one vertical line; a row with a skill icon is centred with the icon. `findTooltip` scores every run of words by the confidence Tesseract gives them, less for a run off that line, and takes the line whose rows score most: so the labels and background marks beside a row are left out of it. With the image it weighs that score by how dark the ground behind the rows is, and less for rows with a common left or right side (chat, lists). A place whose weight is under `MIN_WEIGHT_SHARE` of its score is not read directly. A gem's name, tags and level are aligned on the left beside its icon and not centred: `headerRows` finds them above the first centred row, and `withHeader` reads them as an area of their own. `withMissedRows` reads a row alone that was found and not read: Tesseract joins the ornaments of the title with the base type and reads neither. `withLostWords` comes next: a row with letters beside it that the read left out is read again alone, with `liftBlue` and a lower contrast floor, when it is centred together with them. It looks no farther beside the row than `INK.gap` word heights between letters: at `SEGMENT_GAP` the labels of a long modifier were read into its row. `withSureNumbers` comes last: a word with a digit and a confidence under `SURE_NUMBER` is read again alone from the same capture, because beside other words Tesseract adds digits ("94%" as 949%); the new read counts only when it is surer, is a value, and lost neither its `%` nor its start. The distances in `tooltip.ts` are in word heights. Measure with the benchmark in `maintainers/ocr-benchmark.md` before changing any number there. The words of two captures are the fixtures of `specs/ocr-tooltip.test.ts`.
- `bgraToGrayscale` (`image.ts`) makes red brighter than its luminance: "Corrupted" is pure red and is lost with the background otherwise. A change of the grey values or of `CONTRAST` must keep it readable. The blue of cold damage is lost too, but only `withLostWords` sees it lifted: `bgraToGrayscale` keeps the blue channel in `blue` for `liftBlue`. Lifting it for every read made other captures worse.
- The capture reaches the worker as raw pixels: `captureScreenshot` returns the BGRA bytes of `NativeImage#toBitmap`, and `link-main.ts` moves a copy of them to the worker. Only `OcrLog` encodes a PNG (`toPNG`), and only while it is on: encoding a 1920x1080 capture costs about 250 ms of the main thread.
- The worker runs language changes and recognitions one at a time (`enqueue` in `link-worker.ts`): they share one Tesseract instance. A new worker method that uses it goes through `enqueue`.
- `POST /read-picture` (`host-files/picture-upload.ts`) hands a pasted picture to `Shortcuts.readPastedPicture`, the second caller of the screen read's path: no capture, no OCR log. `pictureRefusal` is asked before the body is collected and again before decoding, and the header is checked (`vision/picture-file.ts`) before anything decodes it.
- Heist gem recognition uses the app language (Russian, otherwise English). Item OCR uses `screenOcrLanguage`; the renderer resolves `auto` before it sends it.

## Game window and overlay (`windowing/`)

- Title matching and GeForce NOW detection are pure functions in `ipc/HostEnvironment.ts`; change them there.
- `desktopCapturer.getSources` is called only through `listOtherWindows`, which drops the app's own windows by the native id in `BrowserWindow#getMediaSourceId()`, never by title.
- Window enumeration for detection must not prompt. On macOS, check `systemPreferences.getMediaAccessStatus("screen") === "granted"` first. On Wayland every enumeration opens the portal picker: enumerate only when OCR is enabled, and never poll. `captureScreenshot` does not check, so call it only from OCR actions.
- `OverlayController.attachByTitle` takes one exact title per process. When detection finds no game window (`fallback`), `GameWindow` detects again every 5 seconds instead of attaching to a guessed title. The GeForce NOW client's own window ("GeForce NOW") is never the target: the client gives its window the game's title only while a session runs, so an open client alone is `fallback` with `cloudProvider` set. On Wayland, and when detection cannot run, it attaches to the default title. On macOS without Screen Recording, a running GeForce NOW client (`pgrep -x GeForceNOW`, no prompt) selects the title "Path of Exile 2 on GeForce NOW" instead; when that client starts after the app and the overlay never attached, `GameWindow` emits `restart-needed` and `main.ts` relaunches the app.

## Tests

- `npm test` runs `build/unzip.test.mjs` and `build/licenses.test.mjs` with `node --test`, then the vitest files `specs/**/*.test.ts`. `licenses.test.mjs` checks `renderer/dist/licenses.md` only when the renderer is built, and skips that part otherwise.
- The required `Tests` job runs `npm run test:coverage`: the same tests with v8 coverage and the thresholds in `vitest.config.mts`. After adding tests, `COVERAGE_RATCHET=1 npm run test:coverage` rewrites the thresholds to the measured value minus one; commit that. Renaming or moving `src/host-files/requestGuards.ts` means renaming its threshold key: a glob that matches no file passes silently.
- The `Main unit tests` job runs `npm test` on Windows, macOS and Linux. Build file paths with `path`, and set the platform in the test (a parameter, or `process.platform` as `host-clipboard.test.ts` does) instead of depending on the runner's OS. To check Windows path rules on every runner, mock `path` with `path.win32` as `request-guards-win32.test.ts` does.
- Tests run in plain Node, not Electron. Mock `electron`, `uiohook-napi` and other native or OS-facing packages with `vi.mock("<package>")`. Where the code takes a port or a constructor argument (`GameInputPort`, `GameWindowPort`, `ItemTextSource`, `ServerEvents`), pass a fake instead of mocking a module.
- Import the module under test by relative path (`../src/...`).
- Shared helpers have no `.test` suffix. `raw-http.ts` sends a request path as written (fetch normalizes `..`) and holds the session cookie header. `fake-server.ts` is a `ServerEvents` that records what a service sends and lets a test send client events.
- `npm run verify:ocr-models` loads every OCR language, each with English, in the built worker. CI runs it after the build.
- `OverlayVisibility.ts`, `WidgetAreaTracker.ts` and window behaviour on a real system have no automated test: check them in the running app. Of `OverlayWindow.ts` only one rule is tested, with Electron and the overlay library mocked (`specs/overlay-window-focus.test.ts`): the library shows the window on every focus of the game, so `OverlayWindow` looks at the visibility again after that event.
