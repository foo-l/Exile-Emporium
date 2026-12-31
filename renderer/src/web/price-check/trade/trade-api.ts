import { ParsedItem } from "@/parser";
import { AppConfig } from "@/web/Config";
import { shallowRef, computed, shallowReactive } from "vue";
import { ItemFilters, StatFilter } from "../filters/interfaces";
import {
  SearchResult,
  PricingResult,
  createTradeRequest,
  requestTradeResultList,
  requestResults,
} from "@/web/price-check/trade/pathofexile-trade";
import { snapshotSearchedStats, SearchedStat } from "./listing-comparison";
import { RateLimitWaitError } from "./RateLimitWaitError";
import { TradeSiteError } from "./TradeSiteError";
import { MAX_COMPLEXITY_SEEN } from "./common";
import { cheapestFirst, isInexact, lowestWorth } from "./cheapest-first";
import { maxPriceUnit } from "./max-price";
import type { PriceUnit } from "./price-units";

const API_FETCH_LIMIT = 100;
const PAGE_SIZE = 10;
const MIN_NOT_GROUPED = 7;
const MIN_GROUPED = 10;

/** A listing's price in the unit of the price limit; undefined when its worth is not known. */
export type WorthIn = (
  unit: PriceUnit,
  amount: number,
  currency: string,
) => number | undefined;

