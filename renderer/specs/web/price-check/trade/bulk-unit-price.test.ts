import { describe, expect, it } from "vitest";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-bulk";
import {
  asFraction,
  medianUnitPrice,
} from "@/web/price-check/trade/bulk-unit-price";

const row = (exchangeAmount: number, itemAmount: number) =>
  ({ exchangeAmount, itemAmount }) as PricingResult;

describe("medianUnitPrice", () => {
  it("takes the middle price of an odd count", () => {
    expect(medianUnitPrice([row(1, 1), row(5, 1), row(3, 1)])).toMatchObject({
      price: 3,
      count: 3,
    });
  });

  it("takes the mean of the two middle prices of an even count", () => {
    expect(
      medianUnitPrice([row(1, 1), row(2, 1), row(4, 1), row(9, 1)]),
    ).toMatchObject({ price: 3, count: 4 });
  });

  it("gives the price of one row", () => {
    expect(medianUnitPrice([row(7, 2)])).toMatchObject({
      price: 3.5,
      count: 1,
    });
  });

  it("gives nothing without a loaded row", () => {
    expect(medianUnitPrice([])).toBeNull();
    expect(medianUnitPrice([undefined, undefined])).toBeNull();
  });

  it("skips placeholder rows", () => {
    expect(medianUnitPrice([row(2, 1), undefined, row(4, 1)])).toMatchObject({
      price: 3,
      count: 2,
    });
  });

  it("skips rows with an amount of zero", () => {
    expect(medianUnitPrice([row(0, 1), row(1, 0), row(6, 2)])).toMatchObject({
      price: 3,
      count: 1,
    });
    expect(medianUnitPrice([row(0, 1), row(1, 0)])).toBeNull();
  });

  it("does not depend on the order of the rows", () => {
    expect(medianUnitPrice([row(9, 1), row(1, 1), row(4, 1)])?.price).toBe(4);
  });

  it("is not moved by a price fixer", () => {
    expect(
      medianUnitPrice([row(1, 100), row(5, 1), row(6, 1), row(7, 1)])?.price,
    ).toBe(5.5);
  });

  it("rounds like the price column", () => {
    expect(medianUnitPrice([row(1, 3)])?.price).toBe(0.3333);
  });

  it("gives the ends of the range and counts each seller once", () => {
    const by = (accountName: string, amount: number) => ({
      ...row(amount, 3),
      accountName,
    });
    expect(medianUnitPrice([by("a", 1), by("b", 3), by("a", 9)])).toMatchObject(
      { low: 0.3333, high: 3, sellers: 2 },
    );
  });
});

describe("asFraction", () => {
  it.each([
    [20, "20"],
    [3.5, "7/2"],
    [0.3333, "1/3"],
    [2.6667, "8/3"],
    [0.01, "1/100"],
  ])("%d is %s", (price, text) => {
    expect(asFraction(price)).toBe(text);
  });

  it("keeps a cheap price within half a percent, from the price before rounding", () => {
    const exact = medianUnitPrice([row(1, 7000)])!.exact;
    const [amount, per] = asFraction(exact)!.split("/").map(Number);
    expect(Math.abs(amount / per - 1 / 7000)).toBeLessThan((1 / 7000) * 0.005);
  });

  it("gives nothing for a price too small to write as a fraction", () => {
    expect(asFraction(1e-9)).toBeNull();
  });

  it("gives nothing for a price rounded to zero", () => {
    expect(asFraction(0)).toBeNull();
  });
});
