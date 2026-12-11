# main/build/

Build and packaging tooling for the Electron package, the app icons, and the downloaded OCR assets. App code is in `../src`.

## Key files

- `script.mjs`: prepares `cv-ocr/`, bundles `src/vision/link-worker.ts` to `dist/vision.js` and `src/main.ts` to `dist/main.js`. Without `--prod` it rebuilds `main.js` on change and restarts Electron; `vision.js` is built once per run. With `--prod` it also writes `dist/licenses.md`, the licence texts of the packages in both bundles.
- `licenses.mjs`: writes that licence file from esbuild's metafiles; fails when a bundled package has neither a licence file nor a licence in its `package.json`.
- `check-resources.mjs`: electron-builder `afterPack` hook that fails the package when an `extraResources` entry is missing from it (electron-builder only warns).
- `unzip.mjs`: zip extraction that refuses symlinks and entries outside the target folder.
- `app-builder-lib+26.18.0.patch`: patch-package patch, applied by `postinstall`, that adds `--ozone-platform=x11` to the AppImage `AppRun`.
- `apprun-patch.test.mjs`: electron-builder `artifactBuildCompleted` hook that fails an AppImage build without that patch.
- `mac-requirement.mjs`: electron-builder `afterSign` hook. It re-signs the macOS app bundle ad hoc with the designated requirement `identifier "<appId>"`, so Squirrel.Mac accepts the next version's ad-hoc build as an update. Nested code keeps its default requirement.
- `icons/`: app icons. Dev builds load the tray and window icons from here through `process.env.STATIC`.

## Rules

- `cv-ocr/` is generated and gitignored; do not edit it. `script.mjs` fills it from the pinned Awakened PoE Trade `cv-ocr.zip` and the `tessdata_fast` models in `../ocr-languages.json`, and checks the SHA-256 of every download. To change its contents, change the pinned URL and hash or `ocr-languages.json`.
- `script.mjs` rebuilds `cv-ocr/` when its `.ee2-source-sha256` marker no longer matches the archive hash and `ocr-languages.json`. The first build needs network access; a failed download or checksum stops the build.
- electron-builder copies `cv-ocr/` into the app as the `cv-ocr` extra resource (`../electron-builder.yml`); `src/vision/link-main.ts` reads it from there.
- Do not set `mac.requirements` in `../electron-builder.yml`: electron-builder applies it to every nested binary, which then fails its own requirement and `codesign --verify` stops the build.
- For a local macOS package, set `CSC_KEYCHAIN` to an empty or missing keychain path. With `identity: "-"`, electron-builder first looks in the keychain for a signing identity whose name contains `-` and, if it finds one, signs nested code with it; `mac-requirement.mjs` then re-signs only the app bundle, leaving mixed signatures. CI runners have no identities.
- A new esbuild output must also be added to the `files` filter in `../electron-builder.yml`, which ships only `main.js` and `vision.js` from `dist`, and its metafile to the `bundledLicences` call in `script.mjs`.
- `process.env.STATIC` and `process.env.VITE_DEV_SERVER_URL` are compile-time defines set in `script.mjs`.

## Tests

- `npm test --prefix main` runs `unzip.test.mjs` and `licenses.test.mjs`. The latter checks `licenses.mjs` against an esbuild build of `../src`, and, once the renderer is built, `../../renderer/dist/licenses.md` against the CSS imports in `renderer/src`; it skips that part otherwise. `apprun-patch.test.mjs` runs only inside `npm run package` for AppImage targets.
