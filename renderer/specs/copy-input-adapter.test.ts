import { afterEach, describe, expect, it, vi } from "vitest";
import { pressKeysToCopyItemText } from "../../main/src/shortcuts/CopyInput";

describe("item copy input adapter", () => {
  afterEach(() => vi.useRealTimers());

  it("sends and releases the advanced chord on macOS", () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const input = {
      keyTap: (key: number) => calls.push(`tap:${key}`),
      keyToggle: (key: number, toggle: "down" | "up") =>
        calls.push(`${toggle}:${key}`),
    };

    pressKeysToCopyItemText(
      [],
      "Alt",
      "advanced",
      input,
      (key) => ({ Ctrl: 1, Alt: 2, C: 3 })[key as "Ctrl" | "Alt" | "C"],
      true,
    );

    expect(calls).toEqual(["down:1", "down:2", "tap:3"]);
    vi.advanceTimersByTime(10);
    expect(calls).toEqual(["down:1", "down:2", "tap:3", "up:2", "up:1"]);
  });

  it("does not synthesize already-held modifiers off macOS", () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const input = {
      keyTap: (key: number) => calls.push(`tap:${key}`),
      keyToggle: (key: number, toggle: "down" | "up") =>
        calls.push(`${toggle}:${key}`),
    };

    pressKeysToCopyItemText(
      ["Ctrl"],
      "Alt",
      "advanced",
      input,
      (key) => ({ Ctrl: 1, Alt: 2, C: 3 })[key as "Ctrl" | "Alt" | "C"],
      false,
    );

    expect(calls).toEqual(["down:2", "tap:3"]);
    vi.advanceTimersByTime(10);
    expect(calls).toEqual(["down:2", "tap:3", "up:2"]);
  });

  it("uses only Ctrl+C in plain compatibility mode", () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const input = {
      keyTap: (key: number) => calls.push(`tap:${key}`),
      keyToggle: (key: number, toggle: "down" | "up") =>
        calls.push(`${toggle}:${key}`),
    };

    pressKeysToCopyItemText(
      [],
      "Alt",
      "plain",
      input,
      (key) => ({ Ctrl: 1, Alt: 2, C: 3 })[key as "Ctrl" | "Alt" | "C"],
      true,
    );

    expect(calls).toEqual(["down:1", "tap:3"]);
    vi.advanceTimersByTime(10);
    expect(calls).toEqual(["down:1", "tap:3", "up:1"]);
  });
});
