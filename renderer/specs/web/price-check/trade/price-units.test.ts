import { describe, expect, it } from "vitest";
import { priceIn } from "@/web/price-check/trade/price-units";
import type { DivineRates } from "@/web/currency-rates/rows";

// one Divine Orb is 300 Exalted Orbs or 60 Chaos Orbs
const RATES = { exalted: 300, chaos: 60 } as DivineRates;
// the price data gives a currency's worth in Divine Orbs
const worthOf = (currency: string) =>
  ({ "regal": 0.001, "G. regal": 0.01 })[currency];

describe("priceIn", () => {
  it("is the amount itself in the listing's own unit", () => {
    expect(priceIn("ex", 5, "exalted", RATES)).toBe(5);
    expect(priceIn("div", 2, "divine", RATES)).toBe(2);
  });

  it("converts between the three core currencies", () => {
    expect(priceIn("ex", 1, "divine", RATES)).toBe(300);
    expect(priceIn("div", 30, "chaos", RATES)).toBeCloseTo(0.5);
    expect(priceIn("chaos", 300, "exalted", RATES)).toBeCloseTo(60);
  });

  it("converts another currency through its worth in the price data, also by its short name", () => {
    expect(priceIn("ex", 1, "regal", RATES, worthOf)).toBeCloseTo(0.3);
    expect(priceIn("ex", 2, "G. regal", RATES, worthOf)).toBeCloseTo(6);
    expect(priceIn("chaos", 1, "regal", RATES, worthOf)).toBeCloseTo(0.06);
  });

  it("does not round: 1 regal is 0.33349 and not 0.333", () => {
    expect(
      priceIn(
        "ex",
        1,
        "regal",
        { exalted: 333.49, chaos: 60 } as DivineRates,
        worthOf,
      ),
    ).toBeCloseTo(0.33349, 6);
  });

  it("is undefined for a currency of unknown worth, a missing rate and a listing without a price", () => {
    expect(priceIn("ex", 1, "mystery", RATES, worthOf)).toBeUndefined();
    expect(priceIn("ex", 1, "no price", RATES, worthOf)).toBeUndefined();
    expect(priceIn("ex", 1, "divine", {} as DivineRates)).toBeUndefined();
    expect(priceIn("ex", 0, "divine", RATES)).toBeUndefined();
  });
});
