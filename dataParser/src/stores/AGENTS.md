# dataParser/src/stores/

Read-only access to the downloaded inputs in `data/`, returned as pandas DataFrames or dicts. No downloads and no output.

## Key files

- `game_store.py`: `GameStore` reads game tables from `data/vendor/tables/<Language>/` and stat descriptions through `Description`.
- `trade_store.py`: `TradeStore` reads the trade API JSON in `data/json/<lang>/`.
- `helpers/description.py`: parses the UTF-16 `.csd` stat description files in `data/vendor/files/` into matchers per language.
- `helpers/hash_computer.py`: the game's stat hash (murmurhash2), the number in trade ids such as `explicit.stat_3299347043`.

## Rules

- Table folders use the game's language names from `LANGUAGES_NAMES` (`Traditional Chinese`); trade JSON folders use language codes (`cmn-Hant`).
- `GameStore`, `TradeStore` and `Description` build `data_dir` from their own file location, so they work from any working directory. In tests, point `data_dir` at fixtures, as `test_trade_store.py` and `test_description.py` do.

## Tests

- Unit tests in `tests/unit/stores/`; `tests/integration/stores/` loads every table and description file for every language and needs the downloaded data. From `dataParser/`: `python -m pytest tests/unit/stores`. The four file cases of `test_description_from_files` fail because `tests/data/expected/` is not in the repository.
