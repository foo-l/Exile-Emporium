import { ItemRarity, type ParsedItem } from "@/parser";
import {
  COMPLEXITY_LIMIT,
  FIRST_OF_GROUP,
  estimateComplexity,
} from "../trade/complexity";
import {
  createTradeRequest,
  withoutGrouping,
} from "../trade/pathofexile-trade";
import { FilterTag, type FilterPreset, type StatFilter } from "./interfaces";

// What a weapon's damage rows and an armour's defence rows already say.
const REPEATS_ANOTHER_ROW = new Set([
  "item.aps",
  "item.crit",
  "item.reload_time",
  "item.block",
]);

/**
 * With every row ticked, the search of an item with many modifiers counts
 * more than the trade site accepts from a player who is not logged in, and
 * the site answers with an error instead of listings. The rows that say the
 * least about the price then start unticked, and are marked `overLimit` so
 * the list can say why. Only for a search the app can count: a unique item
 * is searched by its name, which was not measured.
 */
export function fitToLimit(
  presets: FilterPreset[],
  item: ParsedItem,
  // a row the player's own rule ticks
  keeps: (filter: StatFilter) => boolean = () => false,
): void {
  if (item.rarity === ItemRarity.Unique) return;
  for (const preset of presets) {
    const rows = leastTellingFirst(
      preset.stats.filter((row) => canGo(row) && !keeps(row)),
    );
    while (rows.length && isOverLimit(preset, item)) {
      const row = rows.shift()!;
      row.disabled = true;
      row.overLimit = true;
    }
  }
}

function isOverLimit(preset: FilterPreset, item: ParsedItem): boolean {
  const request = createTradeRequest(preset.filters, preset.stats, item);
  // the search is sent without the grouping by seller when that makes it fit
  const sent = withoutGrouping(request) ?? request;
  // room for the one filter a click in the listings adds (a currency, a price
  // limit, a listing time): without it that click would bring the error back
  const room = sent.query.filters.trade_filters ? 0 : FIRST_OF_GROUP;
  return estimateComplexity(sent) + room > COMPLEXITY_LIMIT;
}

function canGo(row: StatFilter): boolean {
  if (row.disabled || row.hidden || row.tag === FilterTag.Not) return false;
  return row.tag !== FilterTag.Property || repeatsAnotherRow(row);
}

function repeatsAnotherRow(row: StatFilter): boolean {
  return row.tradeId.some((id) => REPEATS_ANOTHER_ROW.has(id));
}

/** The rows in the order they are unticked. */
function leastTellingFirst(rows: StatFilter[]): StatFilter[] {
  const rank = (row: StatFilter) =>
    repeatsAnotherRow(row) ? 0 : row.tag === FilterTag.Implicit ? 1 : 2;
  // a higher tier number is a weaker modifier; without one, the last line first
  const tier = (row: StatFilter) =>
    Math.max(0, ...row.sources.map((source) => source.modifier.info.tier ?? 0));
  return rows
    .map((row, index) => ({ row, index }))
    .sort(
      (a, b) =>
        rank(a.row) - rank(b.row) ||
        tier(b.row) - tier(a.row) ||
        b.index - a.index,
    )
    .map(({ row }) => row);
}
