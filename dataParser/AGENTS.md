# dataParser/

Python pipeline that generates the per-language game data the renderer ships: `stats.ndjson`, `items.ndjson` and `client_strings.js`. It is not part of the app build. CI runs its unit tests (the `Data parser tests` job) but not the pipeline.

## Key files

- `src/main.py`: entry point. From this folder, `python src/main.py --help` lists `--pull`, `--image-mode`, `--push`, `--main-repo-path` and `--log`.
- `src/create-styles.py`: builds the trade-site user styles into `output/css/` and copies them to `../gist-trade-highlight/`.
- `pyproject.toml`: the packages the code imports, the `dev` group (pytest), and pytest settings (`.` and `src` on the import path, the `gamedata` marker deselected by default).
- `requirements-dev.txt`: hash-pinned install list for CI and local venvs; the command that regenerates it is in its first lines.
- `.pre-commit-config.yaml`: ruff, ruff-format and bandit for this folder. Root pre-commit and CI do not use it.

## Rules

- Needs Python 3.12 or later (`typing.override`). Set up once, from this folder: `python3.12 -m venv .venv && .venv/bin/pip install --require-hashes -r requirements-dev.txt`.
- Paths are relative to this folder: run the scripts and pytest from `dataParser/`.
- `--pull` downloads into `data/` and replaces parts of it; see [data/AGENTS.md](data/AGENTS.md).
- `--push` copies `output/<lang>/` over `renderer/public/data/<lang>/`. Its default `--main-repo-path` does not exist in this repo (use `..`), and the renderer copies have client string keys this output lacks, so compare before pushing.
- `client_strings.js` comes from `src/constants/client_string_data.py`. A fix made without regenerating goes into that file and into both generated copies, `output/<lang>/` and `renderer/public/data/<lang>/`.

## Tests

- `.venv/bin/python -m pytest` from this folder; see [tests/AGENTS.md](tests/AGENTS.md).
