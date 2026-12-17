import { describe, expect, it } from "vitest";
import { maxPriceUnit, parseMaxPrice } from "@/web/price-check/trade/max-price";

describe("parseMaxPrice", () => {
  it.each([
    ["150", 150],
    [" 2.5 ", 2.5],
    ["2,5", 2.5],
    ["", null],
    ["  ", null],
    ["0", null],
    ["-4", null],
    ["abc", null],
    ["1e999", null],
  ])("reads %j as %j", (text, expected) => {
    expect(parseMaxPrice(text)).toBe(expected);
  });
});

describe("maxPriceUnit", () => {
  it.each([
    ["chaos", "chaos"],
    ["divine", "div"],
    ["exalted", "ex"],
    ["exalted_divine", "ex"],
    [null, "ex"],
  ])("%j is counted in %s", (currency, unit) => {
    expect(maxPriceUnit(currency)).toBe(unit);
  });
});
