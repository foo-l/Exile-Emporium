import { ItemRarity, ParsedItem } from "@/parser/ParsedItem";
import { ItemCategory } from "@/parser/meta";
import {
  areaLevelByAscendancyPoints,
  ascendancyPointsByAreaLevel,
  createFilters,
} from "@/web/price-check/filters/create-item-filters";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestCreateOptions, createTestItem } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { RareItem } from "@specs/Parser/items";

describe("unidentified item tests", () => {
  it("should not have unid filter if identified", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: false,
    };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.unidentified).toBeUndefined();
  });

  it("should have unid filter if unidentified", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: true,
    };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.unidentified).toBeTruthy();
    expect(res.unidentifiedTier).toBeUndefined();
  });

  it("should have unid tier filter if unidentified is tiered", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: true,
      unidentifiedTier: 4,
    };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.unidentified).toBeUndefined();
    expect(res.unidentifiedTier).toBeTruthy();
    expect(res.unidentifiedTier!.value).toBe(4);
  });

  it.each([
    [ItemRarity.Magic, true],
    [ItemRarity.Rare, true],
    [ItemRarity.Unique, false],
  ])("#. Should be enabled by default only on uniques", (rarity, disabled) => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: true,
      rarity,
    };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.unidentified?.disabled).toBe(disabled);
  });

  it.each([
    [2, true],
    [3, true],
    [4, true],
    [5, false],
  ])("#. Should be enabled by default only on T5", (tier, disabled) => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: true,
      unidentifiedTier: tier,
    };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.unidentifiedTier!.value).toBe(tier);
    expect(res.unidentifiedTier!.disabled).toBe(disabled);
  });
});

describe("Ascendancy Points calcs", () => {
  it.each([
    ["Inscribed Ultimatum", 1, 1],
    ["Inscribed Ultimatum", 23, 1],
    ["Inscribed Ultimatum", 34, 1],
    ["Inscribed Ultimatum", 42, 1],
    ["Inscribed Ultimatum", 48, 1],
    ["Inscribed Ultimatum", 55, 1],
    ["Inscribed Ultimatum", 70, 2],
    ["Inscribed Ultimatum", 78, 3],
    ["Inscribed Ultimatum", 80, 3],
    ["Inscribed Ultimatum", 100, 3],
    ["Djinn Barya", 1, 1],
    ["Djinn Barya", 23, 1],
    ["Djinn Barya", 34, 1],
    ["Djinn Barya", 42, 1],
    ["Djinn Barya", 48, 2],
    ["Djinn Barya", 55, 2],
    ["Djinn Barya", 70, 3],
    ["Djinn Barya", 78, 4],
    ["Djinn Barya", 80, 4],
    ["Djinn Barya", 100, 4],
  ])(
    "#. Should return correct points for %s area level %d",
    (refName, areaLevel, expected) => {
      const res = ascendancyPointsByAreaLevel(refName, areaLevel);

      expect(res).toBe(expected);
    },
  );

  it.each([
    ["Inscribed Ultimatum", 0, 1],
    ["Inscribed Ultimatum", 1, 1],
    ["Inscribed Ultimatum", 2, 60],
    ["Inscribed Ultimatum", 3, 75],
    ["Inscribed Ultimatum", 4, 75],
    ["Inscribed Ultimatum", 5, 75],
    ["Djinn Barya", 0, 1],
    ["Djinn Barya", 1, 1],
    ["Djinn Barya", 2, 45],
    ["Djinn Barya", 3, 60],
    ["Djinn Barya", 4, 75],
    ["Djinn Barya", 5, 75],
  ])(
    "#. Should return correct area level for %s points %d",
    (refName, points, expected) => {
      const res = areaLevelByAscendancyPoints(refName, points);

      expect(res).toBe(expected);
    },
  );
});

describe("gem level filter", () => {
  function gem(gemLevel?: number): ParsedItem {
    const item = createTestItem();
    return {
      ...item,
      category: ItemCategory.Gem,
      gemLevel,
      info: { ...item.info, namespace: "GEM", gem: {} },
    };
  }

  it("is absent for a support gem, which has no level line", () => {
    const res = createFilters(gem(), createTestCreateOptions());

    expect(res.gemLevel).toBeUndefined();
  });

  it("is present for a gem with a level", () => {
    const res = createFilters(gem(20), createTestCreateOptions());

    expect(res.gemLevel).toEqual({ value: 20, disabled: false });
  });
});

