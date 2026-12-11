# renderer/specs/

Vitest unit tests. `Parser/` tests `src/parser` and `web/` tests `src/web`; top-level files test `ipc/` and some renderer code. Tests of `main/src` are in `main/specs`.

## Key files

- `vitest.setup.ts`: loaded before every test file. Mocks `@/web/Config` and `Host` from `@/web/background/IPC`; exports `setupTests(configOverrides)`, which sets the mocked config and serves `public/` through a fake `fetch` and client string loader.
- `helper.ts`: builders for test items, stats, modifiers and filter contexts; `jsonResponse` (a trade site reply for the mocked `Host.proxy`) and `setupTradeRequests()` (fake timers, starting limiters and a fresh `Host.proxy` mock in every test).
- `data/`: the trade site stat and item lists returned by the mocked `Host.proxy`, the data loader test, `public-data-contract.test.ts` (what the loader expects of `public/data` in every language) and `languages.test.ts` (`init` for every language).
- `web/config/`: the config upgrade tests, which use the real `@/web/Config`; see [web/config/AGENTS.md](web/config/AGENTS.md).
- `web/background/`: leagues and poe.ninja prices, also with the real `@/web/Config`; see [web/background/AGENTS.md](web/background/AGENTS.md).

## Rules

- Tests that parse items or read game data call `setupTests()` from `@specs/vitest.setup`, then `await init("en")` from `@/assets/data`. They run against the real files in `public/data`.
- The `@/web/Config` mock exports only `AppConfig`, `TipsFrequency` and `poeWebApi` (always `www.pathofexile.com`). A test of `Config.ts` itself calls `vi.unmock("@/web/Config")`.
- Import renderer code through `@/` and ipc code through `@ipc/`. Do not import from `main`.
- Name files `*.test.ts`. Put tests of `src/web` code under `web/` at the path of the code they test.

## Tests

- All: `npm test --prefix renderer -- run`. One file: `npm test --prefix renderer -- run specs/manual-item-text.test.ts`; a folder path runs every file under it.
- Coverage: `npm run test:coverage --prefix renderer`; the thresholds are in `vitest.config.ts`, and `COVERAGE_RATCHET=1` raises them. Rename a threshold key when its folder moves.
