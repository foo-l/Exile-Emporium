import { init } from "@/assets/data";
import { ItemCategory, ParsedItem } from "@/parser";
import { recalculateItemProperties } from "@/parser/calc-base";
import { ModifierType } from "@/parser/modifiers";
import { createTestItem, makeCalcStat } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";

// Weapons: augment.test.ts checks physical damage through saved augments on a bow.
describe("recalculateItemProperties", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function edited(
    props: Partial<ParsedItem>,
    addedRef: string,
  ): [ParsedItem, ParsedItem] {
    const oldItem = {
      ...createTestItem(),
      category: ItemCategory.BodyArmour,
      ...props,
    };
    const newItem = {
      ...structuredClone(oldItem),
      statsByType: [
        makeCalcStat(addedRef, 20, { type: ModifierType.AddedAugment }),
      ],
    };
    return [newItem, oldItem];
  }

  it("raises armour by an added 20% increased Armour", () => {
    const [newItem, oldItem] = edited(
      { armourAR: 3075 },
      "#% increased Armour",
    );

    recalculateItemProperties(newItem, oldItem);

    expect(newItem.armourAR).toBeCloseTo(3690);
  });

  it("keeps the quality bonus when it takes the base back out", () => {
    const [newItem, oldItem] = edited(
      { armourAR: 1200, quality: 20 },
      "#% increased Armour",
    );

    recalculateItemProperties(newItem, oldItem);

    // base 1200 / 1.2 = 1000, then 1000 * 1.2 (added) * 1.2 (quality)
    expect(newItem.armourAR).toBeCloseTo(1440);
  });

  it.each([
    ["armourEV", "#% increased Evasion Rating"],
    ["armourES", "#% increased Energy Shield"],
    ["armourRW", "#% increased Runic Ward"],
    ["armourBLOCK", "#% increased Block chance"],
  ] as const)("recalculates %s", (prop, addedRef) => {
    const [newItem, oldItem] = edited({ [prop]: 100 }, addedRef);

    recalculateItemProperties(newItem, oldItem);

    expect(newItem[prop]).toBeCloseTo(120);
  });

  it("leaves the item alone when the category changed", () => {
    const [newItem, oldItem] = edited(
      { armourAR: 3075 },
      "#% increased Armour",
    );
    newItem.category = ItemCategory.Helmet;

    recalculateItemProperties(newItem, oldItem);

    expect(newItem.armourAR).toBe(3075);
  });
});
