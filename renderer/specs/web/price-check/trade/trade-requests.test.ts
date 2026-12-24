import { beforeAll, describe, expect, it, vi } from "vitest";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import { usePoeninja } from "@/web/background/Prices";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import { RATE_LIMIT_RULES } from "@/web/price-check/trade/common";
import {
  requestResults,
  requestTradeResultList,
} from "@/web/price-check/trade/pathofexile-trade";
import { jsonResponse, setupTradeRequests } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

const proxy = () => vi.mocked(Host.proxy);
const body = {
  query: { status: { option: "available" }, stats: [], filters: {} },
  sort: { price: "asc" },
} as Parameters<typeof requestTradeResultList>[0];
const found = { id: "q1", result: ["a", "b"], total: 2 };

function listing(
  id: string,
  opts: {
    amount?: number;
    currency?: string;
    account?: string;
    online?: { status?: "afk" };
    fee?: number;
  } = {},
) {
  return {
    id,
    item: {
      w: 1,
      h: 1,
      icon: "",
      name: "",
      typeLine: "Ring",
      identified: true,
    },
    listing: {
      indexed: new Date(Date.now() - 3_600_000).toISOString(),
      fee: opts.fee,
      price: {
        amount: opts.amount ?? 1,
        currency: opts.currency ?? "exalted",
        type: "~price",
      },
      account: {
        name: opts.account ?? `seller_${id}`,
        lastCharacterName: `char_${id}`,
        online: opts.online,
      },
    },
  };
}

beforeAll(async () => {
  setupTests({
    widgets: [
      { wmType: "price-check", apiLatencySeconds: 2 } as PriceCheckWidget,
    ],
  });
  await init("en");
});

setupTradeRequests();

describe("requestTradeResultList", () => {
  it("posts the query to the trade site and returns the result ids", async () => {
    proxy().mockResolvedValueOnce(jsonResponse(found));

    await expect(requestTradeResultList(body, "Standard")).resolves.toEqual(
      found,
    );
    expect(proxy()).toHaveBeenCalledExactlyOnceWith(
      "www.pathofexile.com/api/trade2/search/Standard",
      {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
  });

  it("answers the same query in the same league from the cache for 5 minutes", async () => {
    proxy().mockImplementation(async () => jsonResponse(found));

    await requestTradeResultList(body, "Standard");
    await vi.advanceTimersByTimeAsync(299_000);
    await requestTradeResultList(body, "Standard");
    expect(proxy()).toHaveBeenCalledTimes(1);

    await requestTradeResultList(body, "Hardcore");
    expect(proxy()).toHaveBeenCalledTimes(2);
  });

  it("fresh skips the cached answer and stores the new one", async () => {
    proxy().mockImplementation(async () => jsonResponse(found));

    await requestTradeResultList(body, "Standard");
    await vi.advanceTimersByTimeAsync(5_000);
    await requestTradeResultList(body, "Standard", undefined, true);
    expect(proxy()).toHaveBeenCalledTimes(2);

    await requestTradeResultList(body, "Standard");
    expect(proxy()).toHaveBeenCalledTimes(2);
  });

  it.each([
    [400, "Invalid query", 2],
    [404, "Resource not found", 1],
  ])(
    "rejects an HTTP %i with the trade site's message and caches nothing",
    async (status, message, code) => {
      proxy()
        .mockResolvedValueOnce(
          jsonResponse({ error: { code, message } }, status),
        )
        .mockResolvedValueOnce(jsonResponse(found));

      await expect(requestTradeResultList(body, "Standard")).rejects.toThrow(
        message,
      );
      await vi.advanceTimersByTimeAsync(5_000);
      await expect(requestTradeResultList(body, "Standard")).resolves.toEqual(
        found,
      );
      expect(proxy()).toHaveBeenCalledTimes(2);
    },
  );

  it("takes the limits of a 429 and refuses the next search without a request", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse(
        { error: { code: 3, message: "Rate limit exceeded" } },
        429,
        {
          "x-rate-limit-rules": "Ip",
          "x-rate-limit-ip": "7:15:60",
          "x-rate-limit-ip-state": "8:15:60",
        },
      ),
    );

    await expect(requestTradeResultList(body, "Standard")).rejects.toThrow(
      "Rate limit exceeded",
    );
    expect([...RATE_LIMIT_RULES.SEARCH].map((l) => [l.max, l.window])).toEqual([
      [7, 17],
    ]);
    await expect(requestTradeResultList(body, "Standard")).rejects.toThrow(
      "Retry after 60 seconds",
    );
    expect(proxy()).toHaveBeenCalledTimes(1);
  });

  it("rejects a non-JSON error page, caches nothing and keeps the limiters", async () => {
    const [limiter] = RATE_LIMIT_RULES.SEARCH;
    proxy()
      .mockResolvedValueOnce(
        new Response("<html>503 Service Unavailable</html>", { status: 503 }),
      )
      .mockResolvedValueOnce(jsonResponse(found));

    await expect(
      requestTradeResultList(body, "Standard"),
    ).rejects.toMatchObject({ kind: "status", status: 503 });
    expect([...RATE_LIMIT_RULES.SEARCH]).toStrictEqual([limiter]);
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(requestTradeResultList(body, "Standard")).resolves.toEqual(
      found,
    );
  });
});

