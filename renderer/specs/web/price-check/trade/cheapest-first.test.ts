import { describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import {
  cheapestFirst,
  isInexact,
  lowestWorth,
  searchCheapestFirst,
} from "@/web/price-check/trade/cheapest-first";
import type {
  PricingResult,
  SearchResult,
  TradeRequest,
} from "@/web/price-check/trade/pathofexile-trade";

const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}${i}`);

/** What the site answers for 100,000 matches or more. */
const INEXACT: SearchResult = {
  id: "all",
  result: ids("a", 50),
  total: 100_000,
  inexact: true,
};

/** A result the site sorted whole, with as many listings as a price check shows. */
const whole = (id = "cap"): SearchResult => ({
  id,
  result: ids("c", 20),
  total: 20,
});

const request = (price?: { max?: number; option?: string }): TradeRequest =>
  ({
    query: {
      status: { option: "securable" },
      stats: [{ type: "and", filters: [] }],
      filters: price ? { trade_filters: { filters: { price } } } : {},
    },
    sort: { price: "asc" },
  }) as TradeRequest;

const priceOf = (sent: TradeRequest) =>
  sent.query.filters.trade_filters?.filters.price;
const ceilingOf = (sent: TradeRequest) => priceOf(sent)?.max;

/** A search that gives the answers in turn and keeps what was asked. */
function answering(...answers: SearchResult[]) {
  return vi.fn(async (_sent: TradeRequest) => answers.shift()!);
}

describe("isInexact", () => {
  it("is the site's own mark, or a total the site counts no further", () => {
    expect(isInexact({ total: 12_730 })).toBe(false);
    expect(isInexact({ total: 100_000 })).toBe(true);
    expect(isInexact({ total: 5, inexact: true })).toBe(true);
  });
});

describe("cheapestFirst", () => {
  it("searches under the price of the first listing and puts the whole sorted result first", async () => {
    const search = answering(whole());
    const asked = request();

    const result = await cheapestFirst(asked, INEXACT, 0.4, { search });

    expect(search).toHaveBeenCalledTimes(1);
    expect(ceilingOf(search.mock.calls[0][0])).toBe(0.4);
    // the request of the caller is not changed
    expect(ceilingOf(asked)).toBeUndefined();
    expect(result).toEqual({
      id: "cap",
      // the sorted listings, then the ones the site gave before
      result: [...ids("c", 20), ...ids("a", 50)],
      // the count of the player's own search
      total: 100_000,
      inexact: true,
      cheapestFound: true,
    });
  });

  it("leaves out of the rest what the sorted result already has", async () => {
    const search = answering({
      id: "cap",
      result: ["a3", "c0", "a0"],
      total: 3,
    });

    const result = await cheapestFirst(request(), INEXACT, 1, { search });

    expect(result.result.slice(0, 5)).toEqual(["a3", "c0", "a0", "a1", "a2"]);
    expect(result.result).toHaveLength(51);
  });

  it("keeps the mark when only a few listings were sorted: the rows after them can still miss some", async () => {
    const search = answering({ id: "cap", result: ids("c", 19), total: 19 });

    const result = await cheapestFirst(request(), INEXACT, 1, { search });

    expect(result.result.slice(0, 20)).toEqual([...ids("c", 19), "a0"]);
    expect(result.cheapestFound).toBeUndefined();
    expect(isInexact(result)).toBe(true);
  });

  it("halves the ceiling while the site still cannot sort the result, three searches at most", async () => {
    const search = vi.fn(async (sent: TradeRequest): Promise<SearchResult> => ({
      id: `cap-${ceilingOf(sent)}`,
      result: ids("c", 50),
      total: 100_000,
      inexact: true,
    }));

    const result = await cheapestFirst(request(), INEXACT, 1, { search });

    expect(search.mock.calls.map(([sent]) => ceilingOf(sent))).toEqual([
      1, 0.5, 0.25,
    ]);
    // the lowest ceiling is the best that was found, and is still marked
    expect(result.id).toBe("cap-0.25");
    expect(result.cheapestFound).toBeUndefined();
    expect(isInexact(result)).toBe(true);
  });

  it("stops at the first ceiling the site can sort", async () => {
    const search = answering(
      { id: "one", result: ids("x", 50), total: 100_000, inexact: true },
      whole("half"),
    );

    const result = await cheapestFirst(request(), INEXACT, 1, { search });

    expect(search).toHaveBeenCalledTimes(2);
    expect(result.id).toBe("half");
    expect(result.cheapestFound).toBe(true);
  });

  it("keeps the site's answer when nothing is listed under the ceiling", async () => {
    const search = answering({ id: "cap", result: [], total: 0 });

    expect(await cheapestFirst(request(), INEXACT, 0.4, { search })).toBe(
      INEXACT,
    );
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("keeps the last result with listings when a lower ceiling has none", async () => {
    const search = answering(
      { id: "one", result: ids("x", 50), total: 100_000, inexact: true },
      { id: "half", result: [], total: 0 },
    );

    const result = await cheapestFirst(request(), INEXACT, 1, { search });

    expect(result.id).toBe("one");
    expect(result.cheapestFound).toBeUndefined();
  });

  it("keeps the site's answer when the second search fails, for example at the rate limit", async () => {
    const search = vi.fn(async (_sent: TradeRequest): Promise<SearchResult> => {
      throw new Error("rate limit");
    });

    expect(await cheapestFirst(request(), INEXACT, 0.4, { search })).toBe(
      INEXACT,
    );
  });

  it("tells the caller that the search failed, who may refuse the site's answer", async () => {
    const limit = new Error("rate limit");
    const search = vi.fn(async (_sent: TradeRequest): Promise<SearchResult> => {
      throw limit;
    });
    const failed = vi.fn();

    await cheapestFirst(request(), INEXACT, 0.4, { search, failed });
    expect(failed).toHaveBeenCalledWith(limit);

    await expect(
      cheapestFirst(request(), INEXACT, 0.4, {
        search,
        failed: (error) => {
          throw error;
        },
      }),
    ).rejects.toBe(limit);
  });

  it("searches under a ceiling with a request kept in the reactive config, as a saved search's is", async () => {
    const search = answering(whole());
    const kept = reactive(request({ option: "chaos" }));

    const result = await cheapestFirst(kept, INEXACT, 0.4, { search });

    expect(priceOf(search.mock.calls[0][0])).toEqual({
      max: 0.4,
      option: "chaos",
    });
    expect(result.cheapestFound).toBe(true);
    expect(ceilingOf(kept)).toBeUndefined();
  });

  it("sends nothing once nobody waits for the search", async () => {
    const search = answering(whole());

    const result = await cheapestFirst(request(), INEXACT, 0.4, {
      search,
      stopped: () => true,
    });

    expect(search).not.toHaveBeenCalled();
    expect(result).toBe(INEXACT);
  });

  it("stays under the player's own price limit, in their currency, and does not repeat their search", async () => {
    const search = answering(whole());

    await cheapestFirst(request({ max: 2, option: "chaos" }), INEXACT, 30, {
      search,
    });

    // at the limit itself the request would be the one already answered
    expect(priceOf(search.mock.calls[0][0])).toEqual({
      max: 1,
      option: "chaos",
    });
  });

  it("does not round the ceiling above the player's limit", async () => {
    const search = answering(whole());

    await cheapestFirst(request({ max: 1234 }), INEXACT, 1233.7, { search });

    expect(ceilingOf(search.mock.calls[0][0])).toBe(1234);
  });

  it("starts at 1 when the worth of the first listing is not known", async () => {
    const search = answering(whole());

    await cheapestFirst(request(), INEXACT, undefined, { search });

    expect(ceilingOf(search.mock.calls[0][0])).toBe(1);
  });

  it("rounds the ceiling up to three digits, so a listing at that worth stays under it", async () => {
    const search = answering(whole());

    await cheapestFirst(request(), INEXACT, 0.33349, { search });

    expect(ceilingOf(search.mock.calls[0][0])).toBe(0.334);
  });
  it("searches under a ceiling with a request that has no filters, as a search pasted in by hand can be", async () => {
    const search = answering(INEXACT, whole());
    const bare = {
      query: { name: "Adonia's Ego" },
      sort: { price: "asc" },
    } as unknown as TradeRequest;

    const answer = await searchCheapestFirst(
      bare,
      { search, listings: async () => [] },
      () => undefined,
    );

    expect(ceilingOf(search.mock.calls[1][0])).toBe(1);
    expect(answer.search.cheapestFound).toBe(true);
  });
});

describe("lowestWorth", () => {
  const listing = (priceAmount: number, priceCurrency: string) =>
    ({ priceAmount, priceCurrency }) as PricingResult;
  const worth = (amount: number, currency: string) =>
    currency === "exalted"
      ? amount
      : currency === "regal"
        ? amount * 0.3
        : undefined;

  it("is the lowest known worth among the listings", () => {
    expect(
      lowestWorth(
        [listing(1, "mystery"), listing(2, "regal"), listing(1, "exalted")],
        worth,
      ),
    ).toBeCloseTo(0.6);
  });

  it("is undefined when no listing has a known worth, or a price of nothing", () => {
    expect(lowestWorth([listing(1, "mystery")], worth)).toBeUndefined();
    expect(lowestWorth([listing(0, "exalted")], worth)).toBeUndefined();
    expect(lowestWorth([], worth)).toBeUndefined();
  });
});

describe("searchCheapestFirst", () => {
  const priced = (id: string) =>
    ({ id, priceAmount: 1, priceCurrency: "regal" }) as PricingResult;
  const listings = vi.fn(async (_queryId: string, wanted: string[]) =>
    wanted.map(priced),
  );
  const worthIn = vi.fn((_unit: string, amount: number) => amount * 0.3);

  it("is one search and nothing more for a result the site sorted itself", async () => {
    const exact: SearchResult = { id: "q", result: ids("r", 30), total: 30 };
    const search = answering(exact);
    listings.mockClear();

    const answer = await searchCheapestFirst(
      request(),
      { search, listings },
      worthIn,
    );

    expect(answer).toEqual({ search: exact });
    expect(search).toHaveBeenCalledTimes(1);
    expect(listings).not.toHaveBeenCalled();
  });

  it("asks for the first listings of an inexact result and searches under their worth", async () => {
    const search = answering(INEXACT, whole());
    const found = vi.fn();
    listings.mockClear();

    const answer = await searchCheapestFirst(
      request(),
      { search, listings, found },
      worthIn,
    );

    expect(found).toHaveBeenCalledWith(INEXACT);
    expect(listings).toHaveBeenCalledWith("all", ids("a", 10));
    // without a currency the site counts the limit in Exalted Orbs
    expect(worthIn).toHaveBeenCalledWith("ex", 1, "regal");
    expect(ceilingOf(search.mock.calls[1][0])).toBe(0.3);
    expect(answer.search.id).toBe("cap");
    // the first listings of the other search are not the ones of this result
    expect(answer.listings).toBeUndefined();
  });

  it("hands back the first listings when the site's answer is kept", async () => {
    const search = answering(INEXACT, { id: "cap", result: [], total: 0 });

    const answer = await searchCheapestFirst(
      request(),
      { search, listings },
      worthIn,
    );

    expect(answer.search).toBe(INEXACT);
    expect(answer.listings?.map((listing) => listing.id)).toEqual(ids("a", 10));
  });

  it("takes the unit of the worth from the currency of the request", async () => {
    const search = answering(INEXACT, whole());
    worthIn.mockClear();

    await searchCheapestFirst(
      request({ option: "divine" }),
      { search, listings },
      worthIn,
    );

    expect(worthIn).toHaveBeenCalledWith("div", 1, "regal");
  });

  it("searches under the ceiling without the seller grouping when the site refused the search with it", async () => {
    const grouped = request({ max: 9 });
    grouped.query.filters.trade_filters!.filters.collapse = { option: "true" };
    const search = answering({ ...INEXACT, ungrouped: true }, whole());

    const answer = await searchCheapestFirst(
      grouped,
      { search, listings },
      worthIn,
    );

    expect(
      search.mock.calls[1][0].query.filters.trade_filters?.filters,
    ).toEqual({ price: { max: 0.3 } });
    expect(answer.search.ungrouped).toBe(true);
  });

  it("does not say the player's search was too complex when only the one under the ceiling was", async () => {
    const search = answering(INEXACT, { ...whole(), ungrouped: true });

    const answer = await searchCheapestFirst(
      request(),
      { search, listings },
      worthIn,
    );

    expect(answer.search.id).toBe("cap");
    expect(answer.search.ungrouped).toBeUndefined();
  });
});
