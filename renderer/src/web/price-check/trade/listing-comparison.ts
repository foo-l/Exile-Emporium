import { STAT_BY_REF_V2, StatBetter, type Stat } from "@/assets/data";
import type { ParsedItem } from "@/parser";
import {
  EXPLICIT_MOD_TYPES,
  ModifierType,
  statSourcesTotal,
} from "@/parser/modifiers";
import { betterOf } from "../filters/common";
import type { StatFilter } from "../filters/interfaces";
import type { DisplayItem, DisplayItemLine } from "./pathofexile-trade";

/** A listing line's trade stat, like "explicit.stat_709508406", and its value. */
export interface ListingStat {
  id: string;
  /** The rolled value as printed; undefined when it cannot be read for certain. */
  roll?: number;
}

/** What the search asked for, copied when the search starts. */
export interface SearchedStat {
  ids: string[];
  text: string;
  value?: number;
  /** how many numbers of the text are rolls; the others are fixed, like "fire 2 additional" */
  rolls: number;
  /** the texts that print the value with the other sign, "increased" for a "reduced" one */
  opposite: string[];
  /** the text prints the stat's value with the other sign */
  negated: boolean;
  /** undefined: the stat has no direction, so a difference is not judged */
  higherBetter?: boolean;
  option: boolean;
}

/** `delta` is in the direction of better: above 0 better, below 0 worse. */
export interface LineMark {
  delta?: number;
}

export interface ListingComparison {
  marks: Map<DisplayItemLine, LineMark>;
  missing: string[];
}

const STAT_ID = /^(?:stat\.)?(\w+\.stat_\d+)$/;
const NUMBER = /[+-]?\d+(?:\.\d+)?/g;
const EPSILON = 1e-6;
const LINE_BLOCKS = [
  "enchantMods",
  "runeMods",
  "implicitMods",
  "fracturedMods",
  "explicitMods",
  "craftedMods",
  "desecratedMods",
  "mutatedMods",
  "veiledMods",
] as const;

/**
 * The stat without its explicit kind: the parser adds up explicit, fractured and
 * the like, but not an implicit, a rune or an enchantment with the same number.
 */
function statFamily(id: string): string {
  const [type, number] = id.replace(/^stat\./, "").split(".");
  return type === "mutated" || EXPLICIT_MOD_TYPES.has(type as ModifierType)
    ? `explicit.${number}`
    : `${type}.${number}`;
}

