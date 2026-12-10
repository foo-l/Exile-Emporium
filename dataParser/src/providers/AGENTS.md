# dataParser/src/providers/

Downloads the raw inputs into `data/`; used only by `main.py --pull`. Nothing here parses or builds output.

## Key files

- `game_api.py`: `GameDataProvider` runs the `pathofexile-dat` CLI in `data/vendor`, which reads `config.json` there.
- `trade_api.py`: `TradeApiProvider` saves the trade API data endpoints for one language to `data/json/<lang>/`, with `stats` entries sorted by id.

## Rules

- `pathofexile-dat` is an npm CLI that no `package.json` here installs; it must be on `PATH`. A failed export is only logged, and the pipeline goes on with whatever is in `data/vendor`.
- `TradeApiProvider` does not create `data/json/<lang>/`. A non-200 response is logged and that file is skipped, so read the log after a pull.
- `cloudscraper` is created with `interpreter="nodejs"`, so solving a challenge page needs Node.js.

## Tests

- `tests/unit/providers/` mocks `subprocess.run` and the HTTP session; no test downloads. From `dataParser/`: `python -m pytest tests/unit/providers`. `test_run_export_success` expects a Windows path separator and fails on macOS and Linux.
