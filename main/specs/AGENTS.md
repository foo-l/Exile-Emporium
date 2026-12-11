# main/specs/

Vitest unit tests of the main process (`../src`), run by `npm test` in `main` after the `node --test` build tests. The config is `../vitest.config.mts`, which includes only `specs/**/*.test.ts`.

## Rules

- Import the module under test by relative path (`../src/...`), ipc code by `../../ipc/...`, and packages by name.
- Mock Electron, `uiohook-napi` and other native or OS-facing packages with `vi.mock("<package>")`, as `ocr-worker.test.ts` does for `electron`; tests run in plain Node, not Electron.
- Pass fakes through the ports in `../src/platform` (`GameInputPort`, `GameWindowPort`, `ItemTextSource`) instead of mocking modules when the code accepts them.
- `npm run build` and `npm run check-types` type-check these files with `../tsconfig.json` (`strict`), so test code must type-check too.
- CI runs these tests on Windows, macOS and Linux: build file paths with `path`, and set the platform in the test (a parameter, or `process.platform` as `host-clipboard.test.ts` does) instead of depending on the runner's OS. To check Windows path rules on every runner, mock `path` with `path.win32` as `request-guards-win32.test.ts` does.
- Name test files `*.test.ts`. Shared helpers have no `.test` suffix: `raw-http.ts` sends a request path as written (fetch normalizes `..`) and holds the session cookie header for tests of the local server; `fake-server.ts` is a `ServerEvents` that records what a service sends, lets a test send client events, and comes with a real `Logger`.

## Tests

- All: `npm test` in `main`, or `npm test --prefix main` from the root. One file: `npx vitest run specs/host-clipboard.test.ts` in `main`.
- Coverage: `npm run test:coverage` in `main` fails below the thresholds in `vitest.config.mts`; `COVERAGE_RATCHET=1` raises them. Keep the key `src/host-files/requestGuards.ts` in step with the file path.
