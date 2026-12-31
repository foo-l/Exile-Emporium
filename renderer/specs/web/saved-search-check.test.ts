import { beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import {
  requestResults,
  requestTradeResultList,
  type PricingResult,
  type SearchResult,
} from "@/web/price-check/trade/pathofexile-trade";
import { checkSavedSearch } from "@/web/saved-searches/check";
import type {
  SavedSearch,
  TradeRequest,
} from "@/web/saved-searches/saved-search";
import { defaultConfigMock } from "@specs/vitest.setup";

vi.mock("@/web/price-check/trade/pathofexile-trade", () => ({
  requestTradeResultList: vi.fn(),
  requestResults: vi.fn(),
}));

vi.mock("@/web/background/Prices", () => ({
  usePoeninja: () => ({
    divineRates: { value: { exalted: 300, chaos: 60 } },
    // the price data gives a currency's worth in Divine Orbs
    findPriceByQuery: () => ({ primaryValue: 0.001 }),
  }),
}));

const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}${i}`);

// a saved search is part of the app's config, which is reactive
const entry = reactive({
  league: "Standard",
  request: {
    query: { stats: [], filters: {} },
    sort: { price: "asc" },
  } as unknown as TradeRequest,
}) as SavedSearch;

const priced = (id: string, priceAmount: number, priceCurrency: string) =>
  ({
    id,
    priceAmount,
    priceCurrency,
    accountName: id,
    isMine: false,
  }) as PricingResult;

const ceilings = () =>
  vi
    .mocked(requestTradeResultList)
    .mock.calls.map(
      ([sent]) => sent.query.filters.trade_filters?.filters.price?.max,
    );

describe("checkSavedSearch", () => {
  beforeEach(() => {
    defaultConfigMock();
    vi.resetAllMocks();
  });

  it("is one search and its first page, never from the cache", async () => {
    vi.mocked(requestTradeResultList).mockResolvedValue({
      id: "q",
      result: ids("r", 30),
      total: 30,
    });
    vi.mocked(requestResults).mockImplementation(async (_, wanted) =>
      wanted.map((id) => priced(id, 2, "exalted")),
    );

    const check = await checkSavedSearch(entry);

    expect(vi.mocked(requestTradeResultList).mock.calls).toEqual([
      [entry.request, "Standard", undefined, true],
    ]);
    expect(vi.mocked(requestResults).mock.calls).toEqual([
      ["q", ids("r", 10), expect.objectContaining({ fresh: true })],
    ]);
    expect(check).toMatchObject({
      total: 30,
      inexact: false,
      price: { amount: 2, currency: "exalted" },
    });
  });

  it("gives the price of the cheapest listings for a result the site sorted only in part, as the price check does", async () => {
    const inexact: SearchResult = {
      id: "all",
      result: ids("a", 50),
      total: 100_000,
      inexact: true,
    };
    vi.mocked(requestTradeResultList)
      .mockResolvedValueOnce(inexact)
      .mockResolvedValueOnce({ id: "cap", result: ids("c", 20), total: 20 });
    vi.mocked(requestResults).mockImplementation(async (queryId, wanted) =>
      wanted.map((id) =>
        queryId === "all" ? priced(id, 1, "regal") : priced(id, 1, "transmute"),
      ),
    );

    const check = await checkSavedSearch(entry);

    // 1 regal is 0.001 divine, 0.3 exalted
    expect(ceilings()).toEqual([undefined, 0.3]);
    expect(vi.mocked(requestResults).mock.calls.map(([id]) => id)).toEqual([
      "all",
      "cap",
    ]);
    expect(check).toMatchObject({
      total: 100_000,
      inexact: true,
      price: { amount: 1, currency: "transmute" },
    });
  });
  it("gives no price when the search under the ceiling could not be made: it would not compare with the last one", async () => {
    vi.mocked(requestTradeResultList)
      .mockResolvedValueOnce({
        id: "all",
        result: ids("a", 50),
        total: 100_000,
        inexact: true,
      })
      .mockRejectedValueOnce(new Error("Search limit reached"));
    vi.mocked(requestResults).mockImplementation(async (_, wanted) =>
      wanted.map((id) => priced(id, 1, "regal")),
    );

    await expect(checkSavedSearch(entry)).rejects.toThrow(
      "Search limit reached",
    );
  });
});
