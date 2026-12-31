import { describe, expect, it, vi } from "vitest";
import {
  cheapestFirst,
  isInexact,
  lowestWorth,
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

const request = (price?: { max?: number; option?: string }): TradeRequest =>
  ({
    query: {
      status: { option: "securable" },
      stats: [{ type: "and", filters: [] }],
      filters: price ? { trade_filters: { filters: { price } } } : {},
    },
    sort: { price: "asc" },
  }) as TradeRequest;

const ceilingOf = (sent: TradeRequest) =>
  sent.query.filters.trade_filters?.filters.price?.max;

describe("isInexact", () => {
  it("is the site's own mark, or a total the site counts no further", () => {
    expect(isInexact({ total: 12_730 })).toBe(false);
    expect(isInexact({ total: 100_000 })).toBe(true);
    expect(isInexact({ total: 5, inexact: true })).toBe(true);
  });
});

describe("cheapestFirst", () => {
  it("searches under the price of the first listing and puts the whole sorted result first", async () => {
    const capped: SearchResult = { id: "cap", result: ids("c", 3), total: 3 };
    const search = vi.fn(async (_sent: TradeRequest) => capped);
    const asked = request();

    const result = await cheapestFirst(asked, INEXACT, 0.4, search);

    expect(search).toHaveBeenCalledTimes(1);
    expect(ceilingOf(search.mock.calls[0][0])).toBe(0.4);
    // the request of the caller is not changed
    expect(ceilingOf(asked)).toBeUndefined();
    expect(result).toEqual({
      id: "cap",
      // the sorted listings, then the ones the site gave before
      result: [...ids("c", 3), ...ids("a", 50)],
      // the count of the player's own search
      total: 100_000,
      inexact: true,
      cheapestFound: true,
    });
  });

  it("leaves out of the rest what the sorted result already has", async () => {
    const search = async (_sent: TradeRequest): Promise<SearchResult> => ({
      id: "cap",
      result: ["a3", "c0", "a0"],
      total: 3,
    });

    const result = await cheapestFirst(request(), INEXACT, 1, search);

    expect(result.result.slice(0, 5)).toEqual(["a3", "c0", "a0", "a1", "a2"]);
    expect(result.result).toHaveLength(51);
  });

  it("halves the ceiling while the site still cannot sort the result, three searches at most", async () => {
    const search = vi.fn(async (sent: TradeRequest): Promise<SearchResult> => ({
      id: `cap-${ceilingOf(sent)}`,
      result: ids("c", 50),
      total: 100_000,
      inexact: true,
    }));

    const result = await cheapestFirst(request(), INEXACT, 1, search);

    expect(search.mock.calls.map(([sent]) => ceilingOf(sent))).toEqual([
      1, 0.5, 0.25,
    ]);
    // the lowest ceiling is the best that was found, and is still marked
    expect(result.id).toBe("cap-0.25");
    expect(result.cheapestFound).toBeUndefined();
    expect(isInexact(result)).toBe(true);
  });

  it("stops at the first ceiling the site can sort", async () => {
    const answers: SearchResult[] = [
      { id: "one", result: ids("x", 50), total: 100_000, inexact: true },
      { id: "half", result: ids("c", 50), total: 4_141 },
    ];
    const search = vi.fn(async (_sent: TradeRequest) => answers.shift()!);

    const result = await cheapestFirst(request(), INEXACT, 1, search);

    expect(search).toHaveBeenCalledTimes(2);
    expect(result.id).toBe("half");
    expect(result.cheapestFound).toBe(true);
  });

  it("keeps the site's answer when nothing is listed under the ceiling", async () => {
    const search = vi.fn(
      async (_sent: TradeRequest): Promise<SearchResult> => ({
        id: "cap",
        result: [],
        total: 0,
      }),
    );

    expect(await cheapestFirst(request(), INEXACT, 0.4, search)).toBe(INEXACT);
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("keeps the last result with listings when a lower ceiling has none", async () => {
    const answers: SearchResult[] = [
      { id: "one", result: ids("x", 50), total: 100_000, inexact: true },
      { id: "half", result: [], total: 0 },
    ];
    const search = vi.fn(async (_sent: TradeRequest) => answers.shift()!);

    const result = await cheapestFirst(request(), INEXACT, 1, search);

    expect(result.id).toBe("one");
    expect(result.cheapestFound).toBeUndefined();
  });

  it("keeps the site's answer when the second search fails, for example at the rate limit", async () => {
    const search = vi.fn(async (_sent: TradeRequest) => {
      throw new Error("rate limit");
    });

    expect(await cheapestFirst(request(), INEXACT, 0.4, search)).toBe(INEXACT);
  });

  it("never goes above the player's own price limit, and keeps their currency", async () => {
    const search = vi.fn(
      async (_sent: TradeRequest): Promise<SearchResult> => ({
        id: "cap",
        result: ["c0"],
        total: 1,
      }),
    );

    await cheapestFirst(
      request({ max: 2, option: "chaos" }),
      INEXACT,
      30,
      search,
    );

    expect(
      search.mock.calls[0][0].query.filters.trade_filters?.filters.price,
    ).toEqual({ max: 2, option: "chaos" });
  });

  it("starts at 1 when the worth of the first listing is not known", async () => {
    const search = vi.fn(
      async (_sent: TradeRequest): Promise<SearchResult> => ({
        id: "cap",
        result: ["c0"],
        total: 1,
      }),
    );

    await cheapestFirst(request(), INEXACT, undefined, search);

    expect(ceilingOf(search.mock.calls[0][0])).toBe(1);
  });

  it("rounds the ceiling up to three digits, so a listing at that worth stays under it", async () => {
    const search = vi.fn(
      async (_sent: TradeRequest): Promise<SearchResult> => ({
        id: "cap",
        result: ["c0"],
        total: 1,
      }),
    );

    await cheapestFirst(request(), INEXACT, 0.33333, search);

    expect(ceilingOf(search.mock.calls[0][0])).toBe(0.334);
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

  it("is undefined when no listing has a known worth", () => {
    expect(lowestWorth([listing(1, "mystery")], worth)).toBeUndefined();
    expect(lowestWorth([], worth)).toBeUndefined();
  });
});
