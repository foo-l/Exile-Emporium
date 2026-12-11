# renderer/specs/web/config/

Tests of `src/web/Config.ts`: the config upgrades (a `config.json` saved by an earlier version loads with the user's settings kept, missing keys filled and OCR off) and the hotkeys sent to main.

## Key files

- `config-upgrade.test.ts`: loads the real `Config.ts` (`vi.unmock`), gives it a saved file through the mocked `Host.getConfig`, and reads the result with `AppConfig()`.
- `host-config.test.ts`: applies a config with `updateConfig`, calls `pushHostConfig()` and reads the `HostConfig` from the mocked `Host.sendEvent`.
- `upstream-v35.json`: a config saved by upstream v0.16.0 (configVersion 35), with a few user changes. The tests derive other versions from it.
- `v22.json`: a config saved by v0.7.0 (configVersion 22), with the filter generator widget that step 26 removes. The property test also starts it at versions 16 to 29.

## Rules

- Fixtures are saved files and stay as written. Write a new one from the defaults at the release's tag (`git show <tag>:renderer/src/web/Config.ts` and the widget files), not from today's code.
- A fixture's widgets keep their `wm*` fields and the fields an upgrade step reads or a test checks; their other fields are left out.
- `Config.ts` imports every widget, so these tests need `vue()` in `renderer/vitest.config.ts`. The first import takes about 10 s.
- A config numbered above 36 without `screenOcrEnabled` is read as upstream's and runs the fork's steps from 37. A fixture that stands for a fork config above 36 must set `screenOcrEnabled`.
