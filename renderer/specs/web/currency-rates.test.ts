import { describe, expect, it } from "vitest";
import { rateRows } from "@/web/currency-rates/rows";
import { roundRate } from "@/web/currency-rates/round-rate";

describe("roundRate", () => {
  it("rounds to a whole number, as the price check's title bar does", () => {
    expect(roundRate(137.4)).toBe(137);
    expect(roundRate(137.5)).toBe(138);
  });
});

describe("rateRows", () => {
  it("gives the two Divine rows and the derived Exalted row when both rates exist", () => {
    expect(rateRows({ exalted: 300, chaos: 600 })).toEqual([
      { from: "div", to: "exalted", amount: 300 },
      { from: "div", to: "chaos", amount: 600 },
      { from: "exalted", to: "chaos", amount: 2 },
    ]);
  });

  it("rounds each amount", () => {
    expect(rateRows({ exalted: 123.6, chaos: 40.2 })).toContainEqual({
      from: "div",
      to: "exalted",
      amount: 124,
    });
    expect(rateRows({ exalted: 123.6, chaos: 40.2 })).toContainEqual({
      from: "div",
      to: "chaos",
      amount: 40,
    });
  });

  it("writes the derived row the other way round when an Exalted Orb is worth less than a Chaos Orb", () => {
    expect(rateRows({ exalted: 300, chaos: 40 }).at(-1)).toEqual({
      from: "chaos",
      to: "exalted",
      amount: 8,
    });
  });

  it("leaves out the rows whose rate is missing", () => {
    expect(rateRows({ exalted: 300 })).toEqual([
      { from: "div", to: "exalted", amount: 300 },
    ]);
    expect(rateRows({ chaos: 40 })).toEqual([
      { from: "div", to: "chaos", amount: 40 },
    ]);
  });

  it("gives no rows without rates, and ignores values that are not a positive number", () => {
    expect(rateRows({})).toEqual([]);
    expect(rateRows({ exalted: 0, chaos: Number.NaN })).toEqual([]);
    expect(rateRows({ exalted: -3, chaos: Infinity })).toEqual([]);
  });
});
