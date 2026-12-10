# dataParser/

Python pipeline that generates the per-language game data the renderer ships: `stats.ndjson`, `items.ndjson` and `client_strings.js`. It is not part of the app build, and CI runs neither the pipeline nor its tests.

## Key files

- `src/main.py`: entry point. From this folder, `python src/main.py --help` lists `--pull`, `--image-mode`, `--push`, `--main-repo-path` and `--log`.
- `src/create-styles.py`: builds the trade-site user styles into `output/css/` and copies them to `../gist-trade-highlight/`.
- `pyproject.toml`: pytest settings only; adds `.` and `src` to the import path.
- `.pre-commit-config.yaml`: ruff, ruff-format and bandit for this folder. Root pre-commit and CI do not use it.

## Rules

- Needs Python 3.12 or later (`typing.override`). There is no requirements file: the code imports pandas, numpy, murmurhash2, cloudscraper, requests and tqdm, and the tests need pytest.
- Paths are relative to this folder: run the scripts and pytest from `dataParser/`.
- `--pull` downloads into `data/` and replaces parts of it; see [data/AGENTS.md](data/AGENTS.md).
- `--push` copies `output/<lang>/` over `renderer/public/data/<lang>/`. Its default `--main-repo-path` does not exist in this repo (use `..`), and the renderer copies have client string keys this output lacks, so compare before pushing.
- `client_strings.js` comes from `src/constants/client_string_data.py`. A fix made without regenerating goes into that file and into both generated copies, `output/<lang>/` and `renderer/public/data/<lang>/`.

## Tests

- `python -m pytest tests/unit` from this folder; see [tests/AGENTS.md](tests/AGENTS.md).
