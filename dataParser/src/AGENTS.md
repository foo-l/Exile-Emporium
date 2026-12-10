# dataParser/src/

Pipeline source: two scripts and the packages they import. Packages are imported as top-level modules (`from stores.game_store import GameStore`) because the scripts and pytest put `src` on the import path.

## Key files

- `main.py`: for each language, English first, builds stats and items with `services/nd_builder_service.py` and client strings with `services/client_strings_builder.py`, and writes them to `output/<lang>/`.
- `create-styles.py`: builds the user styles from `constants/css_rules.py` with `services/tagged_stats.py` and `services/userstyles_builder.py`.

## Rules

- Layers: `constants` holds data, `contracts` the abstract bases, `models` their implementations, `stores` read `data/`, `providers` download into it, and `services` combine them into output. Of these packages, `stores` and `providers` import only `constants` (and `stores.helpers`).
- Within `constants`, only `client_string_data.py` and `css_rules.py` import `models`, to declare their entries.
- Do not import with a `src.` prefix or relative imports.
- The renderer finds NDJSON lines by raw text, such as `'": "GEM"'` in `renderer/src/assets/data/index.ts`. Keep one object per line and the default `json.dumps` separators that `main.py` uses.
- `output.ndjson` (UTF-16) and `output_i.ndjson` (UTF-8) here are files that no code reads or writes.

## Tests

- `../tests/unit/` and `../tests/integration/` mirror these packages. From `dataParser/`: `python -m pytest tests/unit`.
