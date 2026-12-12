import { describe, expect, it } from "vitest";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-bulk";
import { medianUnitPrice } from "@/web/price-check/trade/bulk-unit-price";

const row = (exchangeAmount: number, itemAmount: number) =>
  ({ exchangeAmount, itemAmount }) as PricingResult;

describe("medianUnitPrice", () => {
  it("takes the middle price of an odd count", () => {
    expect(medianUnitPrice([row(1, 1), row(5, 1), row(3, 1)])).toEqual({
      price: 3,
      count: 3,
    });
  });

  it("takes the mean of the two middle prices of an even count", () => {
    expect(
      medianUnitPrice([row(1, 1), row(2, 1), row(4, 1), row(9, 1)]),
    ).toEqual({ price: 3, count: 4 });
  });

  it("gives the price of one row", () => {
    expect(medianUnitPrice([row(7, 2)])).toEqual({ price: 3.5, count: 1 });
  });

  it("gives nothing without a loaded row", () => {
    expect(medianUnitPrice([])).toBeNull();
    expect(medianUnitPrice([undefined, undefined])).toBeNull();
  });

  it("skips placeholder rows", () => {
    expect(medianUnitPrice([row(2, 1), undefined, row(4, 1)])).toEqual({
      price: 3,
      count: 2,
    });
  });

  it("skips rows with an amount of zero", () => {
    expect(medianUnitPrice([row(0, 1), row(1, 0), row(6, 2)])).toEqual({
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
});
