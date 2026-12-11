# renderer/specs/web/price-check/trends/

Tests of `src/web/price-check/trends/getDetailsId.ts`: the price lookup key of an item, which must use the English names of the price data in every client language.

## Rules

- Items are built with `createTestItem()` from `@specs/helper`, or parsed from `@specs/Parser/items`; unique names and bases come from `public/data/en` through `ITEM_BY_REF`.
- The language list is read from the folders in `public/data`, so a new language is tested without a change here.
