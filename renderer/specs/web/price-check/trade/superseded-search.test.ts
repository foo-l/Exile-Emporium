import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import type { ParsedItem } from "@/parser";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import type { ItemFilters } from "@/web/price-check/filters/interfaces";
import { useBulkApi } from "@/web/price-check/trade/bulk-api";
import { RATE_LIMIT_RULES } from "@/web/price-check/trade/common";
import { RateLimiter } from "@/web/price-check/trade/RateLimiter";
import { RateLimitWaitError } from "@/web/price-check/trade/RateLimitWaitError";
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
const fetches = () =>
  proxy().mock.calls.filter(([, init]) => init?.method !== "POST");
const inLeague = (league: string) =>
  ({ ...filters, trade: { ...filters.trade, league } }) as ItemFilters;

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

  it("sends only the last of three searches made while the first waits", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.SEARCH);
    const api = useTradeApi();
    proxy().mockResolvedValue(found("third"));

    const searches = [1, 2, 3].map(() =>
      api.search(filters, [], createTestItem()),
    );
    await vi.advanceTimersByTimeAsync(4000);
    await Promise.all(searches);

    expect(posts()).toHaveLength(1);
    expect(api.searchResult.value?.id).toBe("third");
    expect(api.error.value).toBeNull();
    for (const limiter of RATE_LIMIT_RULES.SEARCH) {
      expect(limiter.queue.value).toBe(0);
    }
  });

  it("sends nothing when it is replaced during a 429 restriction", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.SEARCH);
    const api = useTradeApi();
    proxy().mockResolvedValue(found("later"));

    const first = api.search(filters, [], createTestItem());
    await vi.advanceTimersByTimeAsync(0);
    for (const limiter of RATE_LIMIT_RULES.SEARCH) limiter.restrict(10);
    await api.search(filters, [], createTestItem());

    // the newer search shows the wait; the replaced one sends nothing and shows nothing
    expect(api.rateLimitWait.value).toBeInstanceOf(RateLimitWaitError);
    expect(api.rateLimitWait.value?.seconds).toBe(10);
    await vi.advanceTimersByTimeAsync(11_000);
    await first;
    expect(api.rateLimitWait.value?.seconds).toBe(10);
    expect(posts()).toHaveLength(0);
    for (const limiter of RATE_LIMIT_RULES.SEARCH) {
      expect(limiter.queue.value).toBe(0);
      expect(limiter.stack.length).toBe(0);
    }

    await api.search(filters, [], createTestItem());
    expect(posts()).toHaveLength(1);
    expect(api.searchResult.value?.id).toBe("later");
  });

  it("does not fetch its result page while that waits in the limiter", async () => {
    await RateLimiter.waitMulti(RATE_LIMIT_RULES.FETCH);
    const api = useTradeApi();
    proxy()
      .mockResolvedValueOnce(
        jsonResponse({ id: "first", result: ["a", "b"], total: 2 }),
      )
      .mockResolvedValue(found("second"));

    const first = api.search(inLeague("first"), [], createTestItem());
    await vi.advanceTimersByTimeAsync(0); // the first search is answered, its fetch waits
    expect(posts()).toHaveLength(1);
    const second = api.search(inLeague("second"), [], createTestItem());
    await vi.advanceTimersByTimeAsync(2000);
    await Promise.all([first, second]);

    expect(fetches()).toHaveLength(0);
    expect(posts()).toHaveLength(2);
    expect(api.searchResult.value?.id).toBe("second");
    expect(api.error.value).toBeNull();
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

  it("lets the call queued behind it take the slot when it frees", async () => {
    const limiter = new RateLimiter(1, 5);
    await limiter.wait();
    const controller = new AbortController();

    const gaveUp = RateLimiter.waitMulti([limiter], controller.signal).catch(
      (e) => e,
    );
    let woke = false;
    const later = RateLimiter.waitMulti([limiter]).then(() => (woke = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(limiter.queue.value).toBe(2);

    controller.abort();
    await gaveUp;
    expect(limiter.queue.value).toBe(1);
    await vi.advanceTimersByTimeAsync(5000);
    await later;

    expect(woke).toBe(true);
    expect(limiter.queue.value).toBe(0);
    expect(limiter.stack.length).toBe(1); // only the call that went on borrowed
  });
});
