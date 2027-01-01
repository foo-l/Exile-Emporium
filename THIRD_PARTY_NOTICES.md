# Third-party notices

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

This file lists what the packaged app, Exile Emporium, contains that is not this fork's own code, and the licence each part is under. It covers the Windows, macOS and Linux packages that `main/electron-builder.yml` describes. Licence names are SPDX identifiers taken from each package's own `package.json`, or from the file or page linked in the row.

How the list was made (2026-12-11, `master` at `cd5291c6`):

- `main/dist/main.js` and `main/dist/vision.js`: the packages in esbuild's metafile, built with the options of `main/build/script.mjs`.
- `renderer/dist`: the packages in the output of the renderer's Vite build, plus the two CSS packages that `renderer/src/web/App.vue` imports.
- `node_modules` in the package: the contents of `app.asar` in a macOS package built locally on 2026-12-10 (app version 0.16.3). Every package version in it matches `main/package-lock.json` at `cd5291c6`.
- The OCR folder `cv-ocr`: `main/build/script.mjs`, `main/ocr-languages.json` and the version strings in the downloaded files. The libraries inside the Tesseract files come from the build scripts and pinned submodules of tesseract.js-core 4.0.2, whose published files have the same SHA-256.

The Windows and Linux packages were not opened; their contents are assumed to match the macOS package, because the build configuration is the same.

## Licence texts in the package

Every package has a `licenses` folder next to `app.asar`: `Exile Emporium.app/Contents/Resources/licenses` on macOS, `resources/licenses` in the app folder on Windows and Linux. It holds:

- `LICENSE.txt`: this fork's [`LICENSE`](LICENSE).
- `THIRD_PARTY_NOTICES.md`: this file.
- `main-licenses.md`: the licence files of the packages bundled into `main.js` and `vision.js`, written by `main/build/script.mjs` from esbuild's metafile.
- `renderer-licenses.md`: the licence files of the packages bundled into `renderer/dist`, written by Vite's `build.license` option; the CSS packages are added by `renderer/src/assets/vite-plugin-css-licenses.ts`. Font Awesome's licence file in it carries the OFL-1.1 text for its fonts.
- `OFL-1.1-Exo-2.txt`: the OFL-1.1 text with the Exo 2 copyright notice.
- `CC-BY-4.0.txt`: the licence of the Font Awesome icons.
- `OCR-RUNTIME-NOTICES.txt`: the copyright notices and licence texts of the libraries inside the Tesseract and OpenCV files of `cv-ocr`, with the source of each text.

The Apache-2.0 text for Tesseract and OpenCV and Awakened PoE Trade's MIT text stay in `cv-ocr/licenses`.

## Needs a decision

1. **The bundled Fontin font** in `renderer/src/assets/font`, copied into every package. The four Fontin files (`Fontin-Bold-Hinted.ttf`, `Fontin-Italic-Hinted.ttf`, `Fontin-Regular-Hinted.ttf`, `Fontin-SmallCaps-Hinted.ttf`): their metadata says "Copyright (c) Jos Buivenga, 2004. All rights reserved." and names no licence, and the folder has no licence file. Whether the fork may redistribute them is not known. This is an owner decision (`maintainers/status.md`). Friz Quadrata (`FrizQuadrataITC-Hinted.ttf`) is no longer bundled: it was removed in 0.17.0-beta.1 because no licence allowed redistributing it (its metadata says "Copyright (c) 1990-2005 ParaType Inc. All Rights Reserved" and names the licence at `http://www.paratype.com/eula`, a commercial EULA).
2. **libuiohook, LGPL-3.0-or-later.** `uiohook-napi` is MIT, but its `binding.gyp` builds libuiohook as a static library into the prebuilt addon (`prebuilds/<platform>/node.napi.node`) that ships in the package. The libuiohook sources carry the LGPL-3.0-or-later header; they and the GPL-3.0 and LGPL-3.0 texts are in `app.asar` under `node_modules/uiohook-napi/libuiohook`. Whether that meets the LGPL-3.0 conditions for a statically linked library is not checked.
3. **Notices inside the OCR runtime.** `licenses/OCR-RUNTIME-NOTICES.txt` now ships the notices and licence texts of the libraries found inside the Tesseract and OpenCV files; "OCR runtime and models" names them and says how each was found. Not checked: the notices that single source files inside Tesseract, Leptonica and OpenCV carry, and code that leaves no text in the files.
4. **Game art.** The app icon and other images are game art (see "Game content" below). Grinding Gear Games' terms give no written licence for this use; other tools for the game do the same, and Grinding Gear Games is not known to have objected. On 2026-12-11 the owner decided to keep an in-game currency image as the app icon and not to have one drawn ([maintainers/name-proposal.md](./maintainers/name-proposal.md)). Open: whether to ask Grinding Gear Games for written approval.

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

