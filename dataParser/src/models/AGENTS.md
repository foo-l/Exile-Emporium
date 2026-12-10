# dataParser/src/models/

Classes that each describe how one output value is built. No file or network access.

## Key files

- `client_string.py`: `ClientString`, a key cut and formatted from one or more `ClientStrings` table entries, with optional per-language `override` values.
- The other `*_client_string.py` files: fixed values, fixed regexes, regexes with capture groups in place of placeholders, and list values.
- `css_rule.py`, `user_style_model.py`: a user-style rule and a style's metadata, for `create-styles.py`.
- `item_image.py`: the trade search payload and cache key for one item icon, used by `services/image_provider.py`.

## Rules

- Client string classes implement `contracts/models/` (`ArrayClientString` stands alone) and are instantiated in `constants/client_string_data.py`.
- `string()` returns the entry for its key in `client_strings.js`, so it must stay valid JavaScript; `ClientString` escapes single quotes by default (`escape_single_quotes`).

## Tests

- `tests/unit/models/`. From `dataParser/`: `python -m pytest tests/unit/models`.
