import type { TradeRequest } from "./pathofexile-trade";

/**
 * The highest "complexity" the trade site accepts from a player who is not
 * logged in; above it the search is refused. Measured on 2026-12-31.
 */
export const COMPLEXITY_LIMIT = 100;

// Measured the same day: the category costs 35; in each group of filters the
// first value costs 10 and every further one 5; a ticked stat costs 5.
const CATEGORY = 35;
const FIRST_OF_GROUP = 10;
const FURTHER = 5;

/**
 * What the site will count for a search of a non-unique item, to fit the
 * search before it is sent. A wrong guess costs one refused request at most:
 * `requestTradeResultList` still sends a refused search again.
 */
export function estimateComplexity(body: TradeRequest): number {
  let total = 0;
  for (const group of Object.values(body.query.filters ?? {})) {
    let rest = FIRST_OF_GROUP;
    for (const [name, value] of Object.entries(group?.filters ?? {})) {
      if (value == null) continue;
      if (name === "category") {
        total += CATEGORY;
      } else {
        total += rest;
      }
      rest = FURTHER;
    }
  }
  // a saved search may be older than a field of the request
  for (const group of body.query.stats ?? []) {
    total += FURTHER * group.filters.filter((stat) => !stat.disabled).length;
  }
  return total;
}