describe("requestResults", () => {
  it("fetches the listings and reads seller, status and instant buyout", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse({
        result: [
          listing("a", { account: "TestAccount", online: {}, fee: 1 }),
          null,
          listing("b", { online: { status: "afk" } }),
          listing("c"),
        ],
      }),
    );

    const results = await requestResults("q1", ["a", "x", "b", "c"], {
      accountName: "TestAccount",
    });

    expect(proxy()).toHaveBeenCalledExactlyOnceWith(
      "www.pathofexile.com/api/trade2/fetch/a,x,b,c?query=q1",
    );
    expect(
      results.map((r) => [
        r.id,
        r.accountStatus,
        r.isMine,
        r.isInstantBuyout,
        r.fee,
      ]),
    ).toEqual([
      ["a", "online", true, true, 1],
      ["b", "afk", false, false, undefined],
      ["c", "offline", false, false, undefined],
    ]);
  });

  it("shortens greater and perfect currencies and ranks them", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse({
        result: [
          listing("a", { currency: "greater-exalted-orb" }),
          listing("b", { currency: "perfect-chaos-orb" }),
          listing("c", { currency: "exalted" }),
        ],
      }),
    );

    const results = await requestResults("q1", ["a", "b", "c"], {
      accountName: "",
    });

    expect(results.map((r) => [r.priceCurrency, r.priceCurrencyRank])).toEqual([
      ["G. exalted", 2],
      ["P. chaos", 3],
      ["exalted", undefined],
    ]);
  });

  it("shows the largest socket count of the socketed skill gems", async () => {
    const granting = listing("a");
    const socketedItems = [["S"], ["S", "S", "S"], ["S", "S"]].map(
      (gemSockets) => ({ ...granting.item, gemSockets }),
    );
    proxy().mockResolvedValueOnce(
      jsonResponse({
        result: [{ ...granting, item: { ...granting.item, socketedItems } }],
      }),
    );

    const [result] = await requestResults("q1", ["a"], { accountName: "" });

    expect(result.gemSockets).toBe(3);
  });

  it("spaces fetches one FETCH window apart and lets every one finish", async () => {
    const sentAt: number[] = [];
    proxy().mockImplementation(async () => {
      sentAt.push(Date.now());
      return jsonResponse({ result: [] });
    });

    const pages = Array.from({ length: 10 }, (_, i) =>
      requestResults("q1", [`id${i}`], { accountName: "" }),
    );
    await vi.advanceTimersByTimeAsync(50_000);

    await expect(Promise.all(pages)).resolves.toHaveLength(10);
    const gaps = sentAt.slice(1).map((time, i) => time - sentAt[i]);
    expect(gaps).toEqual(Array(9).fill(5_000));
  });

  it("gives the same price when the answer comes from the cache", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse({
        result: [listing("a", { amount: 2, currency: "greater-exalted-orb" })],
      }),
    );

    const [first] = await requestResults("q1", ["a"], { accountName: "" });
    const [second] = await requestResults("q1", ["a"], { accountName: "" });

    expect(second.priceCurrency).toBe(first.priceCurrency);
    expect(second.priceCurrencyRank).toBe(first.priceCurrencyRank);
  });

  it("fresh skips the cached listings and stores the new ones", async () => {
    proxy().mockImplementation(async () =>
      jsonResponse({ result: [listing("a")] }),
    );

    await requestResults("q1", ["a"], { accountName: "" });
    await vi.advanceTimersByTimeAsync(5_000);
    await requestResults("q1", ["a"], { accountName: "", fresh: true });
    expect(proxy()).toHaveBeenCalledTimes(2);

    await requestResults("q1", ["a"], { accountName: "" });
    expect(proxy()).toHaveBeenCalledTimes(2);
  });

  it("prices a listing in greater exalted orbs from poe.ninja", async () => {
    // stands in for a loaded poe.ninja line for Greater Exalted Orb only
    vi.spyOn(usePoeninja(), "cachedCurrencyByQuery").mockImplementation(
      (query, count) =>
        query.name === "Greater Exalted Orb"
          ? { min: count * 3, max: count * 3, currency: "exalted" }
          : undefined,
    );
    proxy().mockResolvedValueOnce(
      jsonResponse({
        result: [listing("a", { amount: 2, currency: "greater-exalted-orb" })],
      }),
    );

    const [result] = await requestResults("q1", ["a"], { accountName: "" });

    expect(result.normalizedPrice).toBe("6");
  });
});
