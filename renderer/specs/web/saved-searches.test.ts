import { describe, expect, it } from "vitest";
import { ItemRarity } from "@/parser/ParsedItem";
import {
  FilterTag,
  type StatFilter,
} from "@/web/price-check/filters/interfaces";
import type { PricingResult } from "@/web/price-check/trade/pathofexile-trade";
import {
  FOLDER_NAME_MAX,
  SAVED_SEARCHES_MAX,
  checkFrom,
  folderName,
  folderNames,
  importSearches,
  shownSearches,
  withFolder,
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

describe("folders", () => {
  it("a name is trimmed and cut to the limit; blank or not text is none", () => {
    expect(folderName("  Bows ")).toBe("Bows");
    expect(folderName("x".repeat(99))).toHaveLength(FOLDER_NAME_MAX);
    expect(folderName("   ")).toBeUndefined();
    expect(folderName(3)).toBeUndefined();
  });

  it("is set and cleared on one search", () => {
    const list = [saved("a", 1), saved("b", 2)];
    const set = withFolder(list, 2, " Bows ");
    expect(set[1].folder).toBe("Bows");
    expect(set[0]).toBe(list[0]);
    expect(withFolder(set, 2, "")[1]).not.toHaveProperty("folder");
  });

  it("lists the names in use once, sorted", () => {
    const list = ["b", undefined, "a", "b"].map((folder, i) => ({
      ...saved(`s${i}`, i),
      folder,
    }));
    expect(folderNames(list)).toEqual(["a", "b"]);
  });

  it("is kept from the config only as a usable name", () => {
    const result = validSavedSearches([
      { ...saved("a"), folder: " Bows " },
      { ...saved("b"), folder: 7 },
    ]);
    expect(result[0].folder).toBe("Bows");
    expect(result[1]).not.toHaveProperty("folder");
  });
});

describe("shownSearches", () => {
  const list = [
    { ...saved("z", 1), folder: "Z" },
    saved("plain", 2),
    { ...saved("a1", 3), folder: "A" },
    saved("other", 4, "Hardcore"),
    { ...saved("a2", 5), folder: "A" },
  ];
  const names = (league: string | undefined, all: boolean) =>
    shownSearches(list, league, all).map((s) => s.name);

  it("the league's searches: no folder first, then by folder name", () => {
    expect(names("Standard", false)).toEqual(["plain", "a1", "a2", "z"]);
  });

  it("every league on request, or while no league is known", () => {
    const all = ["plain", "other", "a1", "a2", "z"];
    expect(names("Standard", true)).toEqual(all);
    expect(names(undefined, false)).toEqual(all);
  });
});

describe("importSearches", () => {
  const text = (...entries: unknown[]) => JSON.stringify(entries);

  it("adds what is new after the saved ones", () => {
    const list = [saved("a", 1)];
    expect(
      importSearches(list, text(saved("a", 9), saved("b", 2), saved("b", 3))),
    ).toEqual({ list: [saved("a", 1), saved("b", 2)], added: 1, left: 0 });
  });

  it("gives an entry a free key when its time is taken", () => {
    const result = importSearches([saved("a", 1)], text(saved("b", 1)));
    expect(result?.list.map((s) => s.time)).toEqual([1, 0]);
  });

  it("stops at the maximum and says how many were left out", () => {
    const list = Array.from({ length: SAVED_SEARCHES_MAX - 1 }, (_, i) =>
      saved(`s${i}`, i),
    );
    const result = importSearches(list, text(saved("x", 100), saved("y", 101)));
    expect(result).toMatchObject({ added: 1, left: 1 });
    expect(result?.list).toHaveLength(SAVED_SEARCHES_MAX);
  });

  it("refuses text without a saved search", () => {
    for (const bad of ["", "nope", "{}", "[]", "[1,null]"]) {
      expect(importSearches([], bad)).toBeNull();
    }
    expect(importSearches([], " ".repeat(2_000_000))).toBeNull();
  });

  it("refuses a request nested deeper than a trade request is", () => {
    let deep: object = {};
    for (let i = 0; i < 50; i++) deep = { deep };
    const entry = { ...saved("a"), request: { query: deep } };
    expect(importSearches([], JSON.stringify([entry]))).toBeNull();
    expect(validSavedSearches([entry, saved("b")])).toHaveLength(1);
  });

  it("refuses a league that would change the address of the request", () => {
    for (const league of ["..", ".", "../whisper", "a?b", "%2e%2e", ".\t."]) {
      expect(importSearches([], text(saved("a", 1, league)))).toBeNull();
    }
    const own = saved("a", 1, "My League (PL123)");
    expect(importSearches([], text(own))?.added).toBe(1);
  });
});
