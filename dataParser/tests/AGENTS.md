# dataParser/tests/

pytest suite for the pipeline. `unit/` and `integration/` mirror `src/`; `data/cases/` holds stat description fixtures.

## Key files

- `test_main.py`: runs `main()` end to end, once without `--pull` and once with `pull=True` and both downloads mocked.
- `data/cases/*.csd`: UTF-8 stat description samples. Tests write them out as UTF-16, like the game files, before parsing.

## Rules

- Run from `dataParser/`: tests open `tests/data/...` relative to the working directory, and `pyproject.toml` adds `.` and `src` to the import path.
- Integration test files end in `_i.py`.
- Tests that read `data/vendor` (all of `integration/`, `test_main.py`, part of `unit/services/`) fail until `main.py --pull` has run. The expected JSON in `tests/data/expected/` that the description tests compare against is not in the repository.
- With the game data present, `test_main.py` rewrites `output/<lang>/`; check `git status` afterwards.
- Mock `subprocess.run` and HTTP sessions as `unit/providers/` does; no test downloads anything.

## Tests

- `python -m pytest tests/unit` (Python 3.12 or later; packages in [../AGENTS.md](../AGENTS.md)). One file: `python -m pytest tests/unit/stores/helpers/test_hash_computer.py`.
