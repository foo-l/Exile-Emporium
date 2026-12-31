import { roundLimit } from "./max-price";
import type {
  PricingResult,
  SearchResult,
  TradeRequest,
} from "./pathofexile-trade";

// the trade site counts no further
export const MAX_EXACT_TOTAL = 100_000;

// each step is one more search of the player's rate limit
const MAX_SEARCHES = 3;

// in the unit of the price limit; a result this large always has listings under it
const UNKNOWN_WORTH = 1;

/**
 * The site sorts a result of 100,000 matches or more only in part: cheaper
 * listings can be missing from its top (seen on 2026-12-31: rings at 1
 * transmute were missing above rings at 1 regal).
 */
export function isInexact(
  result: Pick<SearchResult, "inexact" | "total">,
): boolean {
  return result.inexact === true || result.total >= MAX_EXACT_TOTAL;
}

/** The lowest worth among the listings, in the unit `worthOf` answers in. */
export function lowestWorth(
  listings: readonly PricingResult[],
  worthOf: (amount: number, currency: string) => number | undefined,
): number | undefined {
  const known = listings
    .map((listing) => worthOf(listing.priceAmount, listing.priceCurrency))
    .filter((worth): worth is number => worth != null && worth > 0);
  return known.length ? Math.min(...known) : undefined;
}

function underCeiling(request: TradeRequest, ceiling: number): TradeRequest {
  const capped = structuredClone(request);
  const trade = (capped.query.filters.trade_filters ??= { filters: {} });
  trade.filters.price = { ...trade.filters.price, max: ceiling };
  return capped;
}

/**
 * The same search under a price ceiling is small enough for the site to sort
 * whole, so its first listings are the cheapest of all. They come first, then
 * what the site gave before. Nothing here runs once the site sorts a result
 * itself: only an inexact one is searched again.
 */
export async function cheapestFirst(
  request: TradeRequest,
  found: SearchResult,
  /** the worth of the first listings, in the unit of the price limit */
  start: number | undefined,
  search: (request: TradeRequest) => Promise<SearchResult>,
): Promise<SearchResult> {
  const limit = request.query.filters.trade_filters?.filters.price?.max;
  let ceiling = Math.min(start ?? UNKNOWN_WORTH, limit ?? Infinity);
  let best: SearchResult | undefined;

  for (let searches = 0; searches < MAX_SEARCHES; searches += 1) {
    let capped: SearchResult;
    try {
      capped = await search(underCeiling(request, roundLimit(ceiling)));
    } catch {
      // the rate limit or the network: what the site gave is still shown, with its mark
      break;
    }
    // nothing at or under the ceiling: the listings above it are the cheapest there are
    if (capped.total === 0) break;
    best = capped;
    if (!isInexact(capped)) break;
    ceiling /= 2;
  }
  if (!best) return found;

  const sorted = new Set(best.result);
  const whole = !isInexact(best);
  return {
    ...best,
    result: [...best.result, ...found.result.filter((id) => !sorted.has(id))],
    // the count of the player's own search, not of the search under the ceiling
    total: found.total,
    inexact: isInexact(found),
    ...(whole ? { cheapestFound: true } : {}),
  };
}
