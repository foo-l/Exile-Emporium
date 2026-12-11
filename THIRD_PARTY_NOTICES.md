# Third-party notices

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

This file lists what the packaged app contains that is not this fork's own code, and the licence each part is under. It covers the Windows, macOS and Linux packages that `main/electron-builder.yml` describes. Licence names are SPDX identifiers taken from each package's own `package.json`, or from the file or page linked in the row.

How the list was made (2026-12-11, `master` at `cd5291c6`):

- `main/dist/main.js` and `main/dist/vision.js`: the packages in esbuild's metafile, built with the options of `main/build/script.mjs`.
- `renderer/dist`: the packages in the output of the renderer's Vite build, plus the two CSS packages that `renderer/src/web/App.vue` imports.
- `node_modules` in the package: the contents of `app.asar` in a macOS package built locally on 2026-12-10 (app version 0.16.3). Every package version in it matches `main/package-lock.json` at `cd5291c6`.
- The OCR folder `cv-ocr`: `main/build/script.mjs`, `main/ocr-languages.json` and the version strings in the downloaded files.

The Windows and Linux packages were not opened; their contents are assumed to match the macOS package, because the build configuration is the same.

## Needs a decision

1. **Two bundled fonts** in `renderer/src/assets/font`, copied into every package. `FrizQuadrataITC-Hinted.ttf`: its metadata says "Copyright (c) 1990-2005 ParaType Inc. All Rights Reserved" and names the licence at `http://www.paratype.com/eula`, a commercial EULA. The four Fontin files (`Fontin-Bold-Hinted.ttf`, `Fontin-Italic-Hinted.ttf`, `Fontin-Regular-Hinted.ttf`, `Fontin-SmallCaps-Hinted.ttf`): their metadata says "Copyright (c) Jos Buivenga, 2004. All rights reserved." and names no licence, and the folder has no licence file. Whether the fork may redistribute them is not known. This is an owner decision (`maintainers/status.md`).
2. **libuiohook, LGPL-3.0-or-later.** `uiohook-napi` is MIT, but its `binding.gyp` builds libuiohook as a static library into the prebuilt addon (`prebuilds/<platform>/node.napi.node`) that ships in the package. The libuiohook sources carry the LGPL-3.0-or-later header; they and the GPL-3.0 and LGPL-3.0 texts are in `app.asar` under `node_modules/uiohook-napi/libuiohook`. Whether that meets the LGPL-3.0 conditions for a statically linked library is not checked.
3. **Licence texts of bundled code are not shipped.** The packages in `app.asar/node_modules` keep their own files, in most cases with a licence file, but esbuild and Vite copy the code of the bundled packages into `main.js`, `vision.js` and `renderer/dist` without their licence texts: only comlink's `@license` comment survives in `main.js` and `vision.js`, and the renderer output has none. MIT, ISC, BSD and Apache-2.0 ask for the notice to go with every copy. This file is not in the package either, and the app's own [`LICENSE`](LICENSE) is in it only as `cv-ocr/licenses/LICENSE-Awakened-PoE-Trade-MIT.txt`.
4. **Fonts and icons under OFL-1.1 and CC-BY-4.0.** Exo 2 and the Font Awesome Free web fonts are OFL-1.1, which asks for the licence to go with the fonts; the Font Awesome icons are CC-BY-4.0, which asks for attribution. Neither text is in the package.
5. **Notices inside the OCR runtime.** The build copies only the Apache-2.0 text and Awakened PoE Trade's MIT text into `cv-ocr/licenses`. The Tesseract WebAssembly file also contains Leptonica (which Tesseract requires) and code of libjpeg, libpng, libtiff and libwebp (from their messages in the file); the OpenCV build reports zlib 1.2.13 and protobuf 3.19.1. Their notices are not shipped.
6. **Lint tools in the package.** electron-builder packs `main`'s `optionalDependencies` (ESLint 8 and its plugins): 250 of the 255 packages in `app.asar/node_modules` are lint tools the app never loads. All are under permissive licences; they are listed at the end. Moving them to `devDependencies` would remove them from the package and from this file.
7. **Game art.** The app icon and other images are game art (see "Game content" below); the README's name proposal plans an icon made for the fork.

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
| Friz Quadrata | ParaType EULA (commercial), see "Needs a decision" | font metadata |

## Game content

