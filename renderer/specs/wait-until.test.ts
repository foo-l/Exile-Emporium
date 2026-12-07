import { waitUntil } from "@ipc/waitUntil";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("waitUntil", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves when the condition becomes true", async () => {
    vi.useFakeTimers();
    let ready = false;
    setTimeout(() => {
      ready = true;
    }, 2_500);

    const result = waitUntil(() => ready, 5_000, 1_000);
    await vi.advanceTimersByTimeAsync(3_000);

    await expect(result).resolves.toBe(true);
  });

  it("returns false after the timeout", async () => {
    vi.useFakeTimers();
    const result = waitUntil(() => false, 2_500, 1_000);

    await vi.advanceTimersByTimeAsync(2_500);

    await expect(result).resolves.toBe(false);
  });
});
