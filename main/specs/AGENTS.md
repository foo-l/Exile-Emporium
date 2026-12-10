# main/specs/

Vitest unit tests of the main process (`../src`), run by `npm test` in `main` after the `node --test` build tests. The config is `../vitest.config.mts`, which includes only `specs/**/*.test.ts`.

## Rules

- Import the module under test by relative path (`../src/...`), ipc code by `../../ipc/...`, and packages by name.
- Mock Electron, `uiohook-napi` and other native or OS-facing packages with `vi.mock("<package>")`, as `ocr-worker.test.ts` does for `electron`; tests run in plain Node, not Electron.
- Pass fakes through the ports in `../src/platform` (`GameInputPort`, `GameWindowPort`, `ItemTextSource`) instead of mocking modules when the code accepts them.
- `npm run build` and `npm run check-types` type-check these files with `../tsconfig.json` (`strict`), so test code must type-check too.
- Name files `*.test.ts`.

## Tests

- All: `npm test` in `main`, or `npm test --prefix main` from the root. One file: `npx vitest run specs/host-clipboard.test.ts` in `main`.