Electron's own `LICENSE` and `LICENSES.chromium.html` come with the Electron binary. In the macOS package they are `Exile Emporium.app/Contents/Resources/LICENSE.electron.txt` and `LICENSES.chromium.html` (observed before the rename, when the app was `Exiled Exchange 2.app`); in the Windows and Linux packages they are expected in the install folder (not observed).

## Native modules and their dependencies (`node_modules` in the package)

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| electron-overlay-window | 5.0.1 | MIT | [npm](https://www.npmjs.com/package/electron-overlay-window) |
| uiohook-napi | 1.5.4 | MIT; contains libuiohook, LGPL-3.0-or-later (see "Needs a decision") | [npm](https://www.npmjs.com/package/uiohook-napi), [libuiohook](https://github.com/kwhat/libuiohook) |
| pngjs | 7.0.0 | MIT | [npm](https://www.npmjs.com/package/pngjs) |
| node-gyp-build | 4.8.4 | MIT | [npm](https://www.npmjs.com/package/node-gyp-build) |
| throttle-debounce | 5.0.2 | MIT | [npm](https://www.npmjs.com/package/throttle-debounce) |

## Bundled into `main.js` and `vision.js`

39 packages, among them `electron-updater` and `ws`.

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| comlink | 4.4.2 | Apache-2.0 | [npm](https://www.npmjs.com/package/comlink) |
| jsqr | 1.4.0 | Apache-2.0 | [npm](https://www.npmjs.com/package/jsqr) |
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

## Documentation site (not in the app)

The page `docs/tools/qr-bridge.md` ships this package to the browser.

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| qrcode-generator | 2.0.4 | MIT, "Copyright (c) 2009 Kazuhiko Arase" | [npm](https://www.npmjs.com/package/qrcode-generator) |

## OCR runtime and models (`cv-ocr`)

`main/build/script.mjs` downloads `cv-ocr.zip` from Awakened PoE Trade release v3.20.10007 (SHA-256 `56411068510acb1c666c7a6a74bfa6d1d27ebff2b4f305047c96ef9c1e7fc330`) and one model per app language from tessdata_fast, each checked against a pinned SHA-256. `electron-builder.yml` copies the folder as `cv-ocr` next to the app. The build also writes `cv-ocr/THIRD_PARTY_NOTICES.md` and `cv-ocr/licenses/`.

How the libraries inside the two runtimes were found:

- Tesseract. `tesseract-core-simd.js` and `.wasm` have the same SHA-256 as the files in the npm package `tesseract.js-core` 4.0.2. At tag `v4.0.2`, `build.sh` builds zlib, libtiff, OpenLibm, giflib, libpng, libjpeg, libwebp and Leptonica from pinned submodules, `build-with-docker.sh` names Emscripten 3.1.18, and the `CMakeLists.txt` of the Tesseract submodule links those libraries. The versions are those in the sources at the pinned commits. All but OpenLibm also left strings of their own in the file.
- OpenCV. `opencv_js.wasm` carries its build information, which names Emscripten as the compiler and zlib and libprotobuf as third-party dependencies. The file holds no zlib or protobuf messages, no zlib checksum table, and source paths of OpenCV's core, imgproc and video modules only, so the linker probably dropped both; their notices ship all the same. The build information also names JPEG 2000 (OpenJPEG 2.4.0). It is not among the third-party dependencies, no text of it is in the file, and it is left out.
- Both. Each `.wasm` file holds a `printf` string of musl and type names of libc++ and libc++abi.

| Name | Version | Licence | Link |
| --- | --- | --- | --- |
| Tesseract OCR, as `tesseract-core-simd.js` and `.wasm` (the same SHA-256 as the two files in the npm package `tesseract.js-core` 4.0.2) | 5.1.0-33-gbb1d (version string in the file) | Apache-2.0 | [tesseract](https://github.com/tesseract-ocr/tesseract/blob/main/LICENSE), [tesseract.js-core](https://github.com/naptha/tesseract.js-core/blob/master/LICENSE) |
| Leptonica, inside the Tesseract file | 1.83.0 | BSD-2-Clause-style Leptonica licence | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| giflib, inside the Tesseract file | 5.1.4 | MIT | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| libjpeg of the Independent JPEG Group, inside the Tesseract file | 9a | IJG licence | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| libpng, inside the Tesseract file | 1.6.38.git | PNG Reference Library License version 2 | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| libtiff, inside the Tesseract file | 4.3.0 | libtiff licence | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| libwebp, inside the Tesseract file | 1.2.2 | BSD-3-Clause | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| zlib, inside the Tesseract file | 1.2.12 | zlib licence | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| OpenLibm, on the link line of the Tesseract build; not confirmed in the file | 0.8.0 | several (MIT, ISC, BSD-2-Clause and the FDLIBM notice) | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| OpenCV, as `opencv.js` and `opencv_js.wasm` | 4.7.0 (build information in the file) | Apache-2.0 | [opencv](https://github.com/opencv/opencv/blob/4.x/LICENSE) |
| zlib and protobuf, named as dependencies in the OpenCV build information; no code of either was found in the file | 1.2.13 and 3.19.1 | zlib licence and BSD-3-Clause | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| Emscripten runtime code, musl libc, and LLVM libc++ and libc++abi, inside the Tesseract and the OpenCV files | Emscripten 3.1.18 with musl 1.2.2 for Tesseract (its build script); not known for OpenCV | MIT or NCSA; MIT; Apache-2.0 with LLVM exceptions | [`OCR-RUNTIME-NOTICES.txt`](main/third-party-licenses/OCR-RUNTIME-NOTICES.txt) |
| tessdata_fast models `eng`, `rus`, `chi_tra`, `kor`, `jpn`, `deu`, `spa`, `por`, `fra`, `tha` | commit `87416418657359cb625c412a48b6e1d6d41c29bd` | Apache-2.0 | [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast/blob/main/LICENSE) |
| `heist-lock.bmp`, the image the Heist gem finder looks for: a 15 by 15 pixel crop of the game's lock icon | from the same archive | game art, see "Game content" | |

## Fonts (`renderer/src/assets/font`)

| Name | Licence | Source |
| --- | --- | --- |
| Exo 2 (Medium, Regular, SemiBold) | OFL-1.1, "Copyright 2013 The Exo 2 Project Authors" | font metadata; [Exo-2.0](https://github.com/NDISCOVER/Exo-2.0/blob/master/OFL.txt) |
| Fontin (Bold, Italic, Regular, SmallCaps) | unknown, see "Needs a decision" | font metadata |

## Game content

`renderer/public/data/tiers.json` was derived from `mods.json` and `base_items.json` of the RePoE fork's Path of Exile 2 export, [repoe-fork/poe2](https://github.com/repoe-fork/poe2) at commit `a81cb43314612d1f577f0ad08f413cc8a6f92f64` (game version 1.0.1.2.2). That repository is under the MIT licence; its `LICENSE.txt` leaves the year and the copyright holder as placeholders. The RePoE project states that the contents of its data files belong to Grinding Gear Games, so the paragraph below applies to them too.

`renderer/public/data/timeless.json` and the calculation in `renderer/src/web/price-check/timeless-jewel` come from [FrZRyZe/poe2-timeless-jewels](https://github.com/FrZRyZe/poe2-timeless-jewels) at commit `1c0ef9d373`: Timeless Jewel calculations by FrZRyZe. The name of each socket, its nearest class and the keystones in its ring were worked out from the passive tree file of [Path of Building for Path of Exile 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (MIT) at commit `9d981c8b27`. The names and texts of the passives belong to Grinding Gear Games, so the last paragraph of this section applies to them. The licence of poe2-timeless-jewels:

```text
Timeless Jewel Attribution License

Copyright (c) 2026 FrZRyZe

This license covers the original code, documentation and data in this
repository to the extent FrZRyZe holds the rights to license them (the
"Work"). Third-party material, including game content owned by Grinding
Gear Games, remains subject to its owners' rights and applicable terms.

Permission is granted free of charge to anyone to use, copy, modify, merge,
publish, distribute, sublicense and sell copies of the Work, in whole or
in part, for any purpose, including commercial use, on these conditions:

1. Keep this copyright notice and the full license text in all copies
   or substantial portions of the Work.

2. If you share a product, service, publication or other project that
   incorporates the Work or a modified version of it, or make it available
   to others, visibly credit FrZRyZe and link to the original repository.
   This applies even when users access the project online without receiving
   a copy. Place the credit where users can readily find it, such as a
   Credits or About page, a README or user-facing documentation. A notice
   only in source code or a license file is insufficient. Use a clickable
   link where supported and otherwise display the full URL.

   Example credit
   Timeless Jewel calculations by FrZRyZe
   https://github.com/FrZRyZe/poe2-timeless-jewels

You do not need to publish your source code or modifications.

THE WORK IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
PURPOSE AND NONINFRINGEMENT. TO THE EXTENT PERMITTED BY LAW, THE AUTHORS
AND COPYRIGHT HOLDERS ARE NOT LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY ARISING FROM THE WORK OR ITS USE, WHETHER IN CONTRACT, TORT
OR OTHERWISE.
```

The other item and modifier data in `renderer/public/data` was generated from Path of Exile game files and the trade site by `dataParser`, or taken from upstream. The images in `renderer/public/images` are game art taken from upstream. The app icon is the game's Divine Orb image, 64 by 64 pixels, taken from Grinding Gear Games' image server (the address is in `renderer/public/data/en/items.ndjson`), with its drop shadow removed and resized to the sizes in `main/build/icons`. Path of Exile content, names and art belong to Grinding Gear Games and are not covered by this project's MIT licence. They are used under Grinding Gear Games' [Terms of Use and developer policy](https://www.pathofexile.com/developer/docs), which ask third-party tools not to look official.
