import type { PricingResult } from "./pathofexile-bulk";

/**
 * The median price of one unit over the loaded rows. The median, not the
 * cheapest row: the cheapest listings can be price fixing. `count` is the
 * number of rows the figure comes from, `sellers` the accounts behind them.
 */
export function medianUnitPrice(
  rows: ReadonlyArray<PricingResult | undefined>,
): {
  price: number;
  count: number;
  low: number;
  high: number;
  sellers: number;
} | null {
  const priced = rows.filter(
    (row) => row && row.exchangeAmount > 0 && row.itemAmount > 0,
  );
  const prices = priced
    .map((row) => row!.exchangeAmount / row!.itemAmount)
    .sort((a, b) => a - b);
  if (prices.length === 0) return null;

  const mid = prices.length >> 1;
  const median =
    prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
  // the same rounding as the price column
  const rounded = (price: number) => Number(price.toFixed(4));
  return {
    price: rounded(median),
    count: prices.length,
    low: rounded(prices[0]),
    high: rounded(prices[prices.length - 1]),
    sellers: new Set(priced.map((row) => row!.accountName)).size,
  };
}

const FRACTION_TOLERANCE = 0.005;

/**
 * A unit price as a stash note takes it: "20", or "7/2" for 3.5. The smallest
 * fraction within half a percent; null for a price that was rounded to zero.
 */
export function asFraction(price: number): string | null {
  if (!(price > 0)) return null;
  let per = 1;
  // ends: a price has four decimals at most, so 10000 always fits
  while (
    Math.abs(Math.round(price * per) / per - price) >
    price * FRACTION_TOLERANCE
  ) {
    per += 1;
  }
  const amount = Math.round(price * per);
  return per === 1 ? `${amount}` : `${amount}/${per}`;
}
