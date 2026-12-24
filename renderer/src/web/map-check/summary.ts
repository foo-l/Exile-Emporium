import type { ParsedItem } from "@/parser/ParsedItem";
import { decisionHasColor, type MapCheckConfig } from "./common";

export type Mark = "d" | "w" | "g" | "none";

/** The marks in the order the summary and the list show them. */
export const MARKS: readonly Mark[] = ["d", "w", "g", "none"];

function markOf(matcher: string, config: MapCheckConfig): Mark {
  const entry = config.selectedStats.find((stat) => stat.matcher === matcher);
  return entry && decisionHasColor(entry.decision, config.profile)
    ? (entry.decision[config.profile - 1] as Mark)
    : "none";
}

export function countMarks(
  stats: ReadonlyArray<{ matcher: string }>,
  config: MapCheckConfig,
): Record<Mark, number> {
  const counts: Record<Mark, number> = { d: 0, w: 0, g: 0, none: 0 };
  for (const { matcher } of stats) {
    counts[markOf(matcher, config)] += 1;
  }
  return counts;
}

export function sortByMark<T extends { matcher: string }>(
  stats: readonly T[],
  config: MapCheckConfig,
): T[] {
  const rank = (stat: T) => MARKS.indexOf(markOf(stat.matcher, config));
  return [...stats].sort((a, b) => rank(a) - rank(b));
}

// the two "monster" keys are named after older waystone lines; the trade filters use them this way
const TOTALS = [
  ["mapItemRarity", "item.map_item_rarity"],
  ["mapPackSize", "item.map_pack_size"],
  ["mapDropChance", "item.map_drop_chance"],
  ["mapMonsterRarity", "item.map_rare_monsters"],
  ["mapEffectiveness", "item.map_magic_monsters"],
  ["mapRevives", "item.map_revives"],
] as const;

export function mapTotals(
  item: Pick<ParsedItem, (typeof TOTALS)[number][0]>,
): Array<{ key: string; value: number }> {
  return TOTALS.flatMap(([field, key]) => {
    const value = item[field];
    return value == null ? [] : [{ key, value }];
  });
}
