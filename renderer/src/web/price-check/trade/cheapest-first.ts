import { maxPriceUnit, roundLimit } from "./max-price";
import {
  withoutGrouping,
  type PricingResult,
  type SearchResult,
  type TradeRequest,
} from "./pathofexile-trade";
import type { PriceUnit } from "./price-units";

// the trade site counts no further
export const MAX_EXACT_TOTAL = 100_000;

// each step is one more search of the player's rate limit
const MAX_SEARCHES = 3;

// in the unit of the price limit; a result this large always has listings under it
const UNKNOWN_WORTH = 1;

const PAGE_SIZE = 10;

// the rows a price check shows before "more" is asked for
const ROWS_SHOWN = 20;

/** A listing's price in the unit of the price limit; undefined when its worth is not known. */
export type WorthIn = (
  unit: PriceUnit,
  amount: number,
  currency: string,
) => number | undefined;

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

/** The price filter of a request. A saved search can be pasted in by hand: its request may have no filters. */
function priceOf(request: TradeRequest) {
  const filters: TradeRequest["query"]["filters"] | undefined =
    request.query.filters;
  return filters?.trade_filters?.filters.price;
}

function underCeiling(request: TradeRequest, ceiling: number): TradeRequest {
  // a saved search's request is part of the reactive config, which
  // structuredClone refuses; a request is sent as JSON anyway
  const capped = JSON.parse(JSON.stringify(request)) as TradeRequest;
  const filters = (capped.query.filters ??= {});
  const trade = (filters.trade_filters ??= { filters: {} });
  trade.filters.price = { ...trade.filters.price, max: ceiling };
  return capped;
}

/**
 * The same search under a price ceiling is small enough for the site to sort
 * whole, so its first listings are the cheapest of all. They come first, then
 * what the site gave before.
 */
export async function cheapestFirst(
  request: TradeRequest,
  found: SearchResult,
  /** the worth of the first listings, in the unit of the price limit */
  start: number | undefined,
  {
    search,
    stopped,
    failed,
  }: Pick<TradeSearchPorts, "search" | "stopped" | "failed">,
): Promise<SearchResult> {
  const limit = priceOf(request)?.max;
  let ceiling = start ?? UNKNOWN_WORTH;
  // at the player's own limit the request would be the one already answered
  if (limit != null && ceiling >= limit) ceiling = limit / 2;
  let best: SearchResult | undefined;

  for (let searches = 0; searches < MAX_SEARCHES; searches += 1) {
    if (stopped?.()) break;
    // rounded up, so a listing at that worth stays under it, but never above the player's limit
    const max = Math.min(roundLimit(ceiling), limit ?? Infinity);
    const body = underCeiling(request, max);
    let capped: SearchResult;
    try {
      capped = await search(body);
    } catch (error) {
      // the rate limit or the network: what the site gave is still shown, with its mark
      failed?.(error);
      break;
    }
    // Nothing under the ceiling. The app's rates are not the site's, so this
    // does not prove that the listings shown are the cheapest: the mark stays.
    if (capped.total === 0) break;
    best = capped;
    if (!isInexact(capped)) break;
    ceiling /= 2;
  }
  if (!best) return found;

  const sorted = new Set(best.result);
  // a few sorted listings say nothing about the rows after them
  const whole = !isInexact(best) && best.result.length >= ROWS_SHOWN;
  return {
    ...best,
    result: [...best.result, ...found.result.filter((id) => !sorted.has(id))],
    // the count of the player's own search, not of the search under the ceiling
    total: found.total,
    inexact: isInexact(found),
    // what was done to the player's own search, not to the one under the ceiling
    ungrouped: found.ungrouped,
    ...(whole ? { cheapestFound: true } : {}),
  };
}

/** The requests a search makes; the price check and a saved search give their own. */
export interface TradeSearchPorts {
  search: (request: TradeRequest) => Promise<SearchResult>;
  listings: (queryId: string, ids: string[]) => Promise<PricingResult[]>;
  /** the site's own answer, before it is corrected */
  found?: (result: SearchResult) => void;
  /** a search nobody waits for any more sends nothing further */
  stopped?: () => boolean;
  /** a search under a ceiling could not be made; without it the site's answer is given */
  failed?: (error: unknown) => void;
}

/**
 * One search with its cheapest listings first. For a result the site sorted
 * itself it is one search and nothing more, so the day the site sorts every
 * result this adds nothing. `listings` are the first ones of `search`, when
 * they were already asked for.
 */
export async function searchCheapestFirst(
  request: TradeRequest,
  ports: TradeSearchPorts,
  worthIn: WorthIn,
): Promise<{ search: SearchResult; listings?: PricingResult[] }> {
  const found = await ports.search(request);
  ports.found?.(found);
  const firstIds = found.result.slice(0, PAGE_SIZE);
  if (!isInexact(found) || firstIds.length === 0) return { search: found };

  // the first listings give the price under which the search is sorted whole
  const first = await ports.listings(found.id, firstIds);
  const unit = maxPriceUnit(priceOf(request)?.option ?? null);
  const search = await cheapestFirst(
    // a search the site refused with its seller grouping would be refused again under each ceiling
    (found.ungrouped && withoutGrouping(request)) || request,
    found,
    lowestWorth(first, (amount, currency) => worthIn(unit, amount, currency)),
    ports,
  );
  return search === found ? { search, listings: first } : { search };
}
