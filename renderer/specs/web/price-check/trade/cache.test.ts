import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cache } from "@/web/price-check/trade/Cache";
import { RateLimiter } from "@/web/price-check/trade/RateLimiter";

describe("Cache", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("treats keys that serialize to the same JSON as one entry", () => {
    const cache = new Cache();
    cache.set({ a: 1, b: undefined }, "value", 300);
    expect(cache.get({ a: 1 })).toBe("value");
  });

  it("keeps the same query in different leagues apart", () => {
    const cache = new Cache();
    const body = { query: { type: "Ring" } };
    cache.set([body, "Standard"], "standard", 300);
    cache.set([body, "Hardcore"], "hardcore", 300);
    expect(cache.get([body, "Standard"])).toBe("standard");
    expect(cache.get([body, "Hardcore"])).toBe("hardcore");
  });

  it("drops an entry when its ttl ends", () => {
    const cache = new Cache();
    cache.set("key", "value", 300);

    vi.advanceTimersByTime(299_999);
    expect(cache.get("key")).toBe("value");

    vi.advanceTimersByTime(1);
    expect(cache.get("key")).toBeUndefined();
  });

  it("derives a ttl only when there are rate limits", () => {
    expect(Cache.deriveTtl()).toBe(0);
    expect(Cache.deriveTtl(new RateLimiter(1, 5))).toBe(300);
  });

  it("clears entries only when the currency changes", () => {
    const cache = new Cache();
    cache.set("key", "value", 300);

    cache.purgeIfDifferentCurrency(undefined);
    expect(cache.get("key")).toBe("value");

    // the first currency known is not a change: the first search stays cached
    cache.purgeIfDifferentCurrency("exalted");
    expect(cache.get("key")).toBe("value");

    cache.purgeIfDifferentCurrency("exalted");
    expect(cache.get("key")).toBe("value");

    cache.purgeIfDifferentCurrency("chaos");
    expect(cache.get("key")).toBeUndefined();
  });
});
