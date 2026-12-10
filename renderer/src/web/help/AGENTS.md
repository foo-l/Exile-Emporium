# renderer/src/web/help/

Usage tips shown in the price check window and on the help settings page.

## Key files

- `tips.ts`: `TIP_COUNT`, `randomTip()`, and how often each `tipsFrequency` setting shows a tip.
- `Tip.vue`: shows tip `n` from the translation key `tips.tip_<n>`.

## Rules

- Tips are numbered from 1 to `TIP_COUNT`. A new tip adds `tips.tip_<n>` to `renderer/public/data/en/app_i18n.json` and raises `TIP_COUNT`.

## Tests

- None. The help settings page (`settings/help.vue`) steps through every tip.
