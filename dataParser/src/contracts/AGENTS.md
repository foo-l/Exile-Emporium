# dataParser/src/contracts/

Abstract bases for the client string classes, in the `models/` subfolder. The implementations live in `../models/`.

## Key files

- `models/base_client_string.py`: `BaseClientString`, plus the gender-block replacement its subclasses share.
- `models/regex_client_string.py`: `RegexClientString`, for keys whose value is a regular expression.

## Rules

- `ClientStringsBuilder.build` takes plain keys as `BaseClientString` and regex keys as `RegexClientString`. A new kind of client string implements one of them and is declared in `constants/client_string_data.py`.
- A change to an abstract method changes every client string class in `../models/`.

## Tests

- Covered through the subclasses in `tests/unit/models/`; `test_gender_block.py` covers `replace_gender_if_block`. From `dataParser/`: `python -m pytest tests/unit/models`.
