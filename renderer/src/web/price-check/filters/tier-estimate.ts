import { AUGMENT_DATA_BY_TRADE_ID, type Stat } from "@/assets/data";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import { EXPLICIT_MOD_TYPES } from "@/parser/modifiers";
import { FilterTag, type StatFilter } from "./interfaces";
import {
  averageRange,
  canRoll,
  listTiers,
  ROUNDING,
  type LadderTier,
  type Ranges,
  type TierData,
} from "./tier-ladder";

// The tier of a row whose item text names none (a plain copy, a screen read),
// worked out from the value. It is only shown: the parsed item keeps no tier,
// so nothing else takes it for a fact. No estimate is better than a wrong one.

// a text without tiers does not say which modifiers such a stat has changed
const SCALES_MODIFIERS =
  /^#% increased (Effect of (Prefixes|Suffixes)|.*Modifier magnitudes)$/;

// What can be said without the data. `fromScreen`: a screen read has no
// "(implicit)", "(rune)" or "(enchant)" behind a line.
export function mayEstimateTier(
  filter: StatFilter,
  item: ParsedItem,
  fromScreen: boolean,
): boolean {
  if (
    item.rarity === ItemRarity.Unique ||
    filter.tag === FilterTag.Property ||
    filter.tag === FilterTag.Pseudo ||
    filter.sources.length !== 1 ||
    valuesAreScaled(item)
  ) {
    return false;
  }
  const [{ modifier, stat }] = filter.sources;
  const { type, generation, tier } = modifier.info;
  return (
    EXPLICIT_MOD_TYPES.has(type) &&
    generation == null &&
    tier == null &&
    modifier.stats.length === 1 &&
    stat.stat.id != null &&
    stat.roll != null &&
    !(fromScreen && (item.isCorrupted || isAugmentStat(stat.stat, item)))
  );
}

// Every tier of the row's modifier, the estimated one marked as its own.
export function estimateTiers(
  data: TierData,
  filter: StatFilter,
  item: ParsedItem,
  fromScreen: boolean,
): LadderTier[] | undefined {
  if (!mayEstimateTier(filter, item, fromScreen)) return;
  const { stat, roll } = filter.sources[0].stat;
  const index = data.bases[item.info.refName];
  const group = data.groups[index];
  if (!group) return;
  if (fromScreen && data.implicits[item.info.refName]?.includes(stat.id!)) {
    return;
  }
  const key = [`prefix ${stat.id}`, `suffix ${stat.id}`].find(
    (key) => key in group,
  );
  if (!key || data.unsure[index].includes(key)) return;

  const ladder = data.ladders[group[key]];
  const holding = ladder.flatMap(([level, ranges], idx) =>
    canRoll(level, item) && holds(ranges, roll!.value) ? [idx + 1] : [],
  );
  if (holding.length !== 1) return;
  return listTiers(ladder, holding[0], item);
}

function holds(ranges: Ranges, value: number): boolean {
  const [low, high] = averageRange(ranges);
  return (
    Math.abs(value) >= low - ROUNDING && Math.abs(value) <= high + ROUNDING
  );
}

function valuesAreScaled(item: ParsedItem): boolean {
  return (
    item.isSanctified === true ||
    // the quality of jewellery raises its modifiers
    (Boolean(item.quality) &&
      (item.category === ItemCategory.Ring ||
        item.category === ItemCategory.Amulet)) ||
    item.newMods.some((mod) =>
      mod.stats.some(({ stat }) => SCALES_MODIFIERS.test(stat.ref)),
    )
  );
}

function isAugmentStat(stat: Stat, item: ParsedItem): boolean {
  return (stat.trade.ids.rune ?? []).some((id) =>
    AUGMENT_DATA_BY_TRADE_ID[id]?.some((augment) =>
      augment.categories.includes(item.category!),
    ),
  );
}
