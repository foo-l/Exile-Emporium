# renderer/src/

Source of the overlay: start-up in `main.ts`, the item text parser in `parser/`, game data loading and fonts in `assets/`, and the Vue interface in `web/`.

## Key files

- `main.ts`: loads the config, translations and game data, connects to the host, then mounts `web/App.vue`. It reloads data and translations when the language changes.

## Rules

- `@/` resolves to this folder and `@ipc/` to `ipc/`. Do not import from `main/`; code shared with the main process belongs in `ipc/`.
- Game data and interface strings are fetched at runtime from `renderer/public/data`.
- HTTP calls to the trade site and other APIs go through `Host.proxy("<host>/<path>")` in `web/background/IPC.ts`. The main process forwards only hosts listed in `PROXY_HOSTS` in `main/src/proxy.ts`.

## Tests

- Unit tests are in `renderer/specs`, in folders that mirror these: `npm test --prefix renderer -- run`.
- Vue components have no unit tests; `renderer/e2e` covers the price check and settings flows.
