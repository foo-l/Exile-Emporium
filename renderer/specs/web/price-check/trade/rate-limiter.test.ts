import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { RateLimiter } from "@/web/price-check/trade/RateLimiter";

describe("RateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("queues a second wait until the first slot is released", async () => {
    const limiter = new RateLimiter(1, 5);
    await limiter.wait();
    expect(limiter.stack.length).toBe(1);

    let resolved = false;
    const waiting = limiter.wait().then(() => (resolved = true));
    expect(limiter.queue.value).toBe(1);

    await vi.advanceTimersByTimeAsync(4999);
    expect(resolved).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(resolved).toBe(true);
    await waiting;
    expect(limiter.queue.value).toBe(0);
    expect(limiter.stack.length).toBe(1);
  });

  it("wait(false) resolves without borrowing a slot", async () => {
    const limiter = new RateLimiter(1, 5);
    await limiter.wait(false);
    expect(limiter.stack.length).toBe(0);
  });

  it("is fully utilized only when every slot is borrowed", async () => {
    const limiter = new RateLimiter(3, 5);
    await limiter.wait();
    await limiter.wait();
    expect(limiter.available).toBe(1);
    expect(limiter.isFullyUtilized).toBe(false);

    await limiter.wait();
    expect(limiter.available).toBe(0);
    expect(limiter.isFullyUtilized).toBe(true);
  });

  it("destroy() rejects queued and later waits", async () => {
    const limiter = new RateLimiter(1, 5);
    await limiter.wait();
    const queued = limiter.wait();

    limiter.destroy();

    await expect(queued).rejects.toThrow("RateLimiter is no longer active");
    await expect(limiter.wait()).rejects.toThrow(
      "RateLimiter is no longer active",
    );
  });

  it("waitMulti borrows one slot in each limiter and waits for the fullest", async () => {
    const a = new RateLimiter(1, 5);
    const b = new RateLimiter(3, 10);

    await RateLimiter.waitMulti([a, b]);
    expect(a.stack.length).toBe(1);
    expect(b.stack.length).toBe(1);

    let resolved = false;
    const waiting = RateLimiter.waitMulti([a, b]).then(() => (resolved = true));
    await vi.advanceTimersByTimeAsync(4999);
    expect(resolved).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(resolved).toBe(true);
    await waiting;
    expect(a.stack.length).toBe(1);
    expect(b.stack.length).toBe(2);
  });

  it("waitMulti stops waiting on a limiter that is removed and destroyed", async () => {
    const a = new RateLimiter(1, 5);
    await a.wait();
    const limiters = new Set([a]);

    let resolved = false;
    const waiting = RateLimiter.waitMulti(limiters).then(
      () => (resolved = true),
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(resolved).toBe(false);

    limiters.delete(a);
    a.destroy();
    await vi.advanceTimersByTimeAsync(0);
    expect(resolved).toBe(true);
    await waiting;
  });

  describe("estimateTime", () => {
    it("is 0 for one request on an empty limiter", () => {
      expect(RateLimiter.estimateTime(1, [new RateLimiter(1, 5)])).toBe(0);
    });

    it("adds a full window for each request over the limit", () => {
      expect(RateLimiter.estimateTime(3, [new RateLimiter(1, 5)])).toBe(10000);
    });

    it("counts the time left on a borrowed slot", async () => {
      const limiter = new RateLimiter(1, 5);
      await limiter.wait();
      await vi.advanceTimersByTimeAsync(1000);
      expect(RateLimiter.estimateTime(1, [limiter])).toBe(4000);
    });

    it("ignores borrowed slots with ignoreState", async () => {
      const limiter = new RateLimiter(1, 5);
      await limiter.wait();
      expect(RateLimiter.estimateTime(1, [limiter], true)).toBe(0);
    });

    it("returns for a limiter with a NaN window or a max of 0", () => {
      expect(RateLimiter.estimateTime(2, [new RateLimiter(1, NaN)])).toBe(0);
      // without the guard this call never returns
      expect(RateLimiter.estimateTime(1, [new RateLimiter(0, 5)])).toBe(0);
    });
  });

  it("never borrows more than max slots within one window", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            max: fc.integer({ min: 1, max: 5 }),
            window: fc.integer({ min: 1, max: 10 }),
          }),
          { minLength: 1, maxLength: 3 },
        ),
        fc.integer({ min: 1, max: 20 }),
        async (rules, calls) => {
          const limiters = rules.map((r) => new RateLimiter(r.max, r.window));
          const borrowedAt: number[] = [];
          const done = Array.from({ length: calls }, () =>
            // waitMulti borrows synchronously just before it resolves
            RateLimiter.waitMulti(limiters).then(() =>
              borrowedAt.push(Date.now()),
            ),
          );
          await vi.runAllTimersAsync();
          await Promise.all(done);

          expect(borrowedAt).toHaveLength(calls);
          for (const { max, window } of limiters) {
            for (let i = 0; i + max < borrowedAt.length; i++) {
              expect(
                borrowedAt[i + max] - borrowedAt[i],
              ).toBeGreaterThanOrEqual(window * 1000);
            }
          }
        },
      ),
    );
  });
});