describe("uncut gem level filter", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  // The parser reads uncut gems as Currency with a trade tag; only an item
  // with category UncutGem reaches createUncutGemFilters.
  function uncut(refName: string, gemLevel: number): ParsedItem {
    const item = createTestItem();
    return {
      ...item,
      category: ItemCategory.UncutGem,
      gemLevel,
      info: { ...item.info, refName },
    };
  }

  it.each([
    ["Uncut Skill Gem", 17, { value: 16, max: 18, disabled: false }],
    ["Uncut Skill Gem", 19, { value: 19, disabled: false }],
    ["Uncut Support Gem", 3, { value: 3, disabled: false }],
  ])("%s level %d searches %o", (refName, level, gemLevel) => {
    const res = createFilters(uncut(refName, level), createTestCreateOptions());

    expect(res.gemLevel).toEqual(gemLevel);
  });

  it("searches the English name only when useEn is on", async () => {
    await init("de");
    const item = uncut("Uncut Skill Gem", 19);
    const opts = createTestCreateOptions();

    expect(createFilters(item, opts).searchExact.baseTypeTrade).toBe(
      "Uncut Skill Gem",
    );
    expect(
      createFilters(item, { ...opts, useEn: false }).searchExact.baseTypeTrade,
    ).toBe("Ungeschnittene Fertigkeitengemme");
  });
});

describe("trial filters", () => {
  function trial(
    refName: string,
    areaLevel: number,
    ultimatumHint?: "Victorious",
  ): ParsedItem {
    const item = createTestItem();
    return {
      ...item,
      category: ItemCategory.Currency,
      areaLevel,
      trials: { numberOfTrials: 4, ultimatumHint },
      info: { ...item.info, refName },
    };
  }

  it("Inscribed Ultimatum: points from area level, hint off by default", () => {
    const res = createFilters(
      trial("Inscribed Ultimatum", 76, "Victorious"),
      createTestCreateOptions(),
    );

    expect(res.awardedAscendancyPoints).toEqual({ value: 3, disabled: false });
    expect(res.areaLevel).toEqual({ value: 76, disabled: false });
    expect(res.ultimatumHint).toEqual({ value: "Victorious", disabled: true });
  });

  it("Djinn Barya at area level 50 awards 2 points", () => {
    const res = createFilters(
      trial("Djinn Barya", 50),
      createTestCreateOptions(),
    );

    expect(res.awardedAscendancyPoints?.value).toBe(2);
    expect(res.ultimatumHint).toBeUndefined();
  });
});

describe("quality filter", () => {
  it.each([
    [ItemCategory.BodyArmour, ItemRarity.Normal, 23, false],
    [ItemCategory.BodyArmour, ItemRarity.Rare, 23, true],
    [ItemCategory.BodyArmour, ItemRarity.Normal, 20, undefined],
    [ItemCategory.Flask, ItemRarity.Magic, 20, true],
    [ItemCategory.Flask, ItemRarity.Magic, 21, false],
    [ItemCategory.Charm, ItemRarity.Magic, 9, true],
    [ItemCategory.Charm, ItemRarity.Magic, 10, false],
  ])("%s %s quality %d: disabled %s", (category, rarity, quality, disabled) => {
    const item = { ...createTestItem(), category, rarity, quality };

    const res = createFilters(item, createTestCreateOptions());

    expect(res.quality?.disabled).toBe(disabled);
  });
});

describe("stack size filter", () => {
  it.each([
    [5, true, false],
    [5, false, true],
    [1, true, true],
  ])(
    "stack of %d, stock filter %s: disabled %s",
    (value, activateStockFilter, disabled) => {
      const item: ParsedItem = {
        ...createTestItem(),
        category: ItemCategory.Currency,
        stackSize: { value, max: 20 },
      };

      const res = createFilters(item, {
        ...createTestCreateOptions(),
        activateStockFilter,
      });

      expect(res.stackSize).toEqual({ value, disabled });
    },
  );
});

describe("item status lines", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function filtersWith(statusLine: string) {
    const item = parseClipboard(
      `${RareItem.rawText}--------\n${statusLine}\n`,
    )._unsafeUnwrap();
    return createFilters(item, createTestCreateOptions());
  }

  it("Twice Corrupted searches twice corrupted items", () => {
    expect(filtersWith("Twice Corrupted").corrupted).toEqual({
      value: true,
      twice: true,
      exact: false,
    });
  });

  it("Unmodifiable drops the corrupted filter", () => {
    expect(filtersWith("Unmodifiable").corrupted).toBeUndefined();
  });

  it("Mirrored and Sanctified add enabled filters", () => {
    expect(filtersWith("Mirrored").mirrored).toEqual({ disabled: false });
    expect(filtersWith("Sanctified").sanctified).toEqual({ disabled: false });
  });
});
