# dataParser/output/

Generated pipeline output: one folder per language and `css/`. The app does not read these files; it ships its own copies in `renderer/public/data/<lang>/`.

## Key files

- `<lang>/stats.ndjson`, `<lang>/items.ndjson`, `<lang>/client_strings.js`: written by `src/main.py`.
- `css/*.user.css`: written by `src/create-styles.py`.

## Rules

- Do not hand-edit except to mirror a fix made in the generator source (see [../AGENTS.md](../AGENTS.md)).
- `main.py` writes into existing `<lang>/` folders and does not create them; a new language needs its folder here.

## Tests

- No tests check these files. `tests/test_main.py` rewrites them when the game data is present.
