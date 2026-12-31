import { describe, expect, it } from "vitest";
import {
  maxPriceUnit,
  parseMaxPrice,
  setCurrency,
  setMaxPrice,
} from "@/web/price-check/trade/max-price";
import { convertPrice, otherPrices } from "@/web/price-check/trade/price-units";
import type { ItemFilters } from "@/web/price-check/filters/interfaces";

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

const RATES = { exalted: 300, chaos: 40 };

describe("convertPrice", () => {
  it.each([
    [20, "div", "ex", 6000],
    [75, "ex", "div", 0.25],
    [1, "chaos", "ex", 7.5],
    [5, "ex", "ex", 5],
  ] as const)("%d %s is in %s: %d", (amount, from, to, expected) => {
    expect(convertPrice(amount, from, to, RATES)).toBe(expected);
  });

  it("gives nothing when a rate is missing", () => {
    expect(convertPrice(1, "div", "ex", { chaos: 40 })).toBeNull();
    expect(convertPrice(1, "chaos", "div", { exalted: 300 })).toBeNull();
    expect(convertPrice(1, "div", "ex", { exalted: 0 })).toBeNull();
  });
});

describe("otherPrices", () => {
  it("gives a listing's price in the other core currencies", () => {
    expect(otherPrices(3, "exalted", RATES)).toEqual([
      { amount: 0.01, unit: "div" },
      { amount: 0.4, unit: "chaos" },
    ]);
  });

  it("gives another currency in divines first, when its worth is known", () => {
    expect(otherPrices(5, "regal", RATES, () => 0.01)).toEqual([
      { amount: 0.05, unit: "div" },
      { amount: 15, unit: "ex" },
      { amount: 2, unit: "chaos" },
    ]);
  });

  it("leaves out what has no rate", () => {
    expect(otherPrices(3, "exalted", {})).toEqual([]);
    expect(otherPrices(3, "alch", RATES)).toEqual([]);
    expect(otherPrices(1, "divine", { chaos: 40 })).toEqual([
      { amount: 40, unit: "chaos" },
    ]);
  });
});

describe("setCurrency", () => {
  const trade = (currency: string | null, text: string) => {
    const filters: ItemFilters["trade"] = {
      offline: false,
      onlineInLeague: false,
      listingType: "available",
      listed: null,
      currency,
      collapseListings: "app",
      league: "Standard",
      maxPrice: null,
    };
    setMaxPrice(filters, text);
    return filters;
  };

  it("keeps the worth of the limit, and the typed number on the way back", () => {
    const filters = trade("exalted", "100");
    setCurrency(filters, "divine", RATES);
    expect(filters).toMatchObject({ currency: "divine", maxPrice: 0.334 });
    setCurrency(filters, "chaos", RATES);
    expect(filters.maxPrice).toBe(13.4);
    setCurrency(filters, "exalted", RATES);
    expect(filters.maxPrice).toBe(100);
  });

  it("rounds the limit up, so a listing at its worth is still found", () => {
    const filters = trade("divine", "7");
    setCurrency(filters, "exalted", { exalted: 347.4 });
    expect(filters.maxPrice).toBe(2440);
    setCurrency(filters, "exalted", { exalted: 300 });
    expect(filters.maxPrice).toBe(2100);
  });

  it("drops the limit while its worth is unknown, and brings it back", () => {
    const filters = trade("divine", "2");
    setCurrency(filters, "chaos", {});
    expect(filters.maxPrice).toBeNull();
    setCurrency(filters, "divine", {});
    expect(filters.maxPrice).toBe(2);
  });

  it("an invalid text leaves the filters as they are, so nothing searches again", () => {
    const filters = trade("exalted", "abc");
    expect(filters).not.toHaveProperty("typedMaxPrice");
  });

  it("a cleared limit stays cleared", () => {
    const filters = trade("divine", "2");
    setMaxPrice(filters, "");
    setCurrency(filters, "chaos", RATES);
    expect(filters.maxPrice).toBeNull();
  });
});
