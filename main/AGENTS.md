# main/

The Electron main process package: hotkeys, clipboard, game window tracking, the overlay window, the local HTTP and WebSocket server, and OCR. The overlay interface is in `renderer/`; this package has its own `package.json` and `node_modules`.

## Key files

- `src/main.ts`: entry point; see [src/AGENTS.md](src/AGENTS.md).
- `build/script.mjs`: esbuild build and OCR asset download, run by `npm run dev` and `npm run build`.
- `electron-builder.yml`: packaging. Ships `dist/main.js`, `dist/vision.js`, `../renderer/dist`, and `build/cv-ocr` as the `cv-ocr` extra resource, and the licence files in `licenses`. `build/check-resources.mjs` fails the package when an extra resource is missing. macOS gets a universal dmg and zip, signed ad hoc; the zip and `latest-mac.yml` are what macOS updates install from, and `build/mac-requirement.mjs` sets the requirement they depend on.
- `specs/`: vitest unit tests of `src/`; see [specs/AGENTS.md](specs/AGENTS.md).
- `ocr-languages.json`: OCR language to Tesseract model map, the pinned `tessdata_fast` revision and a SHA-256 per model.
- `third-party-licenses/`: Apache-2.0 (Tesseract, OpenCV) and Awakened PoE Trade MIT texts, which `build/script.mjs` copies into `build/cv-ocr/licenses`; keep both. The OFL-1.1 text of Exo 2, the CC-BY-4.0 text of the Font Awesome icons and `OCR-RUNTIME-NOTICES.txt` (the notices of the libraries inside the Tesseract and OpenCV files of `cv-ocr`), which `electron-builder.yml` ships in `licenses`. When the pinned `cv-ocr.zip` changes, check `OCR-RUNTIME-NOTICES.txt` against the new files.

## Rules

- Run npm scripts here or with `--prefix main` from the root; the root `package.json` only chains main and renderer.
- `npm run dev` points the overlay at the renderer's Vite server on port 5173 (`npm run dev --prefix renderer`).
- The app's identity: `name` in `package.json` is `exile-emporium`, and Electron names the settings folder after it (`<appData>/exile-emporium`). Do not add `productName` there: the folder would become `<appData>/Exile Emporium`. The product name `Exile Emporium`, the app id `io.github.foo-l.exile-emporium` and the update feed (`foo-l/Exile-Emporium`) are in `electron-builder.yml`. `specs/app-identity.test.ts` checks all of this, because an upstream sync can bring upstream's name back.
- The app version is in `package.json` and `package-lock.json`; `scripts/check-versions.py` (pre-commit) requires it to match `README.md`, `.github/ISSUE_TEMPLATE/bug-report.yml` and `docs/.vitepress/config.js`.
- `uiohook-napi` and `electron-overlay-window` are `external` in `build/script.mjs`, load from `node_modules` at run time, and must stay in `dependencies`. esbuild bundles every other package except `electron`.
- electron-builder copies `dependencies` and `optionalDependencies`, with everything they depend on, into `app.asar`. Build, test and lint tools go in `devDependencies`.
- A new OCR language needs its model and SHA-256 in `ocr-languages.json`, the model file in `requiredAssets` in `src/vision/link-main.ts`, the language in `specs/ocr-language.test.ts`, the `screenOcrLanguage` type in `renderer/src/web/Config.ts`, and an option in `renderer/src/web/settings/general.vue`.

## Tests

- `npm test` runs `build/unzip.test.mjs` and `build/licenses.test.mjs` with `node --test`, then the vitest unit tests in `specs/`.
- `npm run test:coverage` is what the required `Tests` job runs: the same tests with v8 coverage and the thresholds in `vitest.config.mts`, which fail the run when coverage drops. After adding tests, `COVERAGE_RATCHET=1 npm run test:coverage` rewrites the thresholds to the measured value minus one; commit that. Renaming or moving `src/host-files/requestGuards.ts` means renaming its threshold key: a glob that matches no file passes silently.
- One file: `npx vitest run specs/<name>.test.ts` here.
- The `Main unit tests` CI job runs `npm test` here on Windows, macOS and Linux.
- `npm run verify:ocr-models` loads every OCR language in the built worker; run `npm run build` first. CI runs both.
