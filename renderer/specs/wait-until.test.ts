import { pollFor, waitUntil } from "@ipc/waitUntil";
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

describe("pollFor", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps probing until a value is returned", async () => {
    vi.useFakeTimers();
    const probe = vi
      .fn<() => Promise<string | undefined>>()
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValue("found");

    const result = pollFor(probe, 1_000);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(probe).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1_000);

    await expect(result).resolves.toBe("found");
    expect(probe).toHaveBeenCalledTimes(3);
  });
});
