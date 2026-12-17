import type { ItemRarity } from "@/parser/ParsedItem";
import type { DivineRates } from "@/web/currency-rates/rows";
import type { StatFilter } from "@/web/price-check/filters/interfaces";
import type {
  PricingResult,
  SearchResult,
  createTradeRequest,
} from "@/web/price-check/trade/pathofexile-trade";
import { summarizeListings } from "@/web/price-check/trade/listing-summary";

export const SAVED_SEARCHES_MAX = 30;
const CHECKS_KEPT = 2;

export type TradeRequest = ReturnType<typeof createTradeRequest>;

export interface SearchPrice {
  amount: number;
  currency: string;
}

/** What one click on "Check price" found. `typical` false: the cheapest listing that is not your own. */
export interface SearchCheck {
  time: number;
  total: number;
  inexact: boolean;
  price: SearchPrice | null;
  typical: boolean;
}

/** A trade search as sent, without seller or account names. */
export interface SavedSearch {
  /** when it was saved; also its key */
  time: number;
  league: string;
  request: TradeRequest;
  name: string;
  rarity?: ItemRarity;
  stats: string[];
  /** newest first */
  checks: SearchCheck[];
}

const sameRequest = (a: TradeRequest, b: TradeRequest) =>
  JSON.stringify(a) === JSON.stringify(b);

export function isSaved(
  list: readonly SavedSearch[],
  request: TradeRequest,
  league: string,
): boolean {
  return list.some(
    (s) => s.league === league && sameRequest(s.request, request),
  );
}

/** The same search is removed; a new one goes first, or "full" when there is no room. */
export function toggleSaved(
  list: SavedSearch[],
  entry: SavedSearch,
): SavedSearch[] | "full" {
  if (isSaved(list, entry.request, entry.league)) {
    return list.filter(
      (s) =>
        s.league !== entry.league || !sameRequest(s.request, entry.request),
    );
  }
  if (list.length >= SAVED_SEARCHES_MAX) return "full";
  return [entry, ...list];
}

export function withCheck(
  list: SavedSearch[],
  time: number,
  check: SearchCheck,
): SavedSearch[] {
  return list.map((s) =>
    s.time === time
      ? { ...s, checks: [check, ...s.checks].slice(0, CHECKS_KEPT) }
      : s,
  );
}

export function checkFrom(
  search: SearchResult,
  results: PricingResult[],
  rates: DivineRates,
  time: number,
): SearchCheck {
  // one fetch page: each listing is its own group
  const summary = summarizeListings(
    results.map((r) => ({ ...r, listedTimes: 1 })),
    rates,
  );
  const listing =
    summary?.typical ??
    results.find((r) => !r.isMine && !r.gone && r.priceAmount > 0);
  return {
    time,
    total: search.total,
    inexact: search.inexact === true,
    price: listing
      ? { amount: listing.priceAmount, currency: listing.priceCurrency }
      : null,
    typical: summary !== null,
  };
}

/** The last two prices, when both checks found one. */
export function priceChange(
  checks: readonly SearchCheck[],
): { changed: false } | { changed: true; text: string } | null {
  const [now, before] = checks.map((c) => c.price);
  if (!now || !before) return null;
  if (now.amount === before.amount && now.currency === before.currency) {
    return { changed: false };
  }
  const from =
    now.currency === before.currency
      ? `${before.amount}`
      : `${before.amount} ${before.currency}`;
  return { changed: true, text: `${from} → ${now.amount} ${now.currency}` };
}

const isSet = (v: number | "" | undefined): v is number =>
  typeof v === "number";

/** The searched stats, each with its minimum (else maximum, else option) in place of #. */
export function shortStats(stats: readonly StatFilter[]): string[] {
  return stats
    .filter((s) => !s.disabled)
    .map((s) => {
      const value = isSet(s.roll?.min)
        ? s.roll.min
        : isSet(s.roll?.max)
          ? s.roll.max
          : s.option?.value;
      return value === undefined ? s.text : s.text.replace("#", `${value}`);
    });
}

const isPrice = (p: unknown): p is SearchPrice | null =>
  p === null ||
  (typeof (p as SearchPrice)?.amount === "number" &&
    typeof (p as SearchPrice).currency === "string");

function isCheck(c: unknown): c is SearchCheck {
  const check = c as SearchCheck | null;
  return (
    typeof check?.time === "number" &&
    typeof check.total === "number" &&
    isPrice(check.price)
  );
}

/** A list edited by hand in config.json: unusable entries and checks go; at most SAVED_SEARCHES_MAX. */
export function validSavedSearches(value: unknown): SavedSearch[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (e): e is SavedSearch =>
        typeof e?.time === "number" &&
        typeof e.league === "string" &&
        typeof e.name === "string" &&
        typeof e.request === "object" &&
        e.request !== null,
    )
    .map((e) => ({
      ...e,
      stats: Array.isArray(e.stats)
        ? e.stats.filter((s): s is string => typeof s === "string")
        : [],
      checks: Array.isArray(e.checks)
        ? e.checks.filter(isCheck).slice(0, CHECKS_KEPT)
        : [],
    }))
    .slice(0, SAVED_SEARCHES_MAX);
}
