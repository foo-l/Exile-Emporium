import type { ItemRarity } from "@/parser/ParsedItem";
import type { DivineRates } from "@/web/currency-rates/rows";
import {
  FilterTag,
  type StatFilter,
} from "@/web/price-check/filters/interfaces";
import type {
  PricingResult,
  SearchResult,
  createTradeRequest,
} from "@/web/price-check/trade/pathofexile-trade";
import {
  type CurrencyWorth,
  summarizeListings,
} from "@/web/price-check/trade/listing-summary";

export const SAVED_SEARCHES_MAX = 30;
const CHECKS_KEPT = 2;
export const FOLDER_NAME_MAX = 30;
/** 30 searches with their trade requests are far below this */
const IMPORT_TEXT_MAX = 1_000_000;
// The league is put into the request's address: nothing that could lead elsewhere on the site
const LEAGUE_NAME = /^(?!\.{1,2}$)[^/\\?#%\p{Cc}]+$/u;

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
  folder?: string;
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

/** A folder name as kept, or none. */
export function folderName(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, FOLDER_NAME_MAX).trim() || undefined;
}

function inFolder(entry: SavedSearch, value: unknown): SavedSearch {
  const result = { ...entry, folder: folderName(value) };
  if (result.folder === undefined) delete result.folder;
  return result;
}

export function withFolder(
  list: SavedSearch[],
  time: number,
  folder: string,
): SavedSearch[] {
  return list.map((s) => (s.time === time ? inFolder(s, folder) : s));
}

export function folderNames(list: readonly SavedSearch[]): string[] {
  return [...new Set(list.flatMap((s) => s.folder ?? []))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** The rows in the order shown: no folder first, then folder by folder. */
export function shownSearches(
  list: readonly SavedSearch[],
  league: string | undefined,
  allLeagues: boolean,
): SavedSearch[] {
  return list
    .filter((s) => allLeagues || !league || s.league === league)
    .sort((a, b) => (a.folder ?? "").localeCompare(b.folder ?? ""));
}

/** The searches of an exported text added to `list`; null when the text holds none. */
export function importSearches(
  list: readonly SavedSearch[],
  text: string,
): { list: SavedSearch[]; added: number; left: number } | null {
  if (text.length > IMPORT_TEXT_MAX) return null;
  let entries: SavedSearch[];
  try {
    entries = validSavedSearches(JSON.parse(text));
  } catch {
    return null;
  }
  if (!entries.length) return null;

  let result = [...list];
  let left = 0;
  for (const entry of entries) {
    if (isSaved(result, entry.request, entry.league)) continue;
    if (result.length >= SAVED_SEARCHES_MAX) {
      left++;
      continue;
    }
    // `time` is also the row's key
    let { time } = entry;
    if (result.some((s) => s.time === time)) {
      time = 0;
      while (result.some((s) => s.time === time)) time++;
    }
    result = [...result, { ...entry, time }];
  }
  return { list: result, added: result.length - list.length, left };
}

export function checkFrom(
  search: SearchResult,
  results: PricingResult[],
  rates: DivineRates,
  time: number,
  worthOf?: CurrencyWorth,
): SearchCheck {
  // one fetch page: each listing is its own group
  const summary = summarizeListings(
    results.map((r) => ({ ...r, listedTimes: 1 })),
    rates,
    worthOf,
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

/** The price before the last check, when both checks found one. */
export function previousPrice(
  checks: readonly SearchCheck[],
): { price: SearchPrice; changed: boolean } | null {
  const [now, before] = checks.map((c) => c.price);
  if (!now || !before) return null;
  return {
    price: before,
    changed: now.amount !== before.amount || now.currency !== before.currency,
  };
}

const isSet = (v: number | "" | undefined): v is number =>
  typeof v === "number";

/** The searched stats, each with its minimum (else maximum, else option) in place of #. */
export function shortStats(stats: readonly StatFilter[]): string[] {
  return stats
    .filter((s) => !s.disabled && s.tag !== FilterTag.Not)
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

// a trade request is some six levels deep; one far deeper could not be saved or compared
const REQUEST_DEPTH = 12;

function nestedWithin(value: unknown, depth: number): boolean {
  if (typeof value !== "object" || value === null) return true;
  return (
    depth > 0 && Object.values(value).every((v) => nestedWithin(v, depth - 1))
  );
}

/** A list edited by hand in config.json: unusable entries and checks go; at most SAVED_SEARCHES_MAX. */
export function validSavedSearches(value: unknown): SavedSearch[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (e): e is SavedSearch =>
        Number.isFinite(e?.time) &&
        typeof e.league === "string" &&
        LEAGUE_NAME.test(e.league) &&
        typeof e.name === "string" &&
        typeof e.request === "object" &&
        e.request !== null &&
        nestedWithin(e.request, REQUEST_DEPTH),
    )
    .map((e) => ({
      ...inFolder(e, e.folder),
      stats: Array.isArray(e.stats)
        ? e.stats.filter((s): s is string => typeof s === "string")
        : [],
      checks: Array.isArray(e.checks)
        ? e.checks.filter(isCheck).slice(0, CHECKS_KEPT)
        : [],
    }))
    .slice(0, SAVED_SEARCHES_MAX);
}
