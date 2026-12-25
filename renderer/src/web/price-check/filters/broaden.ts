import { StatBetter } from "@/assets/data";
import { higherIsBetter, statsOf } from "../trade/listing-comparison";
import { betterOf } from "./common";
import type { StatFilter, StatFilterRoll } from "./interfaces";
import { percentRoll } from "./util";

// "Broaden the search": the ticked numbers of a search made looser by one
// click. Always computed from the exact values, so two clicks do not add up.

export const BROADEN_PERCENTS = [10, 20] as const;

const SIDES = ["min", "max"] as const;
type Side = (typeof SIDES)[number];

export interface Broadening {
  /** 0 when the search has its exact values */
  percent: number;
  /** how many ticked stats have a lowered minimum, a raised maximum */
  mins: number;
  maxs: number;
}

/** The change of a side, while the player has not typed another value over it. */
function changeOf(roll: StatFilterRoll, side: Side) {
  const change = roll.broadened?.[side];
  return change && change.to === roll[side] ? change : undefined;
}

function canLoosen(filter: StatFilter, side: Side): boolean {
  // a looser number of an excluded stat would exclude more listings
  if (filter.disabled || filter.not) return false;
  // the number of open affixes is what the player asks for, and 1 would become 0
  if (filter.tradeId[0] === "item.has_empty_modifier") return false;
  const stats = statsOf(filter);
  // such a number names a variant (a jewel's seed), it is no amount
  if (
    stats.length > 0 &&
    stats.every((stat) => betterOf(stat) === StatBetter.NotComparable)
  ) {
    return false;
  }
  return (
    side === "min" ||
    // a property row, so its ref is not in the stat data
    filter.tradeId[0] === "item.reload_time" ||
    higherIsBetter(filter) === false
  );
}

function loosen(
  roll: StatFilterRoll,
  side: Side,
  exact: number,
  percent: number,
): number {
  if (exact === 0) return exact;
  if (side === "min") {
    const min = percentRoll(exact, -percent, Math.floor, roll.dp);
    return Math.min(exact, Math.max(min, roll.bounds?.min ?? -Infinity));
  }
  const max = percentRoll(exact, percent, Math.ceil, roll.dp);
  return Math.max(exact, Math.min(max, roll.bounds?.max ?? Infinity));
}

/** The roll of a row loosened by `percent`; 0 gives the exact values back. */
export function broadenedRoll(
  filter: StatFilter,
  percent: number,
): StatFilterRoll | undefined {
  const { roll } = filter;
  if (!roll) return;
  const out: StatFilterRoll = { ...roll, broadened: undefined };
  for (const side of SIDES) {
    const exact = changeOf(roll, side)?.from ?? roll[side];
    out[side] = exact;
    if (typeof exact !== "number" || !percent || !canLoosen(filter, side)) {
      continue;
    }
    const to = loosen(roll, side, exact, percent);
    if (to === exact) continue;
    out[side] = to;
    out.broadened = { ...out.broadened, percent, [side]: { from: exact, to } };
  }
  return out;
}

/** Changes the rows in place, as typing in their boxes does. */
export function broaden(stats: StatFilter[], percent: number): void {
  for (const filter of stats) {
    // the same object: the elemental damage row keeps a second reference to it
    if (filter.roll) Object.assign(filter.roll, broadenedRoll(filter, percent));
  }
}

export function broadeningOf(stats: StatFilter[]): Broadening {
  const rolls = stats.flatMap(({ disabled, roll }) =>
    !disabled && roll?.broadened ? [roll] : [],
  );
  const mins = rolls.filter((roll) => changeOf(roll, "min"));
  const maxs = rolls.filter((roll) => changeOf(roll, "max"));
  return {
    percent: (mins[0] ?? maxs[0])?.broadened!.percent ?? 0,
    mins: mins.length,
    maxs: maxs.length,
  };
}

/** Whether a click would make the search looser. */
export function canBroaden(stats: StatFilter[]): boolean {
  const widest = Math.max(...BROADEN_PERCENTS);
  return stats.some((filter) => broadenedRoll(filter, widest)?.broadened);
}
