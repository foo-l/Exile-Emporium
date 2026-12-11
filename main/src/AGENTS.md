# main/src/

TypeScript source of the Electron main process. Interface code belongs in `renderer/`; types and pure helpers shared with it belong in `ipc/`.

## Key files

- `main.ts`: entry point. Creates the services after `app.whenReady()` and applies `CLIENT->MAIN::update-host-config` to them.
- `server.ts`: local HTTP server (renderer files, `/config`) and the `/events` WebSocket. Exports `eventPipe` (`ServerEvents`), through which services talk to the overlay.
- `proxy.ts`: forwards `/proxy/<host>/...` requests from the renderer, only to hosts in `PROXY_HOSTS`.
- `RemoteLogger.ts`: `Logger.write` keeps the log history and broadcasts each line to the overlay.
- `AppUpdater.ts`, `AppTray.ts`: electron-updater and the tray menu.

## Rules

- Services receive `ServerEvents`, `Logger` and the services they use as constructor arguments. `main.ts` creates the top-level services (`server.ts` creates `ConfigStore`); no other file imports `eventPipe`.
- Event names and payloads come from `ipc/types.ts`. Import shared code as `@ipc/...`; the alias is in `main/tsconfig.json`, and `main/vitest.config.mts` repeats it for the tests.
- Log lines start with a level and a tag, for example `logger.write("warn [Shortcuts] ...")`.
- A new HTTP route must call `refuseOthers` from `host-files/requestGuards.ts` before it reads or changes anything. A new proxied site must be added to `PROXY_HOSTS`; other hosts are refused.
- With `VITE_DEV_SERVER_URL` set (dev builds) the server listens on port 8584 (the renderer's Vite server proxies to it), serves no static files, skips session checks, and `ConfigStore` does not save.
- `renderer/e2e/fake-host.ts` stands in for this process (`/config`, `/events`, proxy) in the e2e tests; keep it in step when those change.
- Command-line flags: `--listen=[host][:port]` sets the server address; `--no-overlay` opens the page in the browser instead of an overlay window.

## Tests

- Unit tests live in `../specs` (see [../specs/AGENTS.md](../specs/AGENTS.md)). They pass fakes through constructors or mock packages by name. Run one with `npx vitest run specs/request-guards.test.ts` in `main`. `proxy.ts` is covered by `../specs/proxy.test.ts` and `server.ts` by `../specs/server-routes.test.ts`; the other files directly in this folder have none.
