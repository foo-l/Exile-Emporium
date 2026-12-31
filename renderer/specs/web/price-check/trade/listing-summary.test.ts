import { describe, it, expect } from "vitest";
import {
  priceRange,
  summarizeListings,
} from "@/web/price-check/trade/listing-summary";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-trade";

type Group = PricingResult & { listedTimes: number };

let n = 0;
function group(
  amount: number,
  currency = "exalted",
  extra: Partial<Group> = {},
): Group {
  n += 1;
  return {
    id: `id${n}`,
    relativeDate: "1 h",
    priceAmount: amount,
    priceCurrency: currency,
    isMine: false,
    hasNote: true,
    isInstantBuyout: false,
    accountName: `seller${n}`,
    accountStatus: "online",
    ign: `char${n}`,
    listedTimes: 1,
    ...extra,
  };
}
const exalted = (...amounts: number[]) => amounts.map((a) => group(a));

describe("summarizeListings", () => {
  it("no figure under three counted sellers", () => {
    expect(summarizeListings([], {})).toBeNull();
    expect(summarizeListings(exalted(1, 2), {})).toBeNull();
    expect(summarizeListings(exalted(1, 2, 3), {})?.sellers).toBe(3);
  });

  it("a seller counts once, at their lowest price", () => {
    const rows = [
      group(1, "exalted", { accountName: "a" }),
      group(2, "exalted", { accountName: "a" }),
      group(3, "exalted", { accountName: "a" }),
    ];
    expect(summarizeListings(rows, {})).toBeNull();
    const more = [...rows, ...exalted(5, 6)];
    expect(summarizeListings(more, {})).toMatchObject({ sellers: 3 });
    expect(summarizeListings(more, {})!.typical.priceAmount).toBe(5);
  });

  it("own, gone, unpriced, stack and offline listings are not counted; offline instant buyout is", () => {
    const rows = [
      group(1, "exalted", { isMine: true }),
      group(1, "exalted", { gone: true }),
      group(0, "no price"),
      group(1, "exalted", { stackSize: 5 }),
      group(1, "exalted", { accountStatus: "offline" }),
      ...exalted(10, 11),
    ];
    expect(summarizeListings(rows, {})).toBeNull();
    const withBuyout = [
      ...rows,
      group(12, "exalted", { accountStatus: "offline", isInstantBuyout: true }),
    ];
    expect(summarizeListings(withBuyout, {})).toMatchObject({ sellers: 3 });
  });

  it("only the first ten sellers count", () => {
    const rows = exalted(...Array.from({ length: 14 }, (_, i) => i + 1));
    const summary = summarizeListings(rows, {})!;
    expect(summary.sellers).toBe(10);
    expect(summary.typical.priceAmount).toBe(6);
  });

  it("the typical price is the upper middle", () => {
    expect(
      summarizeListings(exalted(1, 2, 3, 4), {})!.typical.priceAmount,
    ).toBe(3);
    expect(
      summarizeListings(exalted(1, 2, 3, 4, 5), {})!.typical.priceAmount,
    ).toBe(3);
  });

  it("listings under half the typical price are outliers; exactly half is not", () => {
    const rows = exalted(1, 2, 11, 12, 14, 15);
    const summary = summarizeListings(rows, {})!;
    expect(summary.typical.priceAmount).toBe(12);
    expect([...summary.outliers]).toEqual([rows[0].id, rows[1].id]);
    const half = exalted(6, 12, 12);
    expect(summarizeListings(half, {})!.outliers.size).toBe(0);
  });

  it("one currency compares amounts without any rate", () => {
    const rows = [group(1, "regal"), group(10, "regal"), group(11, "regal")];
    const summary = summarizeListings(rows, {})!;
    expect(summary.typical.priceCurrency).toBe("regal");
    expect(summary.outliers.size).toBe(1);
  });

  it("mixed divine, exalted and chaos compare through the rates, and the typical price is the listing itself", () => {
    const rows = [
      group(1, "exalted"),
      group(250, "exalted"),
      group(1, "divine"),
      group(300, "chaos"),
    ];
    const summary = summarizeListings(rows, { exalted: 200, chaos: 400 })!;
    // in divines: 0.005, 0.75, 1, 1.25
    expect(summary.typical).toBe(rows[2]);
    expect([...summary.outliers]).toEqual([rows[0].id]);
    expect(summary.low).toBe(rows[0]);
    expect(summary.high).toBe(rows[1]);
  });

  it("a mix without a rate, or too small without the unknown currency, gives no figure", () => {
    const mixed = [group(1, "exalted"), group(2, "divine"), group(3, "chaos")];
    expect(summarizeListings(mixed, {})).toBeNull();
    expect(summarizeListings(mixed, { exalted: 200 })).toBeNull();
    expect(summarizeListings(mixed, { exalted: 200, chaos: 0 })).toBeNull();
    const other = [group(1, "exalted"), group(2, "divine"), group(3, "aug")];
    expect(summarizeListings(other, { exalted: 200, chaos: 400 })).toBeNull();
    // many divine listings do not hide that the exalted ones cannot be compared
    const divines = [1, 2, 3].map((a) => group(a, "divine"));
    expect(summarizeListings([group(1), ...divines], {})).toBeNull();
  });

  it("a mix with a currency of known worth counts it", () => {
    const rows = [group(100), group(1, "divine"), group(20, "G. regal")];
    const worthOf = (currency: string) =>
      currency === "G. regal" ? 0.04 : undefined;
    const summary = summarizeListings(rows, { exalted: 200 }, worthOf)!;
    // in divines: 0.5, 1, 0.8
    expect(summary.typical).toBe(rows[2]);
    expect(summary.sellers).toBe(3);
  });

  it("a mix leaves out the listing in a currency of unknown worth", () => {
    const rows = [group(1, "regal"), ...exalted(100, 200), group(2, "divine")];
    const summary = summarizeListings(rows, { exalted: 200 })!;
    expect(summary.typical).toBe(rows[2]);
    expect(summary.sellers).toBe(3);
  });
});

describe("priceRange", () => {
  it("leaves out the currency that is already shown", () => {
    expect(priceRange(group(1), group(15), "exalted")).toBe("1\u201315");
  });

  it("names one currency that is not the one shown", () => {
    expect(priceRange(group(1), group(300), "divine")).toBe(
      "1\u2013300 exalted",
    );
  });

  it("names both currencies when they differ", () => {
    expect(priceRange(group(1), group(1.5, "divine"), "divine")).toBe(
      "1 exalted \u2013 1.5 divine",
    );
  });

  it("is one figure when every price is the same", () => {
    expect(priceRange(group(5), group(5), "exalted")).toBe("5");
  });
});