/** A text with # in place of every number and its sign. */
function wording(text: string): string {
  return text.replace(NUMBER, "#").replace(/[+-]#/g, "#");
}

/** The number of a line as the parser reads one (one, two or four numbers: the average). */
function rollOf(text: string): number | undefined {
  const found = text.match(NUMBER)?.map(Number);
  if (!found || ![1, 2, 4].includes(found.length)) return undefined;
  return found.reduce((sum, n) => sum + n, 0) / found.length;
}

export function listingStat(
  hash: string | undefined,
  text: string,
): ListingStat | undefined {
  const id = hash && STAT_ID.exec(hash)?.[1];
  return id ? { id, roll: rollOf(text) } : undefined;
}

export function statsOf(filter: StatFilter): Stat[] {
  const found = STAT_BY_REF_V2(filter.statRef);
  return found && "stats" in found ? found.stats : found ? [found] : [];
}

export function higherIsBetter(stat: StatFilter): boolean | undefined {
  // a group holds one stat per item class: they must agree
  const betters = new Set(statsOf(stat).map(betterOf));
  const [better] = betters;
  if (betters.size !== 1 || better === StatBetter.NotComparable) {
    return undefined;
  }
  // "reduced" wording prints the negated value of the stat
  return (better === StatBetter.PositiveRoll) !== !!stat.roll?.isNegated;
}

/** The ticked stat filters with a numbered trade id, as the search sent them. */
export function snapshotSearchedStats(stats: StatFilter[]): SearchedStat[] {
  return stats
    .filter(
      (stat) =>
        !stat.disabled &&
        // asks for listings without the stat: lacking it is right
        !stat.not &&
        stat.tradeId.length > 0 &&
        stat.tradeId.every((id) => STAT_ID.test(id)),
    )
    .map((stat) => {
      const value = stat.option ? undefined : stat.roll?.value;
      return {
        ids: [...stat.tradeId],
        text: stat.text,
        value: Number.isFinite(value) ? value : undefined,
        rolls: stat.text.split("#").length - 1,
        opposite: statsOf(stat)
          .flatMap((s) => s.matchers)
          .filter((m) => !!m.negate !== !!stat.roll?.isNegated)
          .map((m) => wording(m.string)),
        negated: !!stat.roll?.isNegated,
        higherBetter: higherIsBetter(stat),
        option: stat.option != null,
      };
    });
}

/** The same stats with the values of the worn item, 0 where it lacks one. */
export function searchedAgainst(
  searched: SearchedStat[],
  worn: ParsedItem,
): SearchedStat[] {
  return searched.map((stat) => {
    if (stat.value === undefined) return stat;
    const wanted = new Set(stat.ids.map(statFamily));
    const total = worn.statsByType
      .filter(({ stat: { trade }, type }) =>
        trade.ids[
          type === ModifierType.AddedAugment ? ModifierType.Augment : type
        ]?.some((id) => wanted.has(statFamily(id))),
      )
      .reduce(
        (sum, { sources }) => sum + (statSourcesTotal(sources)?.value ?? 0),
        0,
      );
    return { ...stat, value: stat.negated ? -total : total };
  });
}

function allLines(item: DisplayItem): DisplayItemLine[] {
  return LINE_BLOCKS.flatMap((block) => item[block] ?? []);
}

/** The roll of a line as the searched text would print it; undefined when that is not certain. */
function rollAs(searched: SearchedStat, line: DisplayItemLine) {
  const roll = line.stat!.roll;
  if (
    roll === undefined ||
    line.text.match(NUMBER)?.length !== searched.rolls
  ) {
    return undefined;
  }
  return searched.opposite.includes(wording(line.text)) ? -roll : roll;
}

function deltaOf(
  searched: SearchedStat,
  lines: DisplayItemLine[],
): number | undefined {
  const rolls = lines.map((line) => rollAs(searched, line));
  if (searched.value === undefined || rolls.some((r) => r === undefined)) {
    return undefined;
  }
  const diff = (rolls as number[]).reduce((a, b) => a + b, 0) - searched.value;
  if (Math.abs(diff) < EPSILON) return 0;
  if (searched.higherBetter === undefined) return undefined;
  return Math.round((searched.higherBetter ? diff : -diff) * 100) / 100;
}

/**
 * Marks the listing's lines that the search asked for and lists the asked-for
 * stats the listing lacks. A stat is only called missing when every line of the
 * listing is known and none carries any of its ids.
 */
export function compareListing(
  searched: SearchedStat[],
  item: DisplayItem,
): ListingComparison {
  const lines = allLines(item);
  const known = lines.length > 0 && lines.every((line) => line.stat);
  const marks = new Map<DisplayItemLine, LineMark>();
  const missing: string[] = [];

  for (const stat of searched) {
    const wanted = new Set(stat.ids.map(statFamily));
    const found = lines.filter(
      (line) =>
        line.stat && !marks.has(line) && wanted.has(statFamily(line.stat.id)),
    );
    if (!found.length) {
      if (known) missing.push(stat.text);
      continue;
    }
    const delta = deltaOf(stat, found);
    found.forEach((line, i) => {
      marks.set(line, i === 0 && delta !== undefined ? { delta } : {});
    });
  }
  return { marks, missing };
}

/** Whether a listing can be better or worse in this stat. */
export function isComparable(searched: SearchedStat): boolean {
  return searched.value !== undefined && searched.higherBetter !== undefined;
}

export interface ListingTally {
  better: number;
  equal: number;
  worse: number;
}

/** How the listing does against the checked item, in stats; null when none can be judged. */
export function tallyListing(
  searched: SearchedStat[],
  item: DisplayItem,
): ListingTally | null {
  const deltas = [...compareListing(searched, item).marks.values()].flatMap(
    ({ delta }) => (delta === undefined ? [] : [delta]),
  );
  if (!deltas.length) return null;
  return {
    better: deltas.filter((delta) => delta > 0).length,
    equal: deltas.filter((delta) => delta === 0).length,
    worse: deltas.filter((delta) => delta < 0).length,
  };
}

export function formatGold(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(amount);
}
