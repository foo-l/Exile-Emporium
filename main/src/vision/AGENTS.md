# main/src/vision/

OCR in a Node worker thread: Tesseract and OpenCV (WebAssembly from `cv-ocr`) for the experimental item text fallback and heist gem recognition.

## Key files

- `link-main.ts`: `OcrWorker`, the main-process side. Starts the worker on first use and picks the asset folder.
- `link-worker.ts`: worker entry, bundled separately to `dist/vision.js`; runs language changes and recognitions one at a time.
- `wasm-bindings.ts`: loads the WASM modules and switches Tesseract languages using `OCR_LANGUAGES.json` from the asset folder.
- `HeistGemFinder.ts`, `image.ts`, `utils.ts`: heist gem detection, PNG decoding, OpenCV helpers.

## Rules

- Code reachable from `link-worker.ts` runs in the worker without Electron; import `electron` only in `link-main.ts`. `link-main.ts` imports `link-worker.ts` with `import type` only, so the worker code stays out of `dist/main.js`.
- Keep the worker lazy: `OcrWorker` starts it on the first call that needs it, so Tesseract is not loaded while OCR is unused.
- Assets come from `<userData>/apt-data/cv-ocr` when it holds every file in `requiredAssets`, otherwise from the bundled `cv-ocr` (`process.resourcesPath` when packaged, `build/cv-ocr` in dev). A new model file must be added to `requiredAssets`.
- Map languages to models only through `resolveOcrModelSet` in `ipc/OcrLanguage.ts`; each language loads its model plus English.

## Tests

- `renderer/specs`: `ocr-worker` (`OcrWorker` with mocks), `ocr-image`, `ocr-language`. Run with `npm test --prefix renderer -- run specs/ocr-worker.test.ts specs/ocr-image.test.ts specs/ocr-language.test.ts`.
- `npm run verify:ocr-models --prefix main`, after `npm run build --prefix main`, loads every language in the real worker.
