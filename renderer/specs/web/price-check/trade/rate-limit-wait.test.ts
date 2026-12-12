import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, shallowRef } from "vue";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import type { ParsedItem } from "@/parser";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import type { ItemFilters } from "@/web/price-check/filters/interfaces";
import { useBulkApi } from "@/web/price-check/trade/bulk-api";
import {
  preventQueueCreation,
  RATE_LIMIT_RULES,
} from "@/web/price-check/trade/common";
import { RateLimitWaitError } from "@/web/price-check/trade/RateLimitWaitError";
import { useRateLimitCountdown } from "@/web/price-check/trade/rate-limit-countdown";
import { requestTradeResultList } from "@/web/price-check/trade/pathofexile-trade";
import { useTradeApi } from "@/web/price-check/trade/trade-api";
import { RateLimiter } from "@/web/price-check/trade/RateLimiter";
import {
  createTestItem,
  jsonResponse,
  setupTradeRequests,
} from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

const proxy = () => vi.mocked(Host.proxy);
const body = {
  query: { status: { option: "available" }, stats: [], filters: {} },
  sort: { price: "asc" },
} as Parameters<typeof requestTradeResultList>[0];
const filters = {
  searchExact: {},
  trade: { listingType: "online", league: "Standard" },
} as ItemFilters;
const rateLimited = {
  "x-rate-limit-rules": "Ip",
  "x-rate-limit-ip": "7:15:60",
  "x-rate-limit-ip-state": "8:15:60",
};

beforeAll(async () => {
  setupTests({
    widgets: [
      { wmType: "price-check", apiLatencySeconds: 2 } as PriceCheckWidget,
    ],
  });
  await init("en");
});

setupTradeRequests();

// the limiter of setupTradeRequests holds 1 request for 5 s
async function fillSearchLimit() {
  await RateLimiter.waitMulti(RATE_LIMIT_RULES.SEARCH);
}

describe("RateLimitWaitError", () => {
  it("is thrown by preventQueueCreation with the wait in seconds", async () => {
    await fillSearchLimit();

    const refuse = () =>
      preventQueueCreation([{ count: 1, limiters: RATE_LIMIT_RULES.SEARCH }]);
    expect(refuse).toThrow(RateLimitWaitError);
    expect(refuse).toThrow("Retry after 5 seconds");
    try {
      refuse();
    } catch (err) {
      expect(err).toBeInstanceOf(Error);
      expect((err as RateLimitWaitError).seconds).toBe(5);
    }
  });

  it("comes out of the search request without a request to the site", async () => {
    await fillSearchLimit();

    const err = await requestTradeResultList(body, "Standard").catch((e) => e);

    expect(err).toBeInstanceOf(RateLimitWaitError);
    expect(err.seconds).toBe(5);
    expect(proxy()).not.toHaveBeenCalled();
  });

  it("is thrown for a 429 that carries a Retry-After", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse(
        { error: { code: 3, message: "Rate limit exceeded" } },
        429,
        {
          "retry-after": "30",
        },
      ),
    );

    const err = await requestTradeResultList(body, "Standard").catch((e) => e);

    expect(err).toBeInstanceOf(RateLimitWaitError);
    expect(err.seconds).toBe(30);
  });

  it("is not thrown for a 429 without a wait time", async () => {
    proxy().mockResolvedValueOnce(
      jsonResponse(
        { error: { code: 3, message: "Rate limit exceeded" } },
        429,
        rateLimited,
      ),
    );

    const err = await requestTradeResultList(body, "Standard").catch((e) => e);

    expect(err).not.toBeInstanceOf(RateLimitWaitError);
    expect(err.message).toBe("Rate limit exceeded");
  });
});

describe("the APIs pass the wait on", () => {
  it("useTradeApi keeps the error and its message, and clears it for a new search", async () => {
    await fillSearchLimit();
    const api = useTradeApi();

    await api.search(filters, [], createTestItem());
    expect(api.rateLimitWait.value).toBeInstanceOf(RateLimitWaitError);
    expect(api.rateLimitWait.value?.seconds).toBe(5);
    expect(api.error.value).toBe("Retry after 5 seconds");

    await vi.advanceTimersByTimeAsync(5_000);
    proxy().mockResolvedValueOnce(jsonResponse({ error: { message: "Bad" } }));
    await api.search(filters, [], createTestItem());
    expect(api.rateLimitWait.value).toBeNull();
    expect(api.error.value).toBe("Bad");
  });

  it("useBulkApi keeps the error and its message", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.EXCHANGE);
    const api = useBulkApi();
    const item: ParsedItem = {
      ...createTestItem(),
      info: { ...createTestItem().info, refName: "Exalted Orb", tradeTag: "e" },
    };

    await api.search(item, filters);

    expect(api.rateLimitWait.value).toBeInstanceOf(RateLimitWaitError);
    expect(api.rateLimitWait.value?.seconds).toBe(5);
    expect(api.error.value).toBe("Retry after 5 seconds");
  });
});

describe("the APIs pass a trade site error on", () => {
  it("useTradeApi keeps a web page as siteError and clears it for a new search", async () => {
    const api = useTradeApi();
    proxy().mockResolvedValueOnce(new Response("<html>", { status: 200 }));

    await api.search(filters, [], createTestItem());
    expect(api.siteError.value).toMatchObject({ kind: "page", status: 200 });
    expect(api.error.value).toBe(api.siteError.value?.message);

    await vi.advanceTimersByTimeAsync(5_000);
    proxy().mockResolvedValueOnce(jsonResponse({ error: { message: "Bad" } }));
    await api.search(filters, [], createTestItem());
    expect(api.siteError.value).toBeNull();
    expect(api.error.value).toBe("Bad");
  });

  it("useBulkApi keeps a status as siteError", async () => {
    const api = useBulkApi();
    const item: ParsedItem = {
      ...createTestItem(),
      info: { ...createTestItem().info, refName: "Exalted Orb", tradeTag: "e" },
    };
    proxy().mockResolvedValueOnce(new Response("<html>", { status: 503 }));

    await api.search(item, filters);

    expect(api.siteError.value).toMatchObject({ kind: "status", status: 503 });
  });
});

describe("useRateLimitCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "Date",
      ],
    });
  });

  function counting() {
    const wait = shallowRef<RateLimitWaitError | null>(null);
    const scope = effectScope();
    const secondsLeft = scope.run(() => useRateLimitCountdown(wait))!;
    return { wait, scope, secondsLeft };
  }

  it("counts down each second to zero and stops", async () => {
    const { wait, secondsLeft } = counting();
    expect(secondsLeft.value).toBe(0);

    wait.value = new RateLimitWaitError(3);
    await vi.advanceTimersByTimeAsync(0);
    expect(secondsLeft.value).toBe(3);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(secondsLeft.value).toBe(2);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(secondsLeft.value).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("restarts for a new wait and resets when the wait is cleared", async () => {
    const { wait, secondsLeft } = counting();
    wait.value = new RateLimitWaitError(3);
    await vi.advanceTimersByTimeAsync(1_000);

    wait.value = new RateLimitWaitError(10);
    await vi.advanceTimersByTimeAsync(0);
    expect(secondsLeft.value).toBe(10);

    wait.value = null;
    await vi.advanceTimersByTimeAsync(0);
    expect(secondsLeft.value).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears its timer when the component goes away", async () => {
    const { wait, scope } = counting();
    wait.value = new RateLimitWaitError(30);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    scope.stop();

    expect(vi.getTimerCount()).toBe(0);
  });
});
