import { describe, expect, it } from "vitest";
import { clampFontSize } from "@ipc/FontSize";

describe("clampFontSize", () => {
  it.each([
    [0, 10],
    [9, 10],
    [10, 10],
    [24.4, 24],
    [30, 30],
    [48, 30],
  ])("%s becomes %s", (value, expected) => {
    expect(clampFontSize(value)).toBe(expected);
  });

  it.each([[""], [NaN], ["a word"], [null], [undefined]])(
    "a non-number (%j) becomes 16",
    (value) => {
      expect(clampFontSize(value)).toBe(16);
    },
  );
});
