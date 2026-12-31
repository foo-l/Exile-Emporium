import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { StatBetter } from "@/assets/data";
import { betterOf } from "./common";
import { FilterTag, type StatFilter } from "./interfaces";

// What the copied text says about the modifier behind a row. Only an
// advanced copy carries the tier and the generation; tier-estimate.ts works out
// a tier for the others.

// "prefix" or "suffix" when every source of the row is one; mixed rows and
// property rows (whose value is an item property) have none.
export function affixOf(filter: StatFilter): "prefix" | "suffix" | undefined {
  if (filter.tag === FilterTag.Property || !filter.sources.length) return;
  const [first, ...rest] = filter.sources.map(
    (source) => source.modifier.info.generation,
  );
  if (rest.some((generation) => generation !== first)) return;
  return first === "prefix" || first === "suffix" ? first : undefined;
}

// The roll range of the tier of a row with one one-value modifier, in the
// row's own units, ordered low to high.
export function tierBounds(
  filter: StatFilter,
  item: ParsedItem,
): { tier: number; low: number; high: number } | undefined {
  if (
    filter.tag === FilterTag.Property ||
    item.category === ItemCategory.Map ||
    item.category === ItemCategory.Tablet ||
    filter.sources.length !== 1
  ) {
    return;
  }
  const [{ modifier, stat, contributes }] = filter.sources;
  const tier = modifier.info.tier;
  if (
    !tier ||
    !contributes ||
    stat.roll?.legacy ||
    stat.translation.string.split("#").length !== 2
  ) {
    return;
  }
  // the parser flips the bounds of a "reduced" line to negative
  const sign = stat.translation.negate ? -1 : 1;
  const [low, high] = [contributes.min * sign, contributes.max * sign]
    .sort((a, b) => a - b)
    .map((value) => Number(value.toPrecision(15)));
  if (low === high) return;
  return { tier, low, high };
}

// Where the item's roll sits in that range: 0 at the worst roll, 100 at the
// best. A stat without a better side, and any row of a unique, has none.
export function tierPosition(
  filter: StatFilter,
  item: ParsedItem,
): number | undefined {
  if (item.rarity === ItemRarity.Unique) return;
  const bounds = tierBounds(filter, item);
  if (!bounds) return;
  const [{ stat, contributes }] = filter.sources;
  const better = betterOf(stat.stat);
  if (better === StatBetter.NotComparable) return;
  // `better` is on the stat's own scale, which a "reduced" line flips
  const sign = stat.translation.negate ? -1 : 1;
  const { low, high } = bounds;
  const fromLow = (contributes!.value * sign - low) / (high - low);
  return Math.round((better * sign > 0 ? fromLow : 1 - fromLow) * 100);
}

// The same range as the text the row shows.
export function tierRange(
  filter: StatFilter,
  item: ParsedItem,
): { tier: number; text: string } | undefined {
  const bounds = tierBounds(filter, item);
  if (!bounds) return;
  return { tier: bounds.tier, text: `${bounds.low}–${bounds.high}` };
}

// The tier tags of a row, best tier first; tiers 3 and lower only when asked for.
export function tierTags(
  filter: StatFilter,
  item: ParsedItem,
  alwaysShowTier: boolean,
): Array<{ type: string; tier: number }> {
  if (
    item.category === ItemCategory.Map ||
    item.category === ItemCategory.Tablet
  ) {
    return [];
  }
  const out: Array<{ type: string; tier: number }> = [];
  for (const source of filter.sources) {
    const tier = source.modifier.info.tier;
    if (!tier) continue;

    if (
      (filter.tag === FilterTag.Explicit ||
        filter.tag === FilterTag.Desecrated ||
        filter.tag === FilterTag.Fractured ||
        filter.tag === FilterTag.Crafted ||
        filter.tag === FilterTag.Pseudo ||
        filter.tag === FilterTag.Property) &&
      item.category !== ItemCategory.Jewel &&
      item.category !== ItemCategory.ClusterJewel &&
      item.category !== ItemCategory.MemoryLine
    ) {
      if (tier === 1) out.push({ type: "tier-1", tier });
      else if (tier === 2) out.push({ type: "tier-2", tier });
      else if (alwaysShowTier) out.push({ type: "tier-3-plus", tier });
    } else if (tier >= 2) {
      // fractured, explicit-* filters
      out.push({ type: "not-tier-1", tier });
    }
  }
  return out.sort((a, b) => a.tier - b.tier);
}
