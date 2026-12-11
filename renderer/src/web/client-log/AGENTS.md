# renderer/src/web/client-log/

Turns lines of the game's `Client.txt` into typed events and tracks player level, area level and zone for the XP tracker. Main watches the file and sends the lines; nothing here reads files.

## Key files

- `client-log-parser.ts`: `parseClientLogText` turns one log message into a `ClientLogEvent`; `ClientLogInfoType` lists the event types.
- `client-log.ts`: `useClientLog()`; `handleLine` parses a line, updates the level refs and sends every event except `log` to main.

## Rules

- `renderer/src/web/overlay/OverlayWindow.vue` passes `MAIN->CLIENT::game-log` lines to `handleLine`. Main sends them only while the opt-in `readClientLog` setting is on.
- `ClientLogInfoType` values must match the `type` literals of `ClientLogEvent` in `ipc/types.ts`; change both together.
- Level-up and zone patterns come from `CLIENT_STRINGS` (`renderer/public/data/<lang>/client_strings.js`, typed in `renderer/src/assets/data/interfaces.ts`); the other patterns in the parser are hard-coded English.
- For a new log format, add a version in `getClientLogParseVersion` and a branch in `parseClientLogText`.
- Main appends the events to `client-log.ndjson`, only while the library alpha is on. The format is documented in `docs/features/client-log.md`; document new event types and fields there.

## Tests

- `npm test --prefix renderer -- run specs/web/client-log.test.ts` (replays `renderer/specs/web/FullCampaign.txt`).
