import { beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { ItemFilters } from "@/web/price-check/filters/interfaces";
import { ParsedItem } from "@/parser";
import { useTradeApi } from "@/web/price-check/trade/trade-api";
import {
  createTradeRequest,
  PricingResult,
  requestResults,
  requestTradeResultList,
  SearchResult,
} from "@/web/price-check/trade/pathofexile-trade";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

vi.mock("@/web/price-check/trade/pathofexile-trade", () => {
  return {
    createTradeRequest: vi.fn(),
    requestTradeResultList: vi.fn(),
    requestResults: vi.fn(),
  };
});

describe("useTradeApi", () => {
  let composableResult: ReturnType<typeof useTradeApi>;

  beforeEach(async () => {
    setupTests();
    await init("en");
    composableResult = useTradeApi();
    vi.clearAllMocks();
  });

  it("initializes error and results as empty", () => {
    expect(composableResult.error.value).toBeNull();
    expect(composableResult.searchResult.value).toBeNull();
  });

  it("when trade request throws, error is set", async () => {
    vi.mocked(createTradeRequest).mockImplementation(() => {
      throw new Error("test");
    });

    expect(composableResult.error.value).toBeNull();
    await composableResult.search({} as ItemFilters, [], {} as ParsedItem);
    expect(composableResult.error.value).toBe("test");
    expect(createTradeRequest).toHaveBeenCalled();
  });

  it.each([
    [0, 0],
    [1, 1],
    [10, 1],
    [11, 2],
    [20, 2],
    [21, 3],
  ])(
    "%#. when result list has %i result(s), requestResults is called %i time(s)",
    async (resultCount, expectedCalls) => {
      vi.mocked(createTradeRequest).mockReturnValue(
        {} as ReturnType<typeof createTradeRequest>,
      );
      vi.mocked(requestTradeResultList).mockResolvedValue({
        id: "test",
        result: Array.from({ length: resultCount }, (_, i) => `test-${i}`),
        total: resultCount,
        inexact: false,
        complexity: 10,
      });
      vi.mocked(requestResults).mockResolvedValue([
        {} as unknown as PricingResult,
      ]);

      expect(composableResult.error.value).toBeNull();
      await composableResult.search(
        { trade: { league: "test" } } as ItemFilters,
        [],
        {} as ParsedItem,
      );
      expect(composableResult.error.value).toBeNull();
      expect(requestResults).toHaveBeenCalledTimes(expectedCalls);
    },
  );

  describe("paging and grouping", () => {
    const filters = { trade: { league: "test" } } as ItemFilters;
    const item = {} as ParsedItem;
    const found = (count: number, id = "test"): SearchResult => ({
      id,
      result: Array.from({ length: count }, (_, i) => `test-${i}`),
      total: count,
    });
    const priced = (id: string, more: Partial<PricingResult> = {}) =>
      ({
        id,
        accountName: "seller",
        priceCurrency: "exalted",
        priceAmount: 1,
        ...more,
      }) as PricingResult;
    const summary = () =>
      composableResult.groupedResults.value.map((r) => [
        r.accountName,
        r.listedTimes,
        r.stackSize,
      ]);

    beforeEach(() => {
      vi.mocked(createTradeRequest).mockReturnValue(
        {} as ReturnType<typeof createTradeRequest>,
      );
    });

    it("stops at 100 results when every listing is from one seller", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(150));
      vi.mocked(requestResults).mockImplementation(async (_, ids) =>
        ids.map((id) => priced(id)),
      );

      await composableResult.search(filters, [], item);

      const fetched = vi
        .mocked(requestResults)
        .mock.calls.map(([, ids]) => ids);
      expect(fetched).toHaveLength(10);
      expect(fetched.flat()).toEqual(found(100).result);
    });

    describe("a result the site sorted only in part", () => {
      const asked = {
        query: { stats: [], filters: {} },
        sort: { price: "asc" },
      } as unknown as ReturnType<typeof createTradeRequest>;
      const inexact: SearchResult = {
        id: "all",
        result: found(50).result,
        total: 100_000,
        inexact: true,
      };
      const ceilings = () =>
        vi
          .mocked(requestTradeResultList)
          .mock.calls.map(
            ([sent]) => sent.query.filters.trade_filters?.filters.price?.max,
          );
      const fetched = () =>
        vi.mocked(requestResults).mock.calls.map(([id, ids]) => [id, ids[0]]);

      beforeEach(() => {
        vi.mocked(createTradeRequest).mockReturnValue(asked);
        vi.mocked(requestResults).mockImplementation(async (_, ids) =>
          ids.map((id) =>
            priced(id, { accountName: id, priceCurrency: "regal" }),
          ),
        );
        // a regal is worth 0.3 of the unit the price limit is in
        composableResult = useTradeApi((_unit, amount, currency) =>
          currency === "regal" ? amount * 0.3 : undefined,
        );
      });

      const sorted = (count: number): SearchResult => ({
        id: "cap",
        result: Array.from({ length: count }, (_, i) => `cap-${i}`),
        total: count,
      });

      it("searches again under the price of the first listing and shows those listings first", async () => {
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce(sorted(20));

        await composableResult.search(filters, [], item);

        expect(ceilings()).toEqual([undefined, 0.3]);
        expect(composableResult.searchResult.value).toMatchObject({
          id: "cap",
          total: 100_000,
          cheapestFound: true,
        });
        expect(
          composableResult.groupedResults.value.slice(0, 2).map((r) => r.id),
        ).toEqual(["cap-0", "cap-1"]);
        // the first listings of the site's own answer, then the pages of the sorted one
        expect(fetched()).toEqual([
          ["all", "test-0"],
          ["cap", "cap-0"],
          ["cap", "cap-10"],
        ]);
      });

      it("keeps the mark when only a few listings were sorted, and still shows them first", async () => {
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce(sorted(2));

        await composableResult.search(filters, [], item);

        expect(composableResult.searchResult.value).toMatchObject({
          id: "cap",
          total: 100_000,
          inexact: true,
        });
        expect(
          composableResult.searchResult.value?.cheapestFound,
        ).toBeUndefined();
        expect(
          composableResult.groupedResults.value.slice(0, 3).map((r) => r.id),
        ).toEqual(["cap-0", "cap-1", "test-0"]);
      });

      it("shows the count of the site's answer while the cheapest listings are looked for", async () => {
        let counted: SearchResult | null = null;
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockImplementationOnce(async () => {
            counted = composableResult.searchResult.value;
            return sorted(20);
          });

        await composableResult.search(filters, [], item);

        expect(counted).toBe(inexact);
      });

      it("does not ask twice for the first listings when the site's answer is kept", async () => {
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce({ id: "cap", result: [], total: 0 });

        await composableResult.search(filters, [], item);

        expect(composableResult.searchResult.value).toBe(inexact);
        expect(fetched()).toEqual([
          ["all", "test-0"],
          ["all", "test-10"],
        ]);
        expect(composableResult.groupedResults.value[0].id).toBe("test-0");
      });

      it("asks for the worth in the unit of the request's currency", async () => {
        const worthIn = vi.fn(() => 5);
        composableResult = useTradeApi(worthIn);
        vi.mocked(createTradeRequest).mockReturnValue({
          query: {
            stats: [],
            filters: {
              trade_filters: { filters: { price: { option: "chaos" } } },
            },
          },
          sort: { price: "asc" },
        } as unknown as ReturnType<typeof createTradeRequest>);
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce(sorted(1));

        await composableResult.search(filters, [], item);

        expect(worthIn).toHaveBeenCalledWith("chaos", 1, "regal");
        expect(ceilings()).toEqual([undefined, 5]);
      });

      it("sends no search under a ceiling once another search has started", async () => {
        let release = (_: PricingResult[]) => {};
        vi.mocked(requestTradeResultList).mockResolvedValueOnce(inexact);
        vi.mocked(requestResults).mockImplementationOnce(
          () => new Promise<PricingResult[]>((resolve) => (release = resolve)),
        );
        const replaced = composableResult.search(filters, [], item);
        await vi.waitFor(() => expect(requestResults).toHaveBeenCalled());

        vi.mocked(requestTradeResultList).mockResolvedValueOnce(found(5));
        await composableResult.search(filters, [], item);
        release([priced("test-0", { priceCurrency: "regal" })]);
        await replaced;

        // the replaced search and the new one: no third, under a ceiling
        expect(ceilings()).toEqual([undefined, undefined]);
        expect(composableResult.searchResult.value).toEqual(found(5));
      });

      it("sends no search under a ceiling once the listing is closed", async () => {
        let release = (_: PricingResult[]) => {};
        const scope = effectScope();
        const api = scope.run(() => useTradeApi(() => 0.3))!;
        vi.mocked(requestTradeResultList).mockResolvedValueOnce(inexact);
        vi.mocked(requestResults).mockImplementationOnce(
          () => new Promise<PricingResult[]>((resolve) => (release = resolve)),
        );
        const closed = api.search(filters, [], item);
        await vi.waitFor(() => expect(requestResults).toHaveBeenCalled());

        scope.stop();
        release([priced("test-0", { priceCurrency: "regal" })]);
        await closed;

        expect(requestTradeResultList).toHaveBeenCalledTimes(1);
      });

      it("searches under the ceiling without the cache too when asked to", async () => {
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce(sorted(20));

        await composableResult.search(filters, [], item, true);

        expect(
          vi.mocked(requestTradeResultList).mock.calls.map((call) => call[3]),
        ).toEqual([true, true]);
      });

      it("pages through the sorted listings and then the site's own, 100 at most", async () => {
        vi.mocked(requestTradeResultList)
          .mockResolvedValueOnce(inexact)
          .mockResolvedValueOnce(sorted(25));
        await composableResult.search(filters, [], item);
        vi.mocked(requestResults).mockClear();

        await composableResult.showMore();

        expect(
          vi.mocked(requestResults).mock.calls.map(([id, ids]) => [id, ids]),
        ).toEqual([
          [
            "cap",
            ["cap-20", "cap-21", "cap-22", "cap-23", "cap-24"].concat(
              found(5).result,
            ),
          ],
        ]);
        for (let page = 0; page < 10; page += 1) {
          await composableResult.showMore();
        }
        expect(composableResult.groupedResults.value).toHaveLength(75);
        expect(composableResult.moreCount.value).toBe(0);
      });

      it("searches once when the site sorted the whole result", async () => {
        vi.mocked(requestTradeResultList).mockResolvedValue(found(30));

        await composableResult.search(filters, [], item);

        expect(requestTradeResultList).toHaveBeenCalledTimes(1);
      });
    });

    const bySeller = async (_: string, ids: string[]) =>
      ids.map((id) => priced(id, { accountName: id }));

    it("shows ten more listings per call, with one request, until all are loaded", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(35));
      vi.mocked(requestResults).mockImplementation(bySeller);
      await composableResult.search(filters, [], item);
      expect(composableResult.moreCount.value).toBe(10);
      vi.mocked(requestResults).mockClear();

      await composableResult.showMore();
      expect(
        vi.mocked(requestResults).mock.calls.map(([, ids]) => ids),
      ).toEqual([found(35).result.slice(20, 30)]);
      expect(composableResult.groupedResults.value).toHaveLength(30);
      expect(composableResult.moreCount.value).toBe(5);

      await composableResult.showMore();
      expect(composableResult.groupedResults.value).toHaveLength(35);
      expect(composableResult.moreCount.value).toBe(0);

      await composableResult.showMore();
      expect(requestResults).toHaveBeenCalledTimes(2);
    });

    it("searches again without the cache when asked to", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(25));
      vi.mocked(requestResults).mockImplementation(bySeller);
      const freshFlags = () => [
        ...vi.mocked(requestTradeResultList).mock.calls.map((call) => call[3]),
        ...vi.mocked(requestResults).mock.calls.map(([, , opts]) => opts.fresh),
      ];

      await composableResult.search(filters, [], item);
      expect(freshFlags()).toEqual([false, false, false]);
      vi.clearAllMocks();
      await composableResult.search(filters, [], item, true);
      expect(freshFlags()).toEqual([true, true, true]);
      vi.clearAllMocks();
      await composableResult.showMore();
      expect(freshFlags()).toEqual([true]);
    });

    it("gives the first page as one check of the price", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(15));
      vi.mocked(requestResults).mockImplementation(bySeller);
      expect(composableResult.firstPage()).toBeNull();

      await composableResult.search(filters, [], item);

      const page = composableResult.firstPage()!;
      expect(page.search.total).toBe(15);
      expect(page.results.map((r) => r.accountName)).toEqual(found(10).result);
    });

    it("offers no more listings while some are loading", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(50));
      vi.mocked(requestResults).mockImplementation(bySeller);
      const searching = composableResult.search(filters, [], item);
      expect(composableResult.moreCount.value).toBe(0);
      await searching;

      const loading = composableResult.showMore();
      expect(composableResult.loadingMore.value).toBe(true);
      await composableResult.showMore();
      await loading;
      expect(composableResult.loadingMore.value).toBe(false);
      expect(requestResults).toHaveBeenCalledTimes(3);
    });

    it("keeps the listings when loading more fails, and can try again", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(30));
      vi.mocked(requestResults).mockImplementation(bySeller);
      await composableResult.search(filters, [], item);
      vi.mocked(requestResults).mockRejectedValueOnce(new Error("down"));

      await composableResult.showMore();
      expect(composableResult.error.value).toBeNull();
      expect(composableResult.moreError.value?.message).toBe("down");
      expect(composableResult.groupedResults.value).toHaveLength(20);

      await composableResult.showMore();
      expect(composableResult.moreError.value).toBeNull();
      expect(composableResult.groupedResults.value).toHaveLength(30);
    });

    it("drops more listings that arrive after a new search", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(30));
      vi.mocked(requestResults).mockImplementation(bySeller);
      await composableResult.search(filters, [], item);
      let answer!: (results: PricingResult[]) => void;
      vi.mocked(requestResults).mockReturnValueOnce(
        new Promise((resolve) => (answer = resolve)),
      );
      const late = composableResult.showMore();
      await composableResult.search(filters, [], item);
      answer([priced("late", { accountName: "late" })]);
      await late;

      expect(composableResult.loadingMore.value).toBe(false);
      expect(composableResult.moreCount.value).toBe(10);
      expect(
        composableResult.groupedResults.value.map((r) => r.accountName),
      ).not.toContain("late");
    });

    it("keeps only the latest search when an earlier one answers late", async () => {
      let answerFirst!: (result: SearchResult) => void;
      vi.mocked(requestTradeResultList)
        .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
        .mockResolvedValueOnce(found(1, "second"));
      vi.mocked(requestResults).mockResolvedValue([priced("a")]);

      const first = composableResult.search(filters, [], item);
      await composableResult.search(filters, [], item);
      answerFirst(found(1, "first"));
      await first;

      expect(composableResult.searchResult.value?.id).toBe("second");
      expect(vi.mocked(requestResults).mock.calls.map(([id]) => id)).toEqual([
        "second",
      ]);
    });

    it("keeps the latest search's results when an earlier one fails late", async () => {
      let failFirst!: (err: Error) => void;
      vi.mocked(requestTradeResultList)
        .mockReturnValueOnce(new Promise((_, reject) => (failFirst = reject)))
        .mockResolvedValueOnce(found(1, "second"));
      vi.mocked(requestResults).mockResolvedValue([priced("a")]);

      const first = composableResult.search(filters, [], item);
      await composableResult.search(filters, [], item);
      failFirst(new Error("old search failed"));
      await first;

      expect(composableResult.error.value).toBeNull();
      expect(composableResult.searchResult.value?.id).toBe("second");
    });

    it("groups a seller's listings at one price and sums stack sizes", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(7));
      vi.mocked(requestResults).mockResolvedValue([
        priced("a", { accountName: "one" }),
        priced("b", { accountName: "two" }),
        priced("c", { accountName: "three" }),
        priced("d", { accountName: "four" }),
        priced("e", { accountName: "one" }),
        priced("f", { accountName: "five", stackSize: 10 }),
        priced("g", { accountName: "five", stackSize: 5, priceAmount: 2 }),
      ]);

      await composableResult.search(filters, [], item);

      expect(summary()).toEqual([
        ["one", 2, undefined],
        ["two", 1, undefined],
        ["three", 1, undefined],
        ["four", 1, undefined],
        ["five", 1, 15],
      ]);
    });

    it("keeps the rows already fetched when a later page is refused", async () => {
      vi.mocked(requestTradeResultList).mockResolvedValue(found(30));
      vi.mocked(requestResults)
        .mockResolvedValueOnce([priced("a", { accountName: "one" })])
        .mockResolvedValueOnce([priced("b", { accountName: "two" })])
        .mockRejectedValueOnce(new Error("Retry after 5 seconds"));

      await composableResult.search(filters, [], item);

      expect(composableResult.error.value).toBe("Retry after 5 seconds");
      expect(summary()).toEqual([
        ["one", 1, undefined],
        ["two", 1, undefined],
      ]);
    });
  });
});
