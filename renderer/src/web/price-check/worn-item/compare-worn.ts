import { StatBetter } from "@/assets/data";
import type { ParsedItem } from "@/parser";
import { statSourcesTotal, type StatCalculated } from "@/parser/modifiers";
import { betterOf } from "../filters/common";
import type { StatFilter } from "../filters/interfaces";
import { filterItemProp } from "../filters/pseudo/item-property";

export interface StatDifference {
  /** The stat as the game words it, or the translation key of a property. */
  text: string;
  property?: true;
  /** Checked minus worn, with the sign `text` prints; none for a stat without a number. */
  delta?: number;
  /** undefined: the stat has no direction, so the difference is not judged */
  better?: boolean;
  /** The one item that has the stat, when the other lacks it. */
  only?: "checked" | "worn";
}

interface StatTotal {
  calc: StatCalculated;
  /** the text of a stat that names something, like an allocated passive */
  named?: string;
  value?: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The item's stats, each added up over its lines: an implicit and a suffix give one total. */
function statTotals(item: ParsedItem): Map<string, StatTotal> {
  const totals = new Map<string, StatTotal>();
  for (const calc of item.statsByType) {
    const roll = statSourcesTotal(calc.sources);
    const named = calc.stat.trade.option
      ? calc.sources[0].stat.translation.string
      : undefined;
    // the "roll" of a named stat can be the number of its name
    const value =
      roll && !(named && roll.option === roll.value) ? roll.value : undefined;
    const key = `${calc.stat.ref}\n${named ?? ""}`;
    const before = totals.get(key)?.value;
    totals.set(key, {
      calc,
      named,
      value: before === undefined ? value : before + (value ?? 0),
    });
  }
  return totals;
}

function wordingOf({ calc, named }: StatTotal, negate: boolean) {
  if (named) return { text: named, negated: false };
  const matchers = calc.stat.matchers.filter((m) => m.value == null);
  const matcher =
    matchers.find((m) => !!m.negate === negate) ??
    matchers[0] ??
    calc.stat.matchers[0];
  return { text: matcher.string, negated: !!matcher.negate };
}

function compareStats(checked: ParsedItem, worn: ParsedItem): StatDifference[] {
  const ours = statTotals(checked);
  const theirs = statTotals(worn);
  return [...new Set([...ours.keys(), ...theirs.keys()])].flatMap((key) => {
    const a = ours.get(key);
    const b = theirs.get(key);
    const diff = round((a?.value ?? 0) - (b?.value ?? 0));
    if (a && b && diff === 0) return [];

    const stat = (a ?? b)!;
    // "reduced" when both items print it: their values are below zero
    const { text, negated } = wordingOf(
      stat,
      (a?.value ?? 0) <= 0 && (b?.value ?? 0) <= 0 && diff !== 0,
    );
    const direction = betterOf(stat.calc.stat);
    return {
      text,
      ...(diff !== 0 && { delta: negated ? -diff : diff }),
      ...(diff !== 0 &&
        direction !== StatBetter.NotComparable && {
          better: diff > 0 === (direction === StatBetter.PositiveRoll),
        }),
      ...(!(a && b) && { only: a ? ("checked" as const) : ("worn" as const) }),
    };
  });
}

/** DPS, defences and the like, as the price check computes them. */
function properties(item: ParsedItem): Map<string, number> {
  const ctx = {
    item,
    searchInRange: 0,
    filters: [] as StatFilter[],
    statsByType: item.statsByType,
  };
  filterItemProp(ctx);
  return new Map(ctx.filters.map((f) => [f.tradeId[0], f.roll!.value]));
}

function compareProperties(
  checked: ParsedItem,
  worn: ParsedItem,
): StatDifference[] {
  const ours = properties(checked);
  const theirs = properties(worn);
  // a weapon with physical damage only has no total of its own
  const valueOf = (item: Map<string, number>, id: string) =>
    item.get(id) ??
    (id === "item.total_dps" ? item.get("item.physical_dps") : undefined);
  return [...new Set([...ours.keys(), ...theirs.keys()])].flatMap((id) => {
    const a = valueOf(ours, id);
    const b = valueOf(theirs, id);
    if (a === undefined || b === undefined) return [];
    const diff = round(a - b);
    if (diff === 0) return [];
    return {
      text: id,
      property: true as const,
      delta: diff,
      better: diff > 0 !== (id === "item.reload_time"),
    };
  });
}

/** What changes when the checked item replaces the worn one. */
export function compareWorn(
  checked: ParsedItem,
  worn: ParsedItem,
): StatDifference[] {
  return [...compareProperties(checked, worn), ...compareStats(checked, worn)];
}

/** "# to maximum Life" and 23 read "+23 to maximum Life". */
export function differenceText(text: string, delta?: number): string {
  if (delta === undefined) return text;
  const signed = delta > 0 ? `+${delta}` : String(delta);
  // the values of a text with two numbers are compared by their average
  return text.split("#").length === 2
    ? text.replace(/[+-]?#/, signed)
    : `${text}: ${signed}`;
}
