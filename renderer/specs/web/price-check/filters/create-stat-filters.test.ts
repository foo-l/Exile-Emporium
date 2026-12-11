import { ItemRarity, ParsedItem } from "@/parser/ParsedItem";
import {
  __testExports,
  calculatedStatToFilter,
} from "@/web/price-check/filters/create-stat-filters";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestItem, makeCalcStat } from "@specs/helper";
import { StatFilterRoll } from "@/web/price-check/filters/interfaces";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

describe("item mod count tests", () => {
  it.each([
    [ItemRarity.Normal, 0],
    [ItemRarity.Magic, 1],
    [ItemRarity.Rare, 3],
  ])("%#. Should return correct base for %s", (rarity, expected) => {
    const item: ParsedItem = {
      ...createTestItem(),
      rarity,
    };

    const res = __testExports.itemMaxModifiersBySlot(item, []);

    expect(res).toEqual([expected * 2, expected, expected]);
  });

  function createTestStatByRef(
    ref: string,
    roll: number,
  ): { statRef: string; roll: StatFilterRoll } {
    return {
      statRef: ref,
      roll: {
        value: roll,
      } as unknown as StatFilterRoll,
    };
  }

  it.each([
    [ItemRarity.Rare, [], 3, 3],
    [ItemRarity.Rare, [{ ref: "# to all Attributes", roll: 1 }], 3, 3],
    [ItemRarity.Magic, [{ ref: "# Suffix Modifier allowed", roll: 2 }], 1, 3],
    [ItemRarity.Magic, [{ ref: "# Prefix Modifier allowed", roll: -1 }], 0, 1],
    [ItemRarity.Rare, [{ ref: "# Suffix Modifier allowed", roll: 2 }], 3, 5],
    [ItemRarity.Rare, [{ ref: "# Suffix Modifier allowed", roll: 1 }], 3, 4],
    [ItemRarity.Rare, [{ ref: "# Suffix Modifier allowed", roll: -1 }], 3, 2],
    [ItemRarity.Rare, [{ ref: "# Suffix Modifier allowed", roll: -2 }], 3, 1],
    [ItemRarity.Rare, [{ ref: "# Suffix Modifier allowed", roll: -3 }], 3, 0],
    [ItemRarity.Rare, [{ ref: "# Prefix Modifier allowed", roll: 2 }], 5, 3],
    [ItemRarity.Rare, [{ ref: "# Prefix Modifier allowed", roll: 1 }], 4, 3],
    [ItemRarity.Rare, [{ ref: "# Prefix Modifier allowed", roll: -1 }], 2, 3],
    [ItemRarity.Rare, [{ ref: "# Prefix Modifier allowed", roll: -2 }], 1, 3],
    [ItemRarity.Rare, [{ ref: "# Prefix Modifier allowed", roll: -3 }], 0, 3],
    [
      ItemRarity.Rare,
      [
        { ref: "# Prefix Modifier allowed", roll: 1 },
        { ref: "# Suffix Modifier allowed", roll: 1 },
      ],
      4,
      4,
    ],
    [
      ItemRarity.Rare,
      [
        { ref: "# Prefix Modifier allowed", roll: 2 },
        { ref: "# Suffix Modifier allowed", roll: -1 },
      ],
      5,
      2,
    ],
    [
      ItemRarity.Rare,
      [
        { ref: "# Prefix Modifier allowed", roll: -1 },
        { ref: "# Suffix Modifier allowed", roll: 2 },
      ],
      2,
      5,
    ],
    [
      ItemRarity.Rare,
      [
        { ref: "# Prefix Modifier allowed", roll: -2 },
        { ref: "# Suffix Modifier allowed", roll: -2 },
      ],
      1,
      1,
    ],
    [
      ItemRarity.Rare,
      [
        { ref: "# Prefix Modifier allowed", roll: -3 },
        { ref: "# Suffix Modifier allowed", roll: 2 },
      ],
      0,
      5,
    ],
    [
      ItemRarity.Rare,
      [
        { ref: "# Suffix Modifier allowed", roll: 2 },
        { ref: "# Suffix Modifier allowed", roll: 2 },
      ],
      3,
      7,
    ],
  ])(
    "%#. should change amount for items with stats that modify max mods",
    (
      rarity: ItemRarity,
      stats: Array<{ ref: string; roll: number }>,
      expectedPrefix,
      expectedSuffix,
    ) => {
      const item: ParsedItem = {
        ...createTestItem(),
        rarity,
      };

      const res = __testExports.itemMaxModifiersBySlot(
        item,
        stats.map((stat) => createTestStatByRef(stat.ref, stat.roll)),
      );

      expect(res).toEqual([
        expectedPrefix + expectedSuffix,
        expectedPrefix,
        expectedSuffix,
      ]);
    },
  );
});

describe("calculatedStatToFilter search range", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const life = (value: number) =>
    makeCalcStat("# to maximum Life", value, { roll: { min: 25, max: 40 } });

  it.each([
    ["unique at its max roll", 40, 40, 40, { rarity: ItemRarity.Unique }],
    ["unique below max", 30, 28, 32, { rarity: ItemRarity.Unique }],
    [
      "corrupted magic",
      30,
      30,
      30,
      { rarity: ItemRarity.Magic, isCorrupted: {} },
    ],
    ["rare", 30, 27, 33, { rarity: ItemRarity.Rare }],
  ])("%s: %d searches %d to %d", (_, value, min, max, props) => {
    const item = { ...createTestItem(), ...props };

    const filter = calculatedStatToFilter(life(value), 10, item);

    expect(filter.roll?.default).toEqual({ min, max });
    expect(filter.roll?.bounds).toEqual(
      props.rarity === ItemRarity.Unique ? { min: 25, max: 40 } : undefined,
    );
  });

  it("'Has # Charm Slot' searches its exact value", () => {
    const calc = makeCalcStat("Has # Charm Slot", 2, {
      roll: { min: 1, max: 3 },
    });
    const item = { ...createTestItem(), rarity: ItemRarity.Rare };

    expect(calculatedStatToFilter(calc, 10, item).roll?.default).toEqual({
      min: 2,
      max: 2,
    });
  });

  it("an option stat searches the option, without a roll", () => {
    const calc = makeCalcStat("Allocates #", 3492);
    calc.sources[0].contributes!.option = 3492;
    const item = { ...createTestItem(), rarity: ItemRarity.Rare };

    const filter = calculatedStatToFilter(calc, 10, item);

    expect(filter).toMatchObject({
      text: "Allocates Void",
      option: { value: 3492 },
      disabled: false,
    });
    expect(filter.roll).toBeUndefined();
  });
});
