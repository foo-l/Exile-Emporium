# main/src/host-files/

Main-process code that touches files on the user's machine and guards the local HTTP server: the saved config, uploads, the game's config and log files, and data export.

## Key files

- `requestGuards.ts`: the per-start `SESSION_TOKEN`, the `ee2-session` cookie, `refuseOthers`, and path-safe file serving (`resolveInside`, `serveFile`).
- `ConfigStore.ts`: loads and saves the app config at `<userData>/apt-data/config.json`; saves are written one at a time, in the order they arrive, to a `.saving` file that is then renamed over the config (retried for up to a minute on Windows while another process holds the file). On the first `load()` with no `<userData>/apt-data` folder (not in dev), it copies upstream Exiled Exchange 2's `<appData>/exiled-exchange-2/apt-data` (also this app's own folder up to v0.17.0-beta.1) to `apt-data.importing` and renames that to `apt-data`; a failed copy is logged and removed, and the app starts with defaults.
- `file-uploads.ts`: `GET` and `POST /uploads/`, stored under `<userData>/apt-data/files` with an MD5 name.
- `GameConfig.ts`: reads the show-advanced-item-descriptions key from the game's `poe2_production_Config.ini`.
- `GameLogWatcher.ts`: follows the game's `Client.txt` and broadcasts `MAIN->CLIENT::game-log`.
- `FileWriter.ts`: writes item CSV and client-log NDJSON files when `libraryAlpha` is on.

## Rules

- The token reaches the page only through the overlay and tray URL (`appPageUrl`); `server.ts` trades it for the HttpOnly, SameSite=Strict cookie. Keep `isSessionToken` timing-safe.
- Map request paths to files only through `resolveInside` and `serveFile`: they refuse paths outside the root and answer 404 on errors.
- App data stays under `<userData>/apt-data/`; only `FileWriter` may write to the user's `libraryOutputPath` instead. `<userData>` is `<appData>/exile-emporium`: Electron names it after `name` in `main/package.json`.
- The one exception outside `<userData>`: `ConfigStore` reads `<appData>/exiled-exchange-2/apt-data` once, read-only. Never write to or delete that folder; it belongs to upstream's app. The copy only runs while the package name differs from `exiled-exchange-2`; `main/specs/app-identity.test.ts` checks that.
- Default game file locations are listed per platform in `POSSIBLE_PATH` in `GameConfig.ts` and `GameLogWatcher.ts`. `guessFileLocation` (`utils.ts`) returns null when more than one candidate exists (for example standalone and Steam).

## Tests

- `main/specs/<name>.test.ts` covers each file here: `request-guards`, `file-uploads`, `config-store`, `game-config` (with `utils.ts`), `game-log-watcher` and `file-writer`. Run one with `npx vitest run specs/<name>.test.ts` in `main`. `main/specs/server-routes.test.ts` also checks that `ConfigStore` saves what a client sends.
