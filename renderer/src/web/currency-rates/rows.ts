import { roundRate } from "./round-rate";

export type RateCurrency = "div" | "exalted" | "chaos";

/** What 1 Divine Orb is worth in each core currency; a missing rate is left out. */
export interface DivineRates {
  exalted?: number;
  chaos?: number;
}

/** `1 from : amount to` */
export interface RateRow {
  from: RateCurrency;
  to: RateCurrency;
  amount: number;
}

const usable = (rate: number | undefined): rate is number =>
  rate !== undefined && Number.isFinite(rate) && rate > 0;

/**
 * The rows of the currency rates widget. An Exalted Orb worth less than a
 * Chaos Orb is written the other way round, so that the whole number is not 0.
 */
export function rateRows({ exalted, chaos }: DivineRates): RateRow[] {
  const rows: RateRow[] = [];
  if (usable(exalted)) {
    rows.push({ from: "div", to: "exalted", amount: roundRate(exalted) });
  }
  if (usable(chaos)) {
    rows.push({ from: "div", to: "chaos", amount: roundRate(chaos) });
  }
  if (usable(exalted) && usable(chaos)) {
    rows.push(
      chaos >= exalted
        ? { from: "exalted", to: "chaos", amount: roundRate(chaos / exalted) }
        : { from: "chaos", to: "exalted", amount: roundRate(exalted / chaos) },
    );
  }
  return rows;
}
