import { describe, expect, it } from "vitest";
import { ItemRarity } from "@/parser/ParsedItem";
import {
  FilterTag,
  type StatFilter,
} from "@/web/price-check/filters/interfaces";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-trade";
import {
  SAVED_SEARCHES_MAX,
  checkFrom,
  isSaved,
  previousPrice,
  shortStats,
  toggleSaved,
  validSavedSearches,
  withCheck,
  type SavedSearch,
  type SearchCheck,
  type TradeRequest,
} from "@/web/saved-searches/saved-search";

const request = (name: string) =>
  ({ query: { name }, sort: { price: "asc" } }) as unknown as TradeRequest;

const saved = (name: string, time = 1, league = "Standard"): SavedSearch => ({
  time,
  league,
  request: request(name),
  name,
  rarity: ItemRarity.Unique,
  stats: [],
  checks: [],
});

const check = (
  amount: number | null,
  currency = "divine",
  time = 1,
): SearchCheck => ({
  time,
  total: 4,
  inexact: false,
  price: amount === null ? null : { amount, currency },
  typical: true,
});

function listing(
  id: string,
  amount: number,
  currency: string,
  extra: Partial<PricingResult> = {},
): PricingResult {
  return {
    id,
    relativeDate: "",
    priceAmount: amount,
    priceCurrency: currency,
    isMine: false,
    hasNote: false,
    isInstantBuyout: false,
    accountName: `seller_${id}`,
    accountStatus: "online",
    ign: id,
    ...extra,
  };
}

const RATES = { exalted: 300, chaos: 40 };

describe("isSaved", () => {
  it("the same request body and league", () => {
    const list = [saved("a")];
    expect(isSaved(list, request("a"), "Standard")).toBe(true);
    expect(isSaved(list, request("a"), "Hardcore")).toBe(false);
    expect(isSaved(list, request("b"), "Standard")).toBe(false);
  });
});

describe("toggleSaved", () => {
  it("adds newest first and removes the same search again", () => {
    const one = toggleSaved([saved("a")], saved("b", 2));
    expect(one).toEqual([saved("b", 2), saved("a")]);
    expect(toggleSaved(one as SavedSearch[], saved("a", 9))).toEqual([
      saved("b", 2),
    ]);
  });

  it("says full instead of dropping the oldest", () => {
    const list = Array.from({ length: SAVED_SEARCHES_MAX }, (_, i) =>
      saved(`s${i}`, i),
    );
    expect(SAVED_SEARCHES_MAX).toBe(30);
    expect(toggleSaved(list, saved("new"))).toBe("full");
    // removing works on a full list
    expect(toggleSaved(list, saved("s0"))).toHaveLength(29);
  });
});

describe("withCheck", () => {
  it("keeps the last two checks of that search only", () => {
    const list = [saved("a", 1), saved("b", 2)];
    const once = withCheck(list, 2, check(12));
    const twice = withCheck(once, 2, check(9));
    const thrice = withCheck(twice, 2, check(7));
    expect(thrice[1].checks).toEqual([check(7), check(9)]);
    expect(thrice[0]).toBe(list[0]);
    expect(list[1].checks).toEqual([]);
  });
});

describe("checkFrom", () => {
  const search = { id: "q", result: ["a"], total: 25, inexact: true };

  it("the typical price when summarizeListings has one", () => {
    const results = [
      listing("a", 8, "divine"),
      listing("b", 9, "divine"),
      listing("c", 10, "divine"),
    ];
    expect(checkFrom(search, results, RATES, 5)).toEqual({
      time: 5,
      total: 25,
      inexact: true,
      price: { amount: 9, currency: "divine" },
      typical: true,
    });
  });

  it("else the cheapest listing that is not your own", () => {
    const results = [
      listing("a", 1, "divine", { isMine: true }),
      listing("b", 5, "exalted"),
    ];
    expect(checkFrom(search, results, RATES, 5)).toMatchObject({
      price: { amount: 5, currency: "exalted" },
      typical: false,
    });
  });

  it("no price when nothing matches", () => {
    expect(
      checkFrom({ ...search, total: 0, result: [] }, [], RATES, 5),
    ).toMatchObject({ total: 0, price: null });
  });
});

describe("previousPrice", () => {
  it("needs two priced checks", () => {
    expect(previousPrice([])).toBeNull();
    expect(previousPrice([check(9)])).toBeNull();
    expect(previousPrice([check(9), check(null)])).toBeNull();
  });

  it("the price of the check before, and whether it changed", () => {
    expect(previousPrice([check(9), check(12)])).toEqual({
      price: { amount: 12, currency: "divine" },
      changed: true,
    });
    expect(previousPrice([check(1), check(1, "exalted")])?.changed).toBe(true);
    expect(previousPrice([check(9), check(9)])?.changed).toBe(false);
  });
});

describe("shortStats", () => {
  const stat = (text: string, extra: Partial<StatFilter> = {}): StatFilter =>
    ({ text, disabled: false, ...extra }) as StatFilter;
  const roll = (min: number | "", max: number | "") =>
    ({ min, max }) as StatFilter["roll"];

  it("the enabled stats with their minimum, else maximum, in place of #", () => {
    expect(
      shortStats([
        stat("+# to maximum Life", { roll: roll(80, "") }),
        stat("#% increased Mana Cost", { roll: roll("", 10) }),
        stat("Ignored", { disabled: true }),
        stat("Has # Sockets", { option: { value: 2 } }),
        stat("# Empty Modifier"),
      ]),
    ).toEqual([
      "+80 to maximum Life",
      "10% increased Mana Cost",
      "Has 2 Sockets",
      "# Empty Modifier",
    ]);
  });

  it("leaves out what the search excludes: the item does not have it", () => {
    expect(
      shortStats([
        stat("Not", { tag: FilterTag.Not }),
        stat("Cannot load or fire Ammunition", {
          tag: FilterTag.Not,
          not: true,
        }),
        stat("+# to maximum Life", { roll: roll(80, "") }),
      ]),
    ).toEqual(["+80 to maximum Life"]);
  });
});

describe("validSavedSearches", () => {
  it("not a list is none", () => {
    expect(validSavedSearches(undefined)).toEqual([]);
    expect(validSavedSearches({})).toEqual([]);
  });

  it("drops unusable entries and checks, keeps at most 30", () => {
    const good = { ...saved("a"), checks: [check(1), check(2)] };
    const result = validSavedSearches([
      good,
      { ...saved("b"), request: "text" },
      { ...saved("c"), league: 3 },
      null,
      { ...saved("d"), stats: [1, "x"], checks: [{ time: "x" }, check(null)] },
      { ...saved("e"), checks: [check(1), check(2), check(3)] },
    ]);
    expect(result).toEqual([
      good,
      { ...saved("d"), stats: ["x"], checks: [check(null)] },
      { ...saved("e"), checks: [check(1), check(2)] },
    ]);
    const many = Array.from({ length: 40 }, (_, i) => saved(`s${i}`, i));
    expect(validSavedSearches(many)).toHaveLength(SAVED_SEARCHES_MAX);
  });
});