export function useTradeApi(worthIn: WorthIn = () => undefined) {
  let searchId = 0;
  let controller = new AbortController();
  const error = shallowRef<string | null>(null);
  const rateLimitWait = shallowRef<RateLimitWaitError | null>(null);
  const siteError = shallowRef<TradeSiteError | null>(null);
  const searchResult = shallowRef<SearchResult | null>(null);
  const fetchResults = shallowRef<PricingResult[]>([]);
  /** listings asked for so far; 0 until the first pages have arrived */
  const loaded = shallowRef(0);
  const loadingMore = shallowRef(false);
  const moreError = shallowRef<Error | null>(null);

  /** how many listings the next page has; 0 when there are none or a search runs */
  const moreCount = computed(() => {
    const total = Math.min(
      searchResult.value?.result.length ?? 0,
      API_FETCH_LIMIT,
    );
    return loaded.value > 0
      ? Math.min(Math.max(total - loaded.value, 0), PAGE_SIZE)
      : 0;
  });
  // what the shown listings were searched with: later edits do not change it
  const searchedStats = shallowRef<SearchedStat[]>([]);
  let searchedFresh = false;

  const groupedResults = computed(() => {
    const out: Array<PricingResult & { listedTimes: number }> = [];
    for (const result of fetchResults.value) {
      if (result == null) break;
      if (out.length === 0) {
        out.push({ listedTimes: 1, ...result });
        continue;
      }
      const existingRes = out.find(
        (added, idx) =>
          (added.accountName === result.accountName &&
            added.priceCurrency === result.priceCurrency &&
            added.priceAmount === result.priceAmount) ||
          (added.accountName === result.accountName && out.length - idx <= 2), // last or prev
      );
      if (existingRes) {
        if (existingRes.stackSize) {
          existingRes.stackSize += result.stackSize!;
        } else {
          existingRes.listedTimes += 1;
        }
      } else {
        out.push({ listedTimes: 1, ...result });
      }
    }
    return out;
  });

  async function search(
    filters: ItemFilters,
    stats: StatFilter[],
    item: ParsedItem,
    // the player asked for the listings of now, not the answer of minutes ago
    fresh = false,
  ) {
    searchId += 1;
    const _searchId = searchId;
    // a replaced search that is still waiting in the limiter sends nothing
    controller.abort();
    controller = new AbortController();
    const { signal } = controller;
    const pageOpts = { accountName: AppConfig().accountName, signal, fresh };
    try {
      error.value = null;
      rateLimitWait.value = null;
      siteError.value = null;
      searchResult.value = null;
      loaded.value = 0;
      loadingMore.value = false;
      moreError.value = null;
      searchedStats.value = snapshotSearchedStats(stats);
      searchedFresh = fresh;
      const _fetchResults: PricingResult[] = shallowReactive([]);
      fetchResults.value = _fetchResults;

      const request = createTradeRequest(filters, stats, item);
      const searchTrade = (body: typeof request) =>
        requestTradeResultList(body, filters.trade.league, signal, fresh);
      const found = await searchTrade(request);
      if (_searchId !== searchId) {
        return;
      }
      // The site sorts a very large result only in part. Its first listings
      // give the price under which the same search is small enough to be
      // sorted whole; they stay the first page when nothing is cheaper.
      const firstIds = found.result.slice(0, PAGE_SIZE);
      let firstListings: PricingResult[] | undefined;
      let _searchResult = found;
      if (isInexact(found) && firstIds.length > 0) {
        firstListings = await requestResults(found.id, firstIds, pageOpts);
        if (_searchId !== searchId) return;
        const unit = maxPriceUnit(filters.trade.currency);
        _searchResult = await cheapestFirst(
          request,
          found,
          lowestWorth(firstListings, (amount, currency) =>
            worthIn(unit, amount, currency),
          ),
          searchTrade,
        );
        if (_searchId !== searchId) return;
      }
      const sorted = _searchResult;
      searchResult.value = sorted;

      MAX_COMPLEXITY_SEEN.value = Math.max(
        MAX_COMPLEXITY_SEEN.value,
        sorted.complexity ?? 0,
      );

      // first two req are parallel, then sequential on demand
      {
        const r1 =
          sorted.result.length > 0
            ? (sorted === found && firstListings
                ? // already asked for above
                  Promise.resolve(firstListings)
                : requestResults(
                    sorted.id,
                    sorted.result.slice(0, 10),
                    pageOpts,
                  )
              ).then((results) => {
                _fetchResults.push(...results);
              })
            : Promise.resolve();
        const r2 =
          sorted.result.length > 10
            ? requestResults(
                sorted.id,
                sorted.result.slice(10, 20),
                pageOpts,
              ).then(async (results) => {
                await r1.then(() => {
                  _fetchResults.push(...results);
                });
              })
            : Promise.resolve();
        await Promise.all([r1, r2]);
      }

      let fetched = 20;
      async function fetchMore(): Promise<void> {
        if (_searchId !== searchId) return;
        const totalGrouped = groupedResults.value.length;
        const totalNotGrouped = groupedResults.value.reduce(
          (len, res) => (res.listedTimes <= 2 ? len + 1 : len),
          0,
        );
        if (
          (totalNotGrouped < MIN_NOT_GROUPED || totalGrouped < MIN_GROUPED) &&
          fetched < sorted.result.length &&
          fetched < API_FETCH_LIMIT
        ) {
          await requestResults(
            sorted.id,
            sorted.result.slice(fetched, fetched + 10),
            pageOpts,
          ).then((results) => {
            _fetchResults.push(...results);
          });
          fetched += 10;
          await fetchMore();
        }
      }
      await fetchMore();
      if (_searchId === searchId) loaded.value = fetched;
    } catch (err) {
      if (_searchId === searchId) {
        error.value = (err as Error).message;
        if (err instanceof RateLimitWaitError) rateLimitWait.value = err;
        if (err instanceof TradeSiteError) siteError.value = err;
      }
    }
  }

  /** Loads the next page: one request per call, and the listings shown stay if it fails. */
  async function showMore() {
    if (moreCount.value === 0 || loadingMore.value) return;
    const _searchId = searchId;
    const start = loaded.value;
    const { id, result } = searchResult.value!;
    loadingMore.value = true;
    moreError.value = null;
    try {
      const results = await requestResults(
        id,
        result.slice(start, start + PAGE_SIZE),
        {
          accountName: AppConfig().accountName,
          signal: controller.signal,
          // after "Search again" the stored listings are not what was asked for
          fresh: searchedFresh,
        },
      );
      if (_searchId !== searchId) return;
      fetchResults.value.push(...results);
      loaded.value = start + PAGE_SIZE;
    } catch (err) {
      if (_searchId === searchId) moreError.value = err as Error;
    } finally {
      if (_searchId === searchId) loadingMore.value = false;
    }
  }

  /** The search and its first listings, as one "Check price" of a saved search loads them. */
  function firstPage() {
    return loaded.value > 0
      ? {
          search: searchResult.value!,
          results: fetchResults.value.slice(0, PAGE_SIZE),
        }
      : null;
  }

  return {
    error,
    rateLimitWait,
    siteError,
    searchResult,
    groupedResults,
    moreCount,
    loadingMore,
    moreError,
    searchedStats,
    firstPage,
    search,
    showMore,
  };
}
