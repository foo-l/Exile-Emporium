# Third-party notices

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

This file lists what the packaged app contains that is not this fork's own code, and the licence each part is under. It covers the Windows, macOS and Linux packages that `main/electron-builder.yml` describes. Licence names are SPDX identifiers taken from each package's own `package.json`, or from the file or page linked in the row.

How the list was made (2026-12-11, `master` at `cd5291c6`):

- `main/dist/main.js` and `main/dist/vision.js`: the packages in esbuild's metafile, built with the options of `main/build/script.mjs`.
- `renderer/dist`: the packages in the output of the renderer's Vite build, plus the two CSS packages that `renderer/src/web/App.vue` imports.
- `node_modules` in the package: the contents of `app.asar` in a macOS package built locally on 2026-12-10 (app version 0.16.3). Every package version in it matches `main/package-lock.json` at `cd5291c6`.
- The OCR folder `cv-ocr`: `main/build/script.mjs`, `main/ocr-languages.json` and the version strings in the downloaded files.

The Windows and Linux packages were not opened; their contents are assumed to match the macOS package, because the build configuration is the same.

## Licence texts in the package

Every package has a `licenses` folder next to `app.asar`: `Exiled Exchange 2.app/Contents/Resources/licenses` on macOS, `resources/licenses` in the app folder on Windows and Linux. It holds:

- `LICENSE.txt`: this fork's [`LICENSE`](LICENSE).
- `THIRD_PARTY_NOTICES.md`: this file.
- `main-licenses.md`: the licence files of the packages bundled into `main.js` and `vision.js`, written by `main/build/script.mjs` from esbuild's metafile.
- `renderer-licenses.md`: the licence files of the packages bundled into `renderer/dist`, written by Vite's `build.license` option; the CSS packages are added by `renderer/src/assets/vite-plugin-css-licenses.ts`. Font Awesome's licence file in it carries the OFL-1.1 text for its fonts.
- `OFL-1.1-Exo-2.txt`: the OFL-1.1 text with the Exo 2 copyright notice.
- `CC-BY-4.0.txt`: the licence of the Font Awesome icons.

The OCR licences stay in `cv-ocr/licenses`.

## Needs a decision

1. **The bundled Fontin font** in `renderer/src/assets/font`, copied into every package. The four Fontin files (`Fontin-Bold-Hinted.ttf`, `Fontin-Italic-Hinted.ttf`, `Fontin-Regular-Hinted.ttf`, `Fontin-SmallCaps-Hinted.ttf`): their metadata says "Copyright (c) Jos Buivenga, 2004. All rights reserved." and names no licence, and the folder has no licence file. Whether the fork may redistribute them is not known. This is an owner decision (`maintainers/status.md`). Friz Quadrata (`FrizQuadrataITC-Hinted.ttf`) is no longer bundled: it was removed in 0.17.0-beta.1 because no licence allowed redistributing it (its metadata says "Copyright (c) 1990-2005 ParaType Inc. All Rights Reserved" and names the licence at `http://www.paratype.com/eula`, a commercial EULA).
2. **libuiohook, LGPL-3.0-or-later.** `uiohook-napi` is MIT, but its `binding.gyp` builds libuiohook as a static library into the prebuilt addon (`prebuilds/<platform>/node.napi.node`) that ships in the package. The libuiohook sources carry the LGPL-3.0-or-later header; they and the GPL-3.0 and LGPL-3.0 texts are in `app.asar` under `node_modules/uiohook-napi/libuiohook`. Whether that meets the LGPL-3.0 conditions for a statically linked library is not checked.
3. **Notices inside the OCR runtime.** The build copies only the Apache-2.0 text and Awakened PoE Trade's MIT text into `cv-ocr/licenses`. The Tesseract WebAssembly file also contains Leptonica (which Tesseract requires) and code of libjpeg, libpng, libtiff and libwebp (from their messages in the file); the OpenCV build reports zlib 1.2.13 and protobuf 3.19.1. Their notices are not shipped.
4. **Game art.** The app icon and other images are game art (see "Game content" below); the rename plans an icon made for the fork ([maintainers/name-proposal.md](./maintainers/name-proposal.md)).

## This app and its upstreams

