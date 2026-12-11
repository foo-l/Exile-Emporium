# renderer/e2e/

Playwright tests that drive the built overlay in Chromium. A fake host stands in for the Electron main process and for every site reached through its proxy, so no game, Electron or network is needed.

## Key files

- `fake-host.ts`: the `test` fixture and `FakeHost`, which answer `/config`, `/proxy/**` and the `/events` socket.
- `items.ts`: item texts as the game copies them, and OCR window text.

## Rules

- Import `test` and `expect` from `./fake-host`, not from `@playwright/test`; the fixture loads the app and waits for start-up.
- Spec files end in `.e2e.ts`; `playwright.config.ts` matches only that pattern.
- A proxy request that no handler answers fails the test. Add answers with `host.onProxy(pattern, handler)`.
- Act as the main process would: `host.copyItem(text)` and `host.emit(event)`, with event types from `ipc/types.ts`. Check what the page sent in `host.received` and `host.proxied`.
- Set `host.config` and call `host.restart(page)` to start from a saved config.
- `host.copyItem(text, { target })` stands for the other item hotkeys: `item-check`, `open-wiki` and the rest of `hotkeyable-actions.ts`.
- Outside Electron the page ignores `MAIN->OVERLAY::*` events, so a focus change cannot close a widget here: click its `hide` button, and dispatch `blur` on `window` for the config save.
- A page opened with `window.open` is not covered by the fixture's routes and would reach the network: replace `window.open` in the page and check the addresses (`item-check.e2e.ts`).
- The fake trade site's stat and item lists are built from `public/data/en/*.ndjson`. Requests to other origins are aborted.

## Tests

- `npm run build --prefix renderer`, then `npm run test:e2e` at the repo root or in `renderer/`. The tests serve `renderer/dist` with `vite preview`, so rebuild after changing `src/`.
- Once per machine: `npx playwright install chromium` in `renderer/`.
