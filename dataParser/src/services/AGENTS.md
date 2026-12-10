# dataParser/src/services/

Builds the output from the stores, models and constants: stats and items NDJSON, client strings, item icons and user styles.

## Key files

- `nd_builder_service.py`: `NdBuilderService` builds `stats.ndjson` (trade stats joined with stat descriptions by hash) and `items.ndjson` for one language; the value, augment, logbook and column services are its helpers.
- `client_strings_builder.py`: renders `client_strings.js` from `constants/client_string_data.py` and the `ClientStrings` table.
- `image_provider.py` with `rate_limiter.py`: looks up item icons on the trade site when `--image-mode` is not `noLookup` (English only).
- `tagged_stats.py`, `userstyles_builder.py`: the stat tags and CSS output for `create-styles.py`.

## Rules

- Every `NdBuilderService` creates an `ImageProvider`, which writes `itemImageCache.json` and `itemImageCache.old.json` into this folder, even in `noLookup` mode. Git does not ignore them; do not commit them.
- Trade site requests go through `RateLimiter`, which waits on the server's `x-rate-limit-*` and `Retry-After` headers. Do not call the site around it. `SEARCH_URL` in `image_provider.py` names a fixed league.

## Tests

- `tests/unit/services/`. From `dataParser/`: `python -m pytest tests/unit/services`. `test_nd_builder_service.py`, `test_tagged_stats.py` and part of `test_value_converter_service.py` need the downloaded tables in `data/vendor`.
