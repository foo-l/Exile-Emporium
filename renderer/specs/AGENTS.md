# renderer/specs/

Vitest unit tests. `Parser/` tests `src/parser` and `web/` tests `src/web`; top-level files test `main/src`, `ipc/` and some renderer code.

## Key files

- `vitest.setup.ts`: loaded before every test file. Mocks `@/web/Config` and `Host` from `@/web/background/IPC`; exports `setupTests(configOverrides)`, which sets the mocked config and serves `public/` through a fake `fetch` and client string loader.
- `helper.ts`: builders for test items, stats, modifiers and filter contexts.
- `data/`: the trade site stat and item lists returned by the mocked `Host.proxy`, and the data loader test.

## Rules

- Tests that parse items or read game data call `setupTests()` from `@specs/vitest.setup`, then `await init("en")` from `@/assets/data`. They run against the real files in `public/data`.
- The `@/web/Config` mock exports only `AppConfig` and `TipsFrequency`.
- Import renderer code through `@/`, ipc code through `@ipc/`, and main code by relative path (`../../main/src/...`).
- Main code resolves its packages from `main/node_modules`; mock them by that path, as `ocr-worker.test.ts` does for `electron`.
- Name files `*.test.ts`. Put tests of `src/web` code under `web/` at the path of the code they test.

## Tests

- All: `npm test --prefix renderer -- run`. One file: `npm test --prefix renderer -- run specs/host-clipboard.test.ts`; a folder path runs every file under it.