The item and modifier data in `renderer/public/data` was generated from Path of Exile game files and the trade site by `dataParser`, or taken from upstream. The images in `renderer/public/images` and the app icon are game art taken from upstream. Path of Exile content, names and art belong to Grinding Gear Games and are not covered by this project's MIT licence. They are used under Grinding Gear Games' [Terms of Use and developer policy](https://www.pathofexile.com/developer/docs), which ask third-party tools not to look official.

## Lint tools packed by mistake

<details>
<summary>250 packages from <code>main</code>'s <code>optionalDependencies</code>, in <code>app.asar/node_modules</code> (see "Needs a decision", item 6)</summary>

| Licence | Packages |
| --- | --- |
| Apache-2.0 (7) | @humanwhocodes/config-array 0.13.0, @humanwhocodes/module-importer 1.0.1, doctrine 2.1.0, doctrine 3.0.0, eslint-visitor-keys 1.3.0, eslint-visitor-keys 2.1.0, eslint-visitor-keys 3.4.3 |
| BSD-2-Clause (10) | @typescript-eslint/parser 5.62.0, @typescript-eslint/typescript-estree 5.62.0, eslint-scope 5.1.1, eslint-scope 7.2.2, espree 9.6.1, esrecurse 4.3.0, estraverse 4.3.0, estraverse 5.3.0, esutils 2.0.3, uri-js 4.4.1 |
| BSD-3-Clause (2) | @humanwhocodes/object-schema 2.0.3, esquery 1.6.0 |
| ISC (18) | @ungap/structured-clone 1.3.0, eslint-plugin-promise 6.6.0, fastq 1.19.1, flatted 3.6.1, fs.realpath 1.0.0, glob 7.2.3, glob-parent 5.1.2, glob-parent 6.0.2, inflight 1.0.6, inherits 2.0.4, isexe 2.0.0, minimatch 3.1.5, once 1.4.0, rimraf 3.0.2, semver 6.3.1, semver 7.7.1, which 2.0.2, wrappy 1.0.2 |
| MIT OR CC0-1.0 (1) | type-fest 0.20.2 |
| Python-2.0 (1) | argparse 2.0.1 |
| 0BSD (1) | tslib 1.14.1 |
| MIT (210) | @eslint-community/eslint-utils 4.4.1, @eslint-community/regexpp 4.12.1, @eslint/eslintrc 2.1.4, @eslint/js 8.57.1, @nodelib/fs.scandir 2.1.5, @nodelib/fs.stat 2.0.5, @nodelib/fs.walk 1.2.8, @rtsao/scc 1.1.0, @types/json-schema 7.0.15, @types/json5 0.0.29, @types/semver 7.5.8, @typescript-eslint/eslint-plugin 5.62.0, @typescript-eslint/scope-manager 5.62.0, @typescript-eslint/type-utils 5.62.0, @typescript-eslint/types 5.62.0, @typescript-eslint/utils 5.62.0, @typescript-eslint/visitor-keys 5.62.0, acorn 8.14.0, acorn-jsx 5.3.2, ajv 6.15.0, ansi-regex 5.0.1, ansi-styles 4.3.0, array-buffer-byte-length 1.0.2, array-includes 3.1.8, array-union 2.1.0, array.prototype.findlastindex 1.2.5, array.prototype.flat 1.3.3, array.prototype.flatmap 1.3.3, arraybuffer.prototype.slice 1.0.4, async-function 1.0.0, available-typed-arrays 1.0.7, balanced-match 1.0.2, brace-expansion 1.1.22, braces 3.0.3, builtins 5.1.0, call-bind 1.0.8, call-bind-apply-helpers 1.0.2, call-bound 1.0.4, callsites 3.1.0, chalk 4.1.2, color-convert 2.0.1, color-name 1.1.4, concat-map 0.0.1, cross-spawn 7.1.2, data-view-buffer 1.0.2, data-view-byte-length 1.0.2, data-view-byte-offset 1.0.1, debug 3.2.7, debug 4.3.7, deep-is 0.1.4, define-data-property 1.1.4, define-properties 1.2.1, dir-glob 3.0.1, dunder-proto 1.0.1, es-abstract 1.23.9, es-define-property 1.0.1, es-errors 1.3.0, es-object-atoms 1.1.1, es-set-tostringtag 2.1.0, es-shim-unscopables 1.1.0, es-to-primitive 1.3.0, escape-string-regexp 4.0.0, eslint 8.57.1, eslint-config-standard 17.0.0, eslint-config-standard-with-typescript 31.0.0, eslint-import-resolver-node 0.3.9, eslint-module-utils 2.12.0, eslint-plugin-es 4.1.0, eslint-plugin-import 2.31.0, eslint-plugin-n 15.7.0, eslint-utils 2.1.0, eslint-utils 3.0.0, fast-deep-equal 3.1.3, fast-glob 3.3.3, fast-json-stable-stringify 2.1.0, fast-levenshtein 2.0.6, file-entry-cache 6.0.1, fill-range 7.1.1, find-up 5.0.0, flat-cache 3.2.0, for-each 0.3.5, function-bind 1.1.2, function.prototype.name 1.1.8, functions-have-names 1.2.3, get-intrinsic 1.3.0, get-proto 1.0.1, get-symbol-description 1.1.0, globals 13.24.0, globalthis 1.0.4, globby 11.1.0, gopd 1.2.0, graphemer 1.4.0, has-bigints 1.1.0, has-flag 4.0.0, has-property-descriptors 1.0.2, has-proto 1.2.0, has-symbols 1.1.0, has-tostringtag 1.0.2, hasown 2.0.4, ignore 5.3.2, import-fresh 3.3.1, imurmurhash 0.1.4, internal-slot 1.1.0, is-array-buffer 3.0.5, is-async-function 2.1.1, is-bigint 1.1.0, is-boolean-object 1.2.2, is-callable 1.2.7, is-core-module 2.16.1, is-data-view 1.0.2, is-date-object 1.1.0, is-extglob 2.1.1, is-finalizationregistry 1.1.1, is-generator-function 1.1.0, is-glob 4.0.3, is-map 2.0.3, is-number 7.0.0, is-number-object 1.1.1, is-path-inside 3.0.3, is-regex 1.2.1, is-set 2.0.3, is-shared-array-buffer 1.0.4, is-string 1.1.1, is-symbol 1.1.1, is-typed-array 1.1.15, is-weakmap 2.0.2, is-weakref 1.1.1, is-weakset 2.0.4, isarray 2.0.5, js-yaml 4.3.3, json-buffer 3.0.1, json-schema-traverse 0.4.1, json-stable-stringify-without-jsonify 1.0.1, json5 1.0.2, keyv 4.5.4, levn 0.4.1, locate-path 6.0.0, lodash.merge 4.6.2, math-intrinsics 1.1.0, merge2 1.4.1, micromatch 4.0.8, minimist 1.2.8, ms 2.1.3, natural-compare 1.4.0, natural-compare-lite 1.4.0, object-inspect 1.13.4, object-keys 1.1.1, object.assign 4.1.7, object.fromentries 2.0.8, object.groupby 1.0.3, object.values 1.2.1, optionator 0.9.4, own-keys 1.0.1, p-limit 3.1.0, p-locate 5.0.0, parent-module 1.0.1, path-exists 4.0.0, path-is-absolute 1.0.1, path-key 3.1.1, path-parse 1.0.7, path-type 4.0.0, picomatch 2.3.2, possible-typed-array-names 1.1.0, prelude-ls 1.2.1, punycode 2.3.1, queue-microtask 1.2.3, reflect.getprototypeof 1.0.10, regexp.prototype.flags 1.5.4, regexpp 3.2.0, resolve 1.22.10, resolve-from 4.0.0, reusify 1.1.0, run-parallel 1.2.0, safe-array-concat 1.1.3, safe-push-apply 1.0.0, safe-regex-test 1.1.0, set-function-length 1.2.2, set-function-name 2.0.2, set-proto 1.0.0, shebang-command 2.0.0, shebang-regex 3.0.0, side-channel 1.1.0, side-channel-list 1.0.0, side-channel-map 1.0.1, side-channel-weakmap 1.0.2, slash 3.0.0, string.prototype.trim 1.2.10, string.prototype.trimend 1.0.9, string.prototype.trimstart 1.0.8, strip-ansi 6.0.1, strip-bom 3.0.0, strip-json-comments 3.1.1, supports-color 7.2.0, supports-preserve-symlinks-flag 1.0.0, text-table 0.2.0, to-regex-range 5.0.1, tsconfig-paths 3.15.0, tsutils 3.21.0, type-check 0.4.0, typed-array-buffer 1.0.3, typed-array-byte-length 1.0.3, typed-array-byte-offset 1.0.4, typed-array-length 1.0.7, unbox-primitive 1.1.0, which-boxed-primitive 1.1.1, which-builtin-type 1.2.1, which-collection 1.0.2, which-typed-array 1.1.18, word-wrap 1.2.5, yocto-queue 0.1.0 |

</details>
