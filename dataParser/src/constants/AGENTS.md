# dataParser/src/constants/

Static inputs to the pipeline: languages, URLs, game file names, stat hashes that need special handling, client string declarations and user-style CSS rules. No file or network access.

## Key files

- `lang.py`: language codes (`LANG`, `LANGUAGES`) and the game's language names, which name the table folders.
- `urls.py`: trade site host per language and the trade API data endpoints.
- `filenames.py`: trade API files, game tables and stat description files.
- `client_string_data.py`: every key of `client_strings.js` and how it is cut from the game's `ClientStrings` table.
- `known_stats.py`: stat hashes with special handling.
- `css.py`, `css_rules.py`, `my_css.py`: inputs for `create-styles.py`.

## Rules

- A new language goes into `lang.py` (`LANG`, `LANGUAGES`, `LANGUAGES_NAMES`), `urls.py` and `translations` in `data/vendor/config.json`, and needs `data/json/<lang>/` and `output/<lang>/` folders. Italian stays out (root `AGENTS.md`).
- A new game table goes into `GAME_API_TABLES_TYPE`, gets a constant listed in `GAME_API_TABLES`, and goes into `tables` in `data/vendor/config.json` so `pathofexile-dat` exports it.
- The renderer reads client strings through `TranslationDict` in `renderer/src/assets/data/interfaces.ts`; a key the renderer uses needs a field there.

## Tests

- `tests/unit/constants/` and, for client strings, `tests/unit/models/`. From `dataParser/`: `python -m pytest tests/unit/constants tests/unit/models`.
