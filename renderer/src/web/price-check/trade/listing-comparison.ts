import { STAT_BY_REF_V2, StatBetter } from "@/assets/data";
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
const STAT_NUMBER = /stat_(\d+)$/;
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

function statNumber(id: string): string | undefined {
  return STAT_NUMBER.exec(id)?.[1];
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

function higherIsBetter(stat: StatFilter): boolean | undefined {
  const found = STAT_BY_REF_V2(stat.statRef);
  // a group holds one stat per item class: they must agree
  const betters = new Set(
    (found && "stats" in found ? found.stats : found ? [found] : []).map(
      (s) => s.better,
    ),
  );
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
        stat.tradeId.length > 0 &&
        stat.tradeId.every((id) => STAT_ID.test(id)),
    )
    .map((stat) => {
      const value = stat.option ? undefined : stat.roll?.value;
      return {
        ids: [...stat.tradeId],
        text: stat.text,
        value: Number.isFinite(value) ? value : undefined,
        higherBetter: higherIsBetter(stat),
        option: stat.option != null,
      };
    });
}

function allLines(item: DisplayItem): DisplayItemLine[] {
  return LINE_BLOCKS.flatMap((block) => item[block] ?? []);
}

function deltaOf(
  searched: SearchedStat,
  rolls: Array<number | undefined>,
): number | undefined {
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
 * listing is known and none carries any of its numbers.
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
    const numbers = new Set(stat.ids.map(statNumber));
    const found = lines.filter(
      (line) =>
        line.stat && !marks.has(line) && numbers.has(statNumber(line.stat.id)),
    );
    if (!found.length) {
      if (known) missing.push(stat.text);
      continue;
    }
    const delta = deltaOf(
      stat,
      found.map((line) => line.stat!.roll),
    );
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
