import type { TradeRequest } from "./pathofexile-trade";

/**
 * The highest "complexity" the trade site accepts from a player who is not
 * logged in; above it the search is refused. Measured on 2026-12-31.
 */
export const COMPLEXITY_LIMIT = 100;

// Measured the same day: the category costs 35; in each group of filters the
// first value costs 10 and every further one 5. A ticked stat costs 5; in a
// group of stats that is not "and" the first costs 10, and a "count" group 5
// more.
const CATEGORY = 35;
export const FIRST_OF_GROUP = 10;
const FURTHER = 5;

/**
 * What the site will count for a search by category, to fit the search before
 * it is sent. The name of a unique item is not counted (not measured), so the
 * number is too low there. Too low costs one refused request, which
 * `requestTradeResultList` sends again; too high sends the search without the
 * grouping by seller, or leaves a row unticked, without need.
 */
export function estimateComplexity(body: TradeRequest): number {
  let total = 0;
  for (const group of Object.values(body.query.filters ?? {})) {
    let next = FIRST_OF_GROUP;
    for (const [name, value] of Object.entries(group?.filters ?? {})) {
      if (value == null) continue;
      total += name === "category" ? CATEGORY : next;
      next = FURTHER;
    }
  }
  // a saved search may be older than a field of the request
  for (const group of body.query.stats ?? []) {
    const ticked = (group.filters ?? []).filter((stat) => !stat.disabled);
    if (!ticked.length) continue;
    total += FURTHER * ticked.length;
    if (group.type !== "and") total += FIRST_OF_GROUP - FURTHER;
    if (group.type === "count") total += FURTHER;
  }
  return total;
}