| Name | Licence | Link |
| --- | --- | --- |
| Exiled Exchange 2 (Kvan7), which this fork is derived from | MIT | [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2/blob/master/LICENSE) |
| Awakened PoE Trade (SnosMe), which Exiled Exchange 2 is derived from | MIT, "Copyright (c) 2020 Alexander Drozdov" | [SnosMe/awakened-poe-trade](https://github.com/SnosMe/awakened-poe-trade/blob/master/LICENSE) |

The fork's [`LICENSE`](LICENSE) is that MIT licence with Alexander Drozdov's copyright notice. The fork's changes are under the same licence.

## Electron and Chromium

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| Electron | 45.6.1 | MIT | [electron/electron](https://github.com/electron/electron/blob/main/LICENSE) |
| Chromium and its components (498 entries, among them FFmpeg and parts under LGPL) | as built into Electron 45.6.1 | several | `LICENSES.chromium.html` in the package |

Electron's own `LICENSE` and `LICENSES.chromium.html` come with the Electron binary. In the macOS package they are `Exiled Exchange 2.app/Contents/Resources/LICENSE.electron.txt` and `LICENSES.chromium.html` (observed); in the Windows and Linux packages they are expected in the install folder (not observed).

## Native modules and their dependencies (`node_modules` in the package)

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| electron-overlay-window | 5.0.1 | MIT | [npm](https://www.npmjs.com/package/electron-overlay-window) |
| uiohook-napi | 1.5.4 | MIT; contains libuiohook, LGPL-3.0-or-later (see "Needs a decision") | [npm](https://www.npmjs.com/package/uiohook-napi), [libuiohook](https://github.com/kwhat/libuiohook) |
| pngjs | 7.0.0 | MIT | [npm](https://www.npmjs.com/package/pngjs) |
| node-gyp-build | 4.8.4 | MIT | [npm](https://www.npmjs.com/package/node-gyp-build) |
| throttle-debounce | 5.0.2 | MIT | [npm](https://www.npmjs.com/package/throttle-debounce) |

## Bundled into `main.js` and `vision.js`

38 packages, among them `electron-updater` and `ws`.

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| comlink | 4.4.2 | Apache-2.0 | [npm](https://www.npmjs.com/package/comlink) |
| sax | 1.6.0 | BlueOak-1.0.0 | [npm](https://www.npmjs.com/package/sax) |
| jszip | 3.10.1 | MIT OR GPL-3.0-or-later; used under MIT | [npm](https://www.npmjs.com/package/jszip) |
| pako | 1.0.11 | MIT AND Zlib | [npm](https://www.npmjs.com/package/pako) |

| Licence | Packages |
| --- | --- |
| ISC (4) | graceful-fs 4.2.11, inherits 2.0.4, ini 6.0.0, semver 7.7.4 |
| MIT (30) | @wokwi/bmp-ts 3.0.0, builder-util-runtime 9.7.0, core-util-is 1.0.2, debug 4.3.7, electron-devtools-installer 4.0.0, electron-updater 6.8.11, fs-extra 10.1.0, has-flag 4.0.0, immediate 3.0.6, isarray 1.0.0, js-yaml 4.3.3, jsonfile 6.2.1, lazy-val 1.0.5, lie 3.3.0, lodash.escaperegexp 4.1.2, lodash.isequal 4.5.0, mkdirp 0.5.6, ms 2.1.3, pngjs 7.0.0, process-nextick-args 2.0.1, readable-stream 2.3.8, safe-buffer 5.1.2, setimmediate 1.0.5, string_decoder 1.1.1, supports-color 7.2.0, universalify 2.0.1, unzip-crx-3 0.2.0, util-deprecate 1.0.2, ws 8.23.0, yaku 0.16.7 |

## Bundled into `renderer/dist`

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| Font Awesome Free (CSS and web fonts) | 6.7.2 | CC-BY-4.0 (icons) AND OFL-1.1 (fonts) AND MIT (code) | [npm](https://www.npmjs.com/package/@fortawesome/fontawesome-free) |
| Vue | 3.5.47 | MIT | [npm](https://www.npmjs.com/package/vue) |

| Licence | Packages |
| --- | --- |
| MIT (29) | @intlify/core-base 11.4.26, @intlify/message-compiler 11.4.26, @intlify/shared 11.4.26, @popperjs/core 2.11.8, @sindresorhus/fnv1a 3.1.0, @vue/compiler-core 3.5.47, @vue/compiler-dom 3.5.47, @vue/reactivity 3.5.47, @vue/runtime-core 3.5.47, @vue/runtime-dom 3.5.47, @vue/shared 3.5.47, @vueuse/core 11.3.0, @vueuse/shared 11.3.0, animate.css 4.1.1, apexcharts 4.7.0, dot-prop 9.0.0, fast-deep-equal 3.1.3, fastest-levenshtein 1.0.16, luxon 3.7.2, neverthrow 8.2.0, object-hash 3.0.0, sockette 2.0.6, sortablejs 1.14.0, tailwindcss 3.4.19 (generated CSS), tippy.js 6.3.7, vue-demi 0.14.10, vue-i18n 11.4.26, vue3-apexcharts 1.1.1, vuedraggable 4.1.0 |

## OCR runtime and models (`cv-ocr`)

`main/build/script.mjs` downloads `cv-ocr.zip` from Awakened PoE Trade release v3.20.10007 (SHA-256 `56411068510acb1c666c7a6a74bfa6d1d27ebff2b4f305047c96ef9c1e7fc330`) and one model per app language from tessdata_fast, each checked against a pinned SHA-256. `electron-builder.yml` copies the folder as `cv-ocr` next to the app. The build also writes `cv-ocr/THIRD_PARTY_NOTICES.md` and `cv-ocr/licenses/`.

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| Tesseract OCR, as `tesseract-core-simd.js` and `.wasm` (file names and the `TesseractCore` export match tesseract.js-core) | 5.1.0-33-gbb1d (version string in the file) | Apache-2.0 | [tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE), [tesseract.js-core](https://github.com/naptha/tesseract.js-core/blob/master/LICENSE) |
| Leptonica, inside the Tesseract file | not recorded | BSD-2-Clause-style Leptonica licence | [leptonica-license.txt](https://github.com/DanBloomberg/leptonica/blob/master/leptonica-license.txt) |
| libjpeg, libpng, libtiff, libwebp, inside the Tesseract file | not recorded | their own licences (libwebp: BSD-3-Clause) | [libpng](https://github.com/pnggroup/libpng/blob/libpng18/LICENSE.md), [libwebp](https://github.com/webmproject/libwebp/blob/main/COPYING) |
| OpenCV, as `opencv.js` and `opencv_js.wasm` | 4.7.0 (build information in the file) | Apache-2.0 | [opencv](https://github.com/opencv/opencv/blob/4.x/LICENSE) |
| zlib and protobuf, inside the OpenCV file | 1.2.13 and 3.19.1 | zlib licence and BSD-3-Clause | [zlib](https://github.com/madler/zlib/blob/develop/LICENSE), [protobuf](https://github.com/protocolbuffers/protobuf/blob/main/LICENSE) |
| tessdata_fast models `eng`, `rus`, `chi_tra`, `kor`, `jpn`, `deu`, `spa`, `por`, `fra`, `tha` | commit `87416418657359cb625c412a48b6e1d6d41c29bd` | Apache-2.0 | [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast/blob/main/LICENSE) |
| `heist-lock.bmp`, the image the Heist gem finder looks for: a 15 by 15 pixel crop of the game's lock icon | from the same archive | game art, see "Game content" | |

## Fonts (`renderer/src/assets/font`)

| Name | Licence | Source |
| --- | --- | --- |
| Exo 2 (Medium, Regular, SemiBold) | OFL-1.1, "Copyright 2013 The Exo 2 Project Authors" | font metadata; [Exo-2.0](https://github.com/NDISCOVER/Exo-2.0/blob/master/OFL.txt) |
| Fontin (Bold, Italic, Regular, SmallCaps) | unknown, see "Needs a decision" | font metadata |

## Game content

The item and modifier data in `renderer/public/data` was generated from Path of Exile game files and the trade site by `dataParser`, or taken from upstream. The images in `renderer/public/images` and the app icon are game art taken from upstream. Path of Exile content, names and art belong to Grinding Gear Games and are not covered by this project's MIT licence. They are used under Grinding Gear Games' [Terms of Use and developer policy](https://www.pathofexile.com/developer/docs), which ask third-party tools not to look official.
