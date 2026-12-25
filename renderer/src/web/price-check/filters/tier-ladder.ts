import { shallowRef } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import { FilterTag, type StatFilter } from "./interfaces";

// public/data/tiers.json, written by dataParser/src/build_tiers.py. A ladder
// is found by the English name of the base item, then by the affix and the
// game's stat id ("prefix base_maximum_life"). The generator leaves out what
// this key does not tell apart.
export interface TierData {
  version: string;
  bases: Record<string, number>;
  groups: Array<Record<string, number>>;
  // best tier first: the item level it needs, the range of each value
  ladders: Array<Array<[level: number, ranges: Array<[number, number]>]>>;
}

export interface LadderTier {
  tier: number;
  text: string;
  level: number;
  own: boolean;
  reachable: boolean;
}

// undefined until a player asks for the first ladder
export const tierData = shallowRef<TierData>();

export async function loadTiers(): Promise<TierData> {
  if (!tierData.value) {
    const response = await fetch(`${import.meta.env.BASE_URL}data/tiers.json`);
    if (!response.ok) throw new Error(`tiers.json: ${response.status}`);
    tierData.value = (await response.json()) as TierData;
  }
  return tierData.value;
}

// What can be said without the data: one modifier of one line, with a tier.
export function mayHaveLadder(filter: StatFilter, item: ParsedItem): boolean {
  if (
    item.rarity === ItemRarity.Unique ||
    filter.tag === FilterTag.Property ||
    filter.sources.length !== 1
  ) {
    return false;
  }
  const [{ modifier, stat }] = filter.sources;
  const { generation, tier } = modifier.info;
  return (
    (generation === "prefix" || generation === "suffix") &&
    tier != null &&
    modifier.stats.length === 1 &&
    stat.stat.id != null &&
    stat.roll != null &&
    !stat.roll.legacy
  );
}

export function tierLadder(
  data: TierData,
  filter: StatFilter,
  item: ParsedItem,
): LadderTier[] | undefined {
  if (!mayHaveLadder(filter, item)) return;
  const [{ modifier, stat }] = filter.sources;
  const { generation, tier } = modifier.info;
  const group = data.groups[data.bases[item.info.refName]];
  const ladder = data.ladders[group?.[`${generation} ${stat.stat.id}`]];
  const own = ladder?.[tier! - 1];
  // another range: the modifier is of another version of the game, or not of
  // the pool the ladder lists
  if (!own || !sameRange(own[1], stat.roll!)) return;

  return ladder.map(([level, ranges], idx) => ({
    tier: idx + 1,
    text: ranges
      .map(([low, high]) => (low === high ? `${low}` : `${low}–${high}`))
      .join(" / "),
    level,
    own: idx + 1 === tier,
    reachable: item.itemLevel == null || level <= item.itemLevel,
  }));
}

// The parser keeps the average of a stat's values, and flips a "reduced" line.
function sameRange(
  ranges: Array<[number, number]>,
  roll: { min: number; max: number },
): boolean {
  const average = (side: 0 | 1) =>
    ranges.reduce((sum, range) => sum + range[side], 0) / ranges.length;
  const [low, high] = [Math.abs(roll.min), Math.abs(roll.max)].sort(
    (a, b) => a - b,
  );
  return (
    Math.abs(low - average(0)) < 1e-6 && Math.abs(high - average(1)) < 1e-6
  );
}
