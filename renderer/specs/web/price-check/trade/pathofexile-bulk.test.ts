import { beforeAll, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import type {
  FilterNumeric,
  ItemFilters,
} from "@/web/price-check/filters/interfaces";
import {
  createTradeRequest,
  execBulkSearch,
} from "@/web/price-check/trade/pathofexile-bulk";
import { requestTradeResultList } from "@/web/price-check/trade/pathofexile-trade";
import {
  createTestItem,
  exchangeResponse,
  jsonResponse,
  setupTradeRequests,
} from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

const proxy = () => vi.mocked(Host.proxy);
const opts = { accountName: "TestAccount" };
const item = {
  ...createTestItem(),
  info: { ...createTestItem().info, tradeTag: "alch" },
};

function filters(
  trade: Partial<ItemFilters["trade"]> = {},
  stackSize?: FilterNumeric,
): ItemFilters {
  return {
    searchExact: {},
    stackSize,
    trade: {
      offline: false,
      onlineInLeague: false,
      listingType: "online",
      listed: null,
      currency: null,
      league: "Standard",
      collapseListings: "app",
      ...trade,
    },
  };
}

beforeAll(() => {
  setupTests({
    widgets: [
      { wmType: "price-check", apiLatencySeconds: 2 } as PriceCheckWidget,
    ],
  });
});

setupTradeRequests();

describe("execBulkSearch", () => {
  it("posts the exchange query to the trade site", async () => {
    proxy().mockResolvedValueOnce(exchangeResponse([]));

    const stack = { value: 20, disabled: false };
    await execBulkSearch(item, filters({}, stack), ["divine", "chaos"], opts);

    expect(proxy()).toHaveBeenCalledExactlyOnceWith(
      "www.pathofexile.com/api/trade2/exchange/Standard",
      {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: expect.any(String),
      },
    );
    expect(JSON.parse(proxy().mock.calls[0][1]!.body as string)).toEqual({
      engine: "new",
      query: {
        have: ["divine", "chaos"],
        want: ["alch"],
        status: { option: "online" },
        minimum: 20,
      },
      sort: { have: "asc" },
    });
  });

  it.each(["securable", "available"] as const)(
    "sends %s listings as online, with no minimum while the stack size is off",
    (listingType) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const input = filters({ listingType }, { value: 20, disabled: true });

      expect(createTradeRequest(input, item, ["divine"]).query).toEqual({
        have: ["divine"],
        want: ["alch"],
        status: { option: "online" },
      });
      // flag: the caller's filters are changed too
      expect(input.trade.listingType).toBe("online");
    },
  );

  it("lists single-offer listings by price per item, at most 8", async () => {
    proxy().mockResolvedValueOnce(
      exchangeResponse([
        ["exalted", 6, 1],
        ["exalted", 10, 2],
        ["exalted", 1, 1, 2],
        ...Array(7).fill(["exalted", 20, 1]),
      ]),
    );

    const [entry] = await execBulkSearch(item, filters(), ["exalted"], opts);

    expect(entry!.listed.map((r) => [r.exchangeAmount, r.itemAmount])).toEqual([
      [10, 2],
      [6, 1],
      ...Array(6).fill([20, 1]),
    ]);
  });

  it("splits one answer by the currency paid and defers exalted when it is short", async () => {
    proxy().mockResolvedValueOnce(
      exchangeResponse(
        [
          ["divine", 1, 10],
          ["chaos", 30, 1],
          ["chaos", 40, 1],
        ],
        150,
      ),
    );

    const [divine, exalted, chaos] = await execBulkSearch(
      item,
      filters(),
      ["divine", "exalted", "chaos"],
      opts,
    );

    expect(divine!.listed.map((r) => r.exchangeAmount)).toEqual([1]);
    expect(exalted).toBeNull();
    expect(chaos!.listed.map((r) => r.exchangeAmount)).toEqual([30, 40]);
    // a best guess: the total less the listings paid in other currencies
    expect([divine!.total, chaos!.total]).toEqual([148, 149]);
  });

  it("gives every currency an empty list for an empty answer", async () => {
    proxy().mockResolvedValueOnce(exchangeResponse([]));

    const entries = await execBulkSearch(
      item,
      filters(),
      ["divine", "exalted", "chaos"],
      opts,
    );

    expect(entries.map((e) => [e?.haveTag, e?.listed, e?.total])).toEqual([
      ["divine", [], 0],
      ["exalted", [], 0],
      ["chaos", [], 0],
    ]);
  });

  it("refuses a second exchange within 5 seconds but still allows an item search", async () => {
    proxy().mockImplementation(async (url) =>
      String(url).includes("/exchange/")
        ? exchangeResponse([])
        : jsonResponse({ id: "q1", result: [], total: 0 }),
    );

    await execBulkSearch(item, filters(), ["divine"], opts);

    await expect(
      execBulkSearch(item, filters(), ["chaos"], opts),
    ).rejects.toThrow("Retry after 5 seconds");
    const search = { query: {}, sort: { price: "asc" } } as Parameters<
      typeof requestTradeResultList
    >[0];
    await expect(requestTradeResultList(search, "Standard")).resolves.toEqual({
      id: "q1",
      result: [],
      total: 0,
    });
  });
});
