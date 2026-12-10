# dataParser/tests/

pytest suite for the pipeline. `unit/` and `integration/` mirror `src/`; `data/cases/` holds stat description fixtures.

## Key files

- `test_main.py`: runs `main()` end to end, once without `--pull` and once with `pull=True` and both downloads mocked.
- `data/cases/*.csd`: UTF-8 stat description samples. Tests write them out as UTF-16, like the game files, before parsing.

## Rules

- Run from `dataParser/`: tests open `tests/data/...` relative to the working directory, and `pyproject.toml` adds `.` and `src` to the import path.
- Integration test files end in `_i.py`.
- Tests that need `data/vendor` (`test_main.py`, `integration/stores/test_game_store_i.py`, `test_historic_agg_integration`) carry `@pytest.mark.gamedata`; `addopts` deselects them. Run them with `python -m pytest -m gamedata` after `main.py --pull`; `test_main.py` then rewrites `output/<lang>/`, so check `git status`.
- `conftest.py` stubs `ValueConverterService` and `ImageProvider` in `nd_builder_service`, which read game tables and the image cache. A test must not write into `src/` or `output/`; use `tmp_path`.
- The expected JSON in `tests/data/expected/` is not in the repository; the description tests that compare against it skip.
- Mock `subprocess.run` and HTTP sessions as `unit/providers/` does; no test downloads anything.

## Tests

- `python -m pytest` (Python 3.12 or later; venv setup in [../AGENTS.md](../AGENTS.md)). One file: `python -m pytest tests/unit/stores/helpers/test_hash_computer.py`.
