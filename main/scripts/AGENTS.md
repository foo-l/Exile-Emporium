# main/scripts/

Developer and CI scripts for the Electron package that are not part of the build.

## Key files

- `verify-ocr-models.mjs`: starts the built OCR worker (`dist/vision.js`) on `build/cv-ocr` and checks that each language in `ocr-languages.json` initializes its model plus English. Run it with `npm run verify:ocr-models --prefix main`.

## Rules

- Run `npm run build --prefix main` first; it creates `dist/vision.js` and downloads `build/cv-ocr`.
- Paths resolve from `main/`, not from the current folder.

## Tests

- None. CI runs the script after the build (`.github/workflows/test.yml`).
