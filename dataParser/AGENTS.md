# dataParser/

Python pipeline that generates the per-language game data the renderer ships (`stats.ndjson`, `items.ndjson`, `client_strings.js`), the modifier tiers (`tiers.json`) and the trade-site user styles. It is not part of the app build. CI runs its tests, never the pipeline.

## Commands

Run everything from `dataParser/`: the scripts write `output/...` and the tests open `tests/data/...` relative to the working directory.

- Set up once, with Python 3.12 or later (`typing.override`): `python3.12 -m venv .venv && .venv/bin/pip install --require-hashes -r requirements-dev.txt`.
- Tests: `.venv/bin/python -m pytest`. The required `Data parser tests` check runs the same command.
- Tests that need the downloaded game data: `.venv/bin/python -m pytest -m gamedata`, after a pull (see "Tests").
- Pipeline: `.venv/bin/python src/main.py`. `--help` lists `--pull`, `--image-mode`, `--push`, `--main-repo-path` and `--log`.
- There is no build and no type check. No lint runs either: the root pre-commit hooks have no Python lint, and nothing runs the `.pre-commit-config.yaml` of this folder (ruff with `--fix`, ruff-format, bandit). The tree is not clean under it, so it rewrites files a change did not touch. To run it on chosen files, from the repo root: `pre-commit run --config dataParser/.pre-commit-config.yaml --files <paths>`.
- `requirements-dev.txt` is hash-pinned and CI installs from it. After changing the dependencies in `pyproject.toml`, regenerate it with the command in its first lines.

## Pulling data (`--pull`)

- `--pull` runs the `pathofexile-dat` CLI in `data/vendor/`, then downloads the trade API data of each language into `data/json/<lang>/`.
- `pathofexile-dat` is an npm tool that nothing in this repository installs; it must be on `PATH`. It reads the game from the `steam` path in `data/vendor/config.json`, which is a Windows install path.
- Two failures do not stop the run: a failed export is only logged, and so is a trade API response other than 200 (that file is skipped). The build then uses whatever is already in `data/`. Read the log after a pull.
- `pathofexile-dat` deletes and recreates `data/vendor/files/` (with its tracked `.gitkeep`) and each `data/vendor/tables/<Language>/`. Keep nothing else there.
- Git does not ignore the downloads. Of `data/`, only `vendor/config.json` and the `.gitkeep` files are tracked. Leave the downloads, and the deleted `.gitkeep`, out of commits.
- `TradeApiProvider` does not create `data/json/<lang>/`. `data/json/fr/` is not in the repository, so a pull raises `FileNotFoundError` on French until that folder exists.
- The trade site session is `cloudscraper` with `interpreter="nodejs"`, so it needs Node.js when the site answers with a challenge page.
- Table folders are named by the game's language names (`Traditional Chinese`, from `LANGUAGES_NAMES`); trade JSON folders by language code (`cmn-Hant`).
- Stat description files are UTF-16, and `pathofexile-dat` replaces `/` in their paths with `@`. A file is listed twice: in `files` of `config.json` with `/`, and in `STAT_DESCRIPTION_FILES` with `@`.

## Output and the renderer

- The app does not read `output/`. It ships `renderer/public/data/<lang>/`. `--push` copies the three files of each language over those copies. The default `--main-repo-path` does not exist here: pass `--main-repo-path ..`.
- The generator is behind the shipped data. In every language the renderer's `client_strings.js` has keys that `src/constants/client_string_data.py` does not declare (the `*_TAG` keys, `CORRUPTED_MODIFIER`, `ENCHANT_MODIFIER`, `WAYSTONE_EFFECTIVENESS`, `WAYSTONE_MONSTER_RARITY`), and the tracked NDJSON files in `output/` differ from the renderer's. A push would remove those keys: diff before pushing.
- The renderer reads the NDJSON by raw text (`renderer/src/assets/data/index.ts`). It searches for strings such as `'": "GEM"'` and `'"tags": ["catalyst"'`, and expects items with the same namespace and `refName` on adjacent lines. Keep one object per line, the default `json.dumps` separators, and the sort by namespace and `refName`.
- `renderer/specs/data/public-data-contract.test.ts` checks that contract on `renderer/public/data`. After changing those files, run `npm test --prefix renderer -- run`.
- `output/` is generated. Do not edit it by hand, except to mirror a fix made in the generator source (see "Client strings").
- `main.py` writes into existing `output/<lang>/` folders and does not create them.
- English is built first. Only the English run looks item icons up (`--image-mode`); the other languages run in `noLookup` mode and read the icon cache it saved.
- `renderer/public/data/th/` exists, but this pipeline does not build Thai.
- `src/output.ndjson` and `src/output_i.ndjson` are leftovers that no code reads or writes.

## Timeless Jewels

- `src/build_timeless.py` writes `renderer/public/data/timeless.json` for the Timeless Jewel card of the price check; not part of `main.py`. Input: the `data/` files of <https://github.com/FrZRyZe/poe2-timeless-jewels> (`tree.json`, `heroic-tragedy.json`, `undying-hate.json`; shipped from commit `1c0ef9d373`; its licence asks for the visible credits in the card, `README.md`, the docs and `THIRD_PARTY_NOTICES.md`) and `src/TreeData/1_0/tree.json` of Path of Building for PoE 2 (commit `9d981c8b27`), for the positions. Download both to a folder outside the repository, then `.venv/bin/python src/build_timeless.py <folder> <tree.json>`.
- The order of the jewels' notables and the `index` of a socket are part of the calculation: never sort them. A new passive tree needs new data and, if the game raises it, a new `revision`.

