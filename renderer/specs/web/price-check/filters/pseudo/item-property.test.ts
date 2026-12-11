import { ParsedItem } from "@/parser/ParsedItem";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestItem, makeCalcStat } from "@specs/helper";
import { ItemCategory, parseClipboard } from "@/parser";
import {
  ArmourHighValueRareItem,
  NormalShield,
  UniqueItem,
} from "@specs/Parser/items";
import { filterItemProp } from "@/web/price-check/filters/pseudo/item-property";
import { FiltersCreationContext } from "@/web/price-check/filters/create-stat-filters";
import { FilterTag, StatFilter } from "@/web/price-check/filters/interfaces";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

describe("Weapon prop tests", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("should do nothing if no weapon stats", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: false,
      category: ItemCategory.FishingRod,
    };

    const ctx = {
      item,
      searchInRange: 10,
      filters: [],
      statsByType: [],
    };
    filterItemProp(ctx);

    expect(ctx.filters).toHaveLength(0);
  });

  it("should do add props if it has them", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: false,
      category: ItemCategory.FishingRod,
      weaponAS: 1.0,
      weaponCRIT: 4,
      weaponPHYSICAL: 100,
      weaponRELOAD: 100,
      weaponSPIRIT: 100,
    };

    const ctx: FiltersCreationContext = {
      item,
      searchInRange: 10,
      filters: [],
      statsByType: [],
    };
    filterItemProp(ctx);

    expect(ctx.filters).toHaveLength(5);
    const filters = ctx.filters.reduce<Record<string, StatFilter>>((d, el) => {
      d[el.tradeId[0]] = el;
      return d;
    }, {});

    expect(filters["item.physical_dps"].roll?.value).toBe(120);
    expect(filters["item.aps"].roll?.value).toBe(1);
    expect(filters["item.crit"].roll?.value).toBe(4);
    expect(filters["item.reload_time"].roll?.value).toBe(100);
    expect(filters["item.spirit"].roll?.value).toBe(100);
  });

  it("should keep 2 sig figs of crit", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: false,
      category: ItemCategory.FishingRod,
      weaponCRIT: 15.95,
      statsByType: [
        makeCalcStat("#% to Critical Hit Chance", 4.95, {
          roll: { min: 4.41, max: 5 },
          tier: 1,
        }),
      ],
    };

    const ctx: FiltersCreationContext = {
      item,
      searchInRange: 10,
      filters: [],
      statsByType: [],
    };
    filterItemProp(ctx);

    expect(ctx.filters).toHaveLength(1);
    expect(ctx.filters[0].roll?.value).toBe(15.95);
  });

  it("should keep dp on attack speed", () => {
    const item: ParsedItem = {
      ...createTestItem(),
      isUnidentified: false,
      category: ItemCategory.FishingRod,
      weaponAS: 1.35,
      statsByType: [
        makeCalcStat("#% increased Attack Speed", 15, {
          roll: { min: 14, max: 16 },
          tier: 2,
        }),
      ],
    };

    const ctx: FiltersCreationContext = {
      item,
      searchInRange: 10,
      filters: [],
      statsByType: [],
    };
    filterItemProp(ctx);

    expect(ctx.filters).toHaveLength(1);
    expect(ctx.filters[0].roll?.value).toBe(1.35);
  });
});

function propFilters(item: ParsedItem) {
  const ctx: FiltersCreationContext = {
    item,
    searchInRange: 10,
    filters: [],
    statsByType: item.statsByType,
  };
  filterItemProp(ctx);
  return ctx;
}

function byTradeId(filters: StatFilter[]) {
  return Object.fromEntries(filters.map((f) => [f.tradeId[0], f]));
}

describe("Weapon DPS props", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("adds cold damage to elemental and total DPS", () => {
    const { filters } = propFilters({
      ...createTestItem(),
      category: ItemCategory.Crossbow,
      weaponAS: 2,
      weaponPHYSICAL: 100,
      weaponELEMENTAL: 15,
      weaponCOLD: 15,
    });
    const byId = byTradeId(filters);

    // physical at quality 20: 100 x 1.2 x 2 aps; elemental: 15 x 2 aps
    expect(byId["item.physical_dps"].roll?.value).toBe(240);
    expect(byId["item.elemental_dps"].roll?.value).toBe(30);
    expect(byId["item.total_dps"].roll?.value).toBe(270);
    expect(byId["item.total_dps"].disabled).toBe(false);
    // 30 / 270 is below the 15% share that makes elemental DPS worth searching
    expect(byId["item.elemental_dps"]).toMatchObject({
      disabled: true,
      hidden: "filters.hide_ele_dps",
    });
    expect(
      Object.keys(byId["item.elemental_dps"].additionalInfo!.elementalInfo!),
    ).toEqual(["item.has_elemental_cold_affix", "item.has_elemental_affix"]);
  });

  // bug: roundRoll truncates 2.07 * 100 = 206.99999999999997, so the filter shows 2.06
  it.fails("shows 2.07 attacks per second as 2.07", () => {
    const { filters } = propFilters({
      ...createTestItem(),
      category: ItemCategory.Crossbow,
      weaponAS: 2.07,
    });

    expect(byTradeId(filters)["item.aps"].roll?.value).toBe(2.07);
  });
});

describe("Armour props", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("folds the armour modifiers into one enabled Armour filter", () => {
    const item = parseClipboard(
      ArmourHighValueRareItem.rawText,
    )._unsafeUnwrap();
    const ctx = propFilters(item);

    expect(
      ctx.filters.map((f) => [
        f.statRef,
        f.tradeId,
        f.tag,
        f.roll?.value,
        f.disabled,
      ]),
    ).toEqual([
      ["Armour: #", ["item.armour"], FilterTag.Property, 3075, false],
    ]);
    // the armour modifiers get no filters of their own, Strength still does
    expect(ctx.statsByType.map((calc) => calc.stat.ref)).toEqual([
      "# to Strength",
      "#% increased Duration of Bleeding on You",
      "Hits against you have #% reduced Critical Damage Bonus",
    ]);
  });

  it("searches the quality 20 armour of a quality 0 base", () => {
    const { filters } = propFilters({
      ...createTestItem(),
      category: ItemCategory.BodyArmour,
      quality: 0,
      armourAR: 100,
    });

    // 100 x (1 + 20 / 100)
    expect(filters[0].roll?.value).toBe(120);
  });

  it("adds a disabled Block filter for a shield", () => {
    const item = parseClipboard(NormalShield.rawText)._unsafeUnwrap();

    // armour 71 and evasion 64 at quality 20, rounded down
    expect(
      propFilters(item).filters.map((f) => [
        f.statRef,
        f.roll?.value,
        f.disabled,
      ]),
    ).toEqual([
      ["Armour: #", 85, false],
      ["Evasion Rating: #", 76, false],
      ["Block: #%", 25, true],
    ]);
  });

  it("gives a unique armour piece no property filters", () => {
    const item = parseClipboard(UniqueItem.rawText)._unsafeUnwrap();

    expect(item.armourES).toBeUndefined();
    expect(propFilters(item).filters).toEqual([]);
  });
});
