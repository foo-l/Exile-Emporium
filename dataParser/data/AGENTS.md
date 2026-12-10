# dataParser/data/

Downloaded inputs for the pipeline, read by `src/stores/`. Of the data, Git tracks only `vendor/config.json` and the `.gitkeep` files; it does not ignore the downloads, so leave them out of commits.

## Key files

- `vendor/config.json`: `pathofexile-dat` settings: the game install (`steam`, a Windows Steam path), stat description `files`, `translations` and `tables`.
- `vendor/tables/<Language>/<Table>.json`: game tables per language name, read by `GameStore`.
- `vendor/files/`: stat description `.csd` files (UTF-16, `/` in paths replaced by `@`), read by `Description`.
- `json/<lang>/`: trade API `filters`, `stats`, `items` and `static` JSON; `TradeStore` reads all but `filters`.

## Rules

- `main.py --pull` deletes and recreates `vendor/files/` (including its `.gitkeep`) and each `vendor/tables/<Language>/`. Keep nothing else there.
- `TradeApiProvider` writes into `json/<lang>/` but does not create it.

## Tests

- No tests check the data itself. `tests/integration/stores/` loads every table and description file once the data is downloaded.