## Modifier tiers

- `src/build_tiers.py` writes `renderer/public/data/tiers.json` (one file for all languages) for the tier list of the price check. It is not part of `main.py`: its input is not our own export but `mods.json` and `base_items.json` of the RePoE fork's Path of Exile 2 export, <https://github.com/repoe-fork/poe2> (MIT; the data belongs to Grinding Gear Games). The shipped file is from commit `a81cb43314612d1f577f0ad08f413cc8a6f92f64`, game version 1.0.1.2.2.
- To make it again: take the newest commit whose message starts with `[skip ci] Export`, read its `exported-version.txt`, download `data/mods.json` and `data/base_items.json` at that commit to a folder outside the repository (15 and 9 MB), then run `.venv/bin/python src/build_tiers.py <mods.json> <base_items.json> --version <version>`. Update the commit and version here, in `THIRD_PARTY_NOTICES.md` and in `docs/features/price-check.md`, and run `npm test --prefix renderer -- run specs/data specs/web/price-check/filters/tier-ladder.test.ts`. Run it also after a change of `en/stats.ndjson` or `en/items.ndjson`, which it reads.
- A family is left out when the renderer could not tell it apart (two families with one stat id on a base), when two of its tiers need the same level, or when a text does not match the stat's matchers. Tier 1 is the highest level that the base can roll.
- For the estimated tiers of texts without tiers, `unsure` lists per group (same index as `groups`) the keys whose stat a second family can put on the base: a hybrid, the other affix or a desecrated modifier. `implicits` lists per base the stats of its implicit modifiers that also have a ladder. A family missing there shows players a wrong tier, so when in doubt list the key.

## Client strings

- `client_strings.js` is rendered from `src/constants/client_string_data.py`. Fix a string there. Without a regeneration, make the same edit in `renderer/public/data/<lang>/` (what the app ships) and in `output/<lang>/`.
- The generated file declares itself a `TranslationDict` (`renderer/src/assets/data/interfaces.ts`): a new key needs a field there.
- `string()` of a client string class returns one entry of a JavaScript object: a string or a list of strings inside single quotes, or a regex between `/^` and `$/`. The result must stay valid JavaScript. `ClientString` escapes single quotes by default (`escape_single_quotes`), but writes an `override` value as given.

## Trade site requests

- Item icon lookups (`--image-mode` other than `noLookup`) go through `RateLimiter`, which waits according to the server's `x-rate-limit-*` and `Retry-After` headers. Do not send a trade search or fetch request around it. The four data requests per language of a pull do not use it.
- `SEARCH_URL` in `src/services/image_provider.py` holds a fixed league name.
- Every `NdBuilderService` creates an `ImageProvider`, which writes `itemImageCache.json` and `itemImageCache.old.json` into `src/services/`, even in `noLookup` mode. Git does not ignore them; do not commit them.

## Source layout

- `src` is on the import path (the scripts live in it; `pyproject.toml` adds it for pytest), so packages are imported as top-level modules: `from stores.game_store import GameStore`. No `src.` prefix and no relative imports.
- `stores` and `providers` import only `constants` (and `stores.helpers`). In `constants`, only `client_string_data.py` and `css_rules.py` import the model classes, to declare their entries.
- `constants`, `contracts` and `models` do no file or network access. `stores` only read `data/`.
- `GameStore`, `TradeStore` and `Description` find `data/` from their own file location. In a test, set `data_dir` to a fixture folder.

## Adding a language or a game table

- A language: `LANG`, `LANGUAGES` and `LANGUAGES_NAMES` in `src/constants/lang.py`, `LANG_URLS` in `src/constants/urls.py`, `translations` in `data/vendor/config.json`, and the folders `data/json/<lang>/` and `output/<lang>/`.
- A game table: `GAME_API_TABLES_TYPE` and `GAME_API_TABLES` in `src/constants/filenames.py`, and `tables` in `data/vendor/config.json`. That entry also lists the columns to export: code that reads a new column needs it added there.

## User styles

- `src/create-styles.py` writes `output/css/*.user.css` and copies each file to `../gist-trade-highlight/`, a folder that is not in this repository. Without that folder the script raises after writing the first file. It needs the downloaded English data.

## Tests

- `tests/unit/` and `tests/integration/` mirror `src/`. Integration files end in `_i.py`.
- The required check has no game data. A test that needs `data/vendor` carries `@pytest.mark.gamedata` (`pytestmark` for a whole file); `addopts` in `pyproject.toml` deselects those tests.
- With `-m gamedata`, `tests/test_main.py` runs the whole pipeline with the `conftest.py` stubs in place and rewrites `output/<lang>/`. Do not commit what it wrote.
- `tests/conftest.py` replaces `ValueConverterService` and `ImageProvider` inside `services.nd_builder_service` for every test: one reads game tables, the other writes the icon cache next to the source. A test must not write into `src/` or `output/`; use `tmp_path`.
- No test downloads anything. Mock `subprocess.run` and the HTTP session as `tests/unit/providers/` does.
- `tests/data/cases/*.csd` are UTF-8. A test writes one out as UTF-16, like the game files, before parsing it.
- The description tests that compare against `tests/data/expected/` skip: that folder is not in the repository.
