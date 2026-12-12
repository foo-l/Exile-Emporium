import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import type { ParsedItem } from "@/parser";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import type { ItemFilters } from "@/web/price-check/filters/interfaces";
import { useBulkApi } from "@/web/price-check/trade/bulk-api";
import { RATE_LIMIT_RULES } from "@/web/price-check/trade/common";
import { RateLimiter } from "@/web/price-check/trade/RateLimiter";
import { useTradeApi } from "@/web/price-check/trade/trade-api";
import {
  createTestItem,
  jsonResponse,
  setupTradeRequests,
} from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

const proxy = () => vi.mocked(Host.proxy);
const filters = {
  searchExact: {},
  trade: { listingType: "online", league: "Standard" },
} as ItemFilters;
const found = (id: string) => jsonResponse({ id, result: [], total: 0 });
const posts = () =>
  proxy().mock.calls.filter(([, init]) => init?.method === "POST");

beforeAll(async () => {
  setupTests({
    widgets: [
      { wmType: "price-check", apiLatencySeconds: 2 } as PriceCheckWidget,
    ],
  });
  await init("en");
});

setupTradeRequests();

// one request per second: a second search waits in the limiter (under 1.5 s it is not refused)
beforeEach(() => {
  for (const rules of Object.values(RATE_LIMIT_RULES)) {
    rules.clear();
    rules.add(new RateLimiter(1, 1));
  }
});

describe("a search that was replaced", () => {
  it("does not send its request while it waits in the limiter", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.SEARCH);
    const api = useTradeApi();
    proxy().mockResolvedValue(found("second"));

    const first = api.search(filters, [], createTestItem());
    const second = api.search(filters, [], createTestItem());
    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all([first, second]);

    expect(posts()).toHaveLength(1);
    expect(api.searchResult.value?.id).toBe("second");
    expect(api.error.value).toBeNull();
    for (const limiter of RATE_LIMIT_RULES.SEARCH) {
      expect(limiter.queue.value).toBe(0);
    }
  });

  it("is ignored when its request was already sent", async () => {
    const api = useTradeApi();
    let answerFirst!: (r: Response) => void;
    proxy()
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce(found("second"));

    const first = api.search(filters, [], createTestItem());
    await vi.advanceTimersByTimeAsync(0); // the first request leaves
    const second = api.search(filters, [], createTestItem());
    await vi.advanceTimersByTimeAsync(1000);
    await second;
    answerFirst(found("first"));
    await first;

    expect(posts()).toHaveLength(2);
    expect(api.searchResult.value?.id).toBe("second");
  });

  it("is not sent by the bulk search either", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.EXCHANGE);
    const api = useBulkApi();
    const item: ParsedItem = {
      ...createTestItem(),
      info: { ...createTestItem().info, refName: "Exalted Orb", tradeTag: "e" },
    };
    proxy().mockResolvedValue(found("second"));

    const first = api.search(item, filters);
    const second = api.search(item, filters);
    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all([first, second]);

    expect(posts()).toHaveLength(1);
  });
});

describe("RateLimiter.waitMulti with a signal", () => {
  it("leaves without borrowing a slot and frees its place in the queue", async () => {
    const limiter = new RateLimiter(1, 5);
    await limiter.wait();
    const controller = new AbortController();

    const waiting = RateLimiter.waitMulti([limiter], controller.signal);
    const caught = waiting.catch((e) => e);
    await vi.advanceTimersByTimeAsync(0);
    expect(limiter.queue.value).toBe(1);

    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(limiter.queue.value).toBe(0);
    expect(await caught).toBe(controller.signal.reason);

    await vi.advanceTimersByTimeAsync(5000);
    expect(limiter.stack.length).toBe(0);
  });
});
