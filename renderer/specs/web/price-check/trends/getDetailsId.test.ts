/**
 * The price lookup key of an item: poe.ninja names and variants, in English
 * whatever the client language.
 */
import fs from "fs";
import path from "path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { createTestItem, makeCalcStat } from "@specs/helper";
import { RareMap } from "@specs/Parser/items";
import { init, ITEM_BY_REF } from "@/assets/data";
import { CONVERT_CURRENCY } from "@/web/price-check/trade/common";
import { ItemCategory, ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import {
  getCurrencyDetailsId,
  getDetailsId,
  isValuableBasetype,
} from "@/web/price-check/trends/getDetailsId";

const LANGUAGES = fs
  .readdirSync(path.resolve(__dirname, "../../../../public/data"), {
    withFileTypes: true,
  })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const item = (changes: Partial<ParsedItem>): ParsedItem => ({
  ...createTestItem(),
  ...changes,
});
const unique = (name: string, category: ItemCategory) =>
  item({
    rarity: ItemRarity.Unique,
    category,
    info: ITEM_BY_REF("UNIQUE", name)![0],
  });

describe("getCurrencyDetailsId", () => {
  it.each(LANGUAGES)(
    "keys currency by its English name in %s",
    async (lang) => {
      setupTests();
      await init(lang);
      expect(getCurrencyDetailsId("exalted")).toEqual({
        ns: "ITEM",
        name: "Exalted Orb",
        variant: undefined,
      });
      expect(getCurrencyDetailsId("divine").name).toBe("Divine Orb");
      expect(getCurrencyDetailsId("no price")).toEqual({
        ns: "nan ns",
        name: "nan item",
        variant: undefined,
      });
    },
  );

  it.each(Object.entries(CONVERT_CURRENCY))(
    "finds %s by its short name %s",
    async (tradeId, short) => {
      setupTests();
      await init("en");
      expect(getCurrencyDetailsId(short)).toEqual(
        getCurrencyDetailsId(tradeId),
      );
      expect(getCurrencyDetailsId(short).ns).toBe("ITEM");
    },
  );

  it("covers 10 languages, without Italian", () => {
    expect(LANGUAGES).toHaveLength(10);
    expect(LANGUAGES).not.toContain("it");
  });
});

describe("getDetailsId", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("keys a unique by name, with its base as variant", () => {
    expect(getDetailsId(unique("Andvarius", ItemCategory.Ring))).toEqual({
      ns: "UNIQUE",
      name: "Andvarius",
      variant: "Gold Ring",
    });
    const flask = unique("Blood of the Warrior", ItemCategory.Flask);
    expect(getDetailsId(flask)?.variant).toBeUndefined();
    const relic = unique("The Burden of Leadership", ItemCategory.SanctumRelic);
    expect(getDetailsId(relic)?.variant).toBe("Relic");
  });

  it.each([
    ["a gem", ItemRarity.Normal, ItemCategory.Gem],
    ["a rare ring", ItemRarity.Rare, ItemCategory.Ring],
    ["currency", ItemRarity.Normal, ItemCategory.Currency],
  ])("keys %s by name alone", (_, rarity, category) => {
    expect(getDetailsId(item({ rarity, category }))).toEqual({
      ns: "ITEM",
      name: "test",
      variant: undefined,
    });
  });

  it("has no key for an unidentified unique it cannot name", () => {
    const parsed = item({ rarity: ItemRarity.Unique, isUnidentified: true });
    expect(getDetailsId(parsed)).toBeUndefined();
  });

  it("keys waystones by tier, and tablets by rarity", () => {
    const waystone = parseClipboard(RareMap.rawText)._unsafeUnwrap();
    expect(getDetailsId(waystone)).toEqual({
      ns: "ITEM",
      name: "Waystone (Tier 14)",
      variant: "T14, Gen-18",
    });
    const uniqueMap = item({
      rarity: ItemRarity.Unique,
      category: ItemCategory.Map,
      mapTier: 15,
    });
    expect(getDetailsId(uniqueMap)?.variant).toBe("T15");

    const tablet = (rarity: ItemRarity) =>
      getDetailsId(item({ rarity, category: ItemCategory.Tablet }))?.variant;
    expect(tablet(ItemRarity.Rare)).toBe("Rare");
    expect(tablet(ItemRarity.Magic)).toBe("Magic");
  });

  it("keys a Filled Coffin without a stat by its name", () => {
    const coffin = item({
      itemLevel: 82,
      info: { ...createTestItem().info, refName: "Filled Coffin" },
      statsByType: [],
    });
    expect(getDetailsId(coffin)).toEqual({
      ns: "ITEM",
      name: "Filled Coffin",
      variant: undefined,
    });
  });

  it("keys a Filled Coffin by its stat and an item level bracket", () => {
    const log = vi.spyOn(console, "log");
    const coffin = item({
      itemLevel: 82,
      info: { ...createTestItem().info, refName: "Filled Coffin" },
      statsByType: [makeCalcStat("# to maximum Life", 40)],
    });
    expect(getDetailsId(coffin)).toEqual({
      ns: "ITEM",
      name: "40 to maximum Life",
      variant: "80",
    });
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ["a rare body armour", ItemRarity.Rare, ItemCategory.BodyArmour, true],
    ["a unique body armour", ItemRarity.Unique, ItemCategory.BodyArmour, false],
    ["a normal quiver", ItemRarity.Normal, ItemCategory.Quiver, true],
    ["currency", ItemRarity.Normal, ItemCategory.Currency, false],
    ["no category", ItemRarity.Rare, undefined, false],
  ])("isValuableBasetype: %s", (_, rarity, category, valuable) => {
    expect(isValuableBasetype(item({ rarity, category }))).toBe(valuable);
  });
});
