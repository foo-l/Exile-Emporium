import {
  AUGMENT_DATA_BY_TRADE_ID,
  GROUPED_AUGMENTS,
  init,
  ITEM_BY_REF,
  tradeDataLoaded,
} from "@/assets/data";
import { ItemCategory, ItemRarity, ParsedItem, parseClipboard } from "@/parser";
import { ParsedModifier } from "@/parser/advanced-mod-desc";
import { ARMOUR, WEAPON } from "@/parser/meta";
import {
  ModifierType,
  StatCalculated,
  statSourcesTotal,
} from "@/parser/modifiers";
import { EditorItem } from "@/parser/ParsedItem";
import { __testExports, applySavedAugments } from "@/parser/Parser";
import { buildEditorItems, getSavedAugments } from "@/parser/augment-builder";
import { combinations } from "@/parser/utils";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import { AugmentSaveType } from "@/web/price-check/item-editor/item-editor";
import {
  getCategoryGroups,
  reapplySavedAugments,
  useAugment,
} from "@/web/price-check/item-editor/augment";
import { createTestItem, makeCalcStat } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import * as items from "@specs/Parser/items";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/parser/utils", { spy: true });

describe("determineAugments", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("should return correct baseTypes", () => {
    const expectedRef = ["Greater Iron Rune", "Greater Iron Rune"];

    const result = __testExports.determineAugments(
      {
        info: {
          type: ModifierType.Augment,
        },
      } as unknown as ParsedModifier,
      [
        makeCalcStat("#% increased Physical Damage", 36, {
          type: ModifierType.Augment,
        }),
      ],
    );

    expect(result.map((augment) => augment.refName)).toEqual(expectedRef);
  });

  it("counts the increased effect of socketed augments, without changing the shared data", () => {
    const find = (value: number, increased?: number) =>
      __testExports
        .determineAugments(
          { info: { type: ModifierType.Augment } } as unknown as ParsedModifier,
          [
            makeCalcStat("#% increased Physical Damage", value, {
              type: ModifierType.Augment,
            }),
          ],
          increased,
        )
        .map((augment) => augment.refName);
    const two = ["Greater Iron Rune", "Greater Iron Rune"];

    // 18% each, 27% with half as much again
    expect(find(54, 50)).toEqual(two);
    expect(find(54, 50)).toEqual(two);
    expect(find(36)).toEqual(two);
  });

  it("Works for one item", () => {
    const expectedRef = ["Lesser Storm Rune"];

    const result = __testExports.determineAugments(
      {
        info: {
          type: ModifierType.Augment,
        },
      } as unknown as ParsedModifier,
      [
        makeCalcStat("#% to Lightning Resistance", 10, {
          type: ModifierType.Augment,
        }),
      ],
    );

    expect(result.map((augment) => augment.refName)).toEqual(expectedRef);
  });

  it("handles range mods correctly", () => {
    const mod = {
      info: {
        type: "rune",
        tags: [],
      },
      stats: [
        {
          stat: {
            ref: "Adds # to # Lightning Damage",
            better: 1,
            matchers: [
              {
                string: "Adds # to # Lightning Damage",
              },
            ],
            trade: {
              ids: {
                explicit: ["explicit.stat_3336890334"],
                fractured: ["fractured.stat_3336890334"],
                enchant: ["enchant.stat_3336890334"],
                rune: ["rune.stat_3336890334"],
                desecrated: ["desecrated.stat_3336890334"],
                crafted: ["crafted.stat_3336890334"],
              },
            },
            id: "local_minimum_added_lightning_damage",
          },
          translation: {
            string: "Adds # to # Lightning Damage",
          },
          roll: {
            unscalable: false,
            dp: false,
            value: 15.5,
            min: 15.5,
            max: 15.5,
          },
        },
      ],
    } as unknown as ParsedModifier;

    const statCalcs = [
      {
        stat: {
          ref: "Adds # to # Lightning Damage",
          better: 1,
          matchers: [
            {
              string: "Adds # to # Lightning Damage",
            },
          ],
          trade: {
            ids: {
              explicit: ["explicit.stat_3336890334"],
              fractured: ["fractured.stat_3336890334"],
              enchant: ["enchant.stat_3336890334"],
              rune: ["rune.stat_3336890334"],
              desecrated: ["desecrated.stat_3336890334"],
              crafted: ["crafted.stat_3336890334"],
            },
          },
          id: "local_minimum_added_lightning_damage",
        },
        type: "rune",
        sources: [
          {
            modifier: {
              info: {
                type: "rune",
                tags: [],
              },
              stats: [
                {
                  stat: {
                    ref: "Adds # to # Lightning Damage",
                    better: 1,
                    matchers: [
                      {
                        string: "Adds # to # Lightning Damage",
                      },
                    ],
                    trade: {
                      ids: {
                        explicit: ["explicit.stat_3336890334"],
                        fractured: ["fractured.stat_3336890334"],
                        enchant: ["enchant.stat_3336890334"],
                        rune: ["rune.stat_3336890334"],
                        desecrated: ["desecrated.stat_3336890334"],
                        crafted: ["crafted.stat_3336890334"],
                      },
                    },
                    id: "local_minimum_added_lightning_damage",
                  },
                  translation: {
                    string: "Adds # to # Lightning Damage",
                  },
                  roll: {
                    unscalable: false,
                    dp: false,
                    value: 15.5,
                    min: 15.5,
                    max: 15.5,
                  },
                },
              ],
            },
            stat: {
              stat: {
                ref: "Adds # to # Lightning Damage",
                better: 1,
                matchers: [
                  {
                    string: "Adds # to # Lightning Damage",
                  },
                ],
                trade: {
                  ids: {
                    explicit: ["explicit.stat_3336890334"],
                    fractured: ["fractured.stat_3336890334"],
                    enchant: ["enchant.stat_3336890334"],
                    rune: ["rune.stat_3336890334"],
                    desecrated: ["desecrated.stat_3336890334"],
                    crafted: ["crafted.stat_3336890334"],
                  },
                },
                id: "local_minimum_added_lightning_damage",
              },
              translation: {
                string: "Adds # to # Lightning Damage",
              },
              roll: {
                unscalable: false,
                dp: false,
                value: 15.5,
                min: 15.5,
                max: 15.5,
              },
            },
            contributes: {
              value: 15.5,
              min: 15.5,
              max: 15.5,
            },
          },
        ],
      },
    ] as unknown as StatCalculated[];
    const result = __testExports.determineAugments(mod, statCalcs);

    expect(result).toHaveLength(1);
    expect(result[0].refName).toEqual("Greater Storm Rune");
  });

  it("works for bonded augments", () => {
    const expectedRef = ["Fox Idol"];

    const result = __testExports.determineAugments(
      {
        info: {
          type: ModifierType.Augment,
        },
      } as unknown as ParsedModifier,
      [
        makeCalcStat(
          "Other Idols socketed in this item gain the benefits of their Bonded modifiers",
          1,
          { type: ModifierType.Augment },
        ),
      ],
    );
    expect(result.map((augment) => augment.refName)).toEqual(expectedRef);
  });
});

describe("BFS", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("should return valid combination", () => {
    const result = __testExports.modifiedBfs(36, [], [14, 16, 18, 20]);

    expect(result).toEqual([18, 18]);
  });

  it.each([
    [40, [14, 16, 18, 20], [20, 20]],
    [20, [14, 16, 18, 20], [20]],
    [19, [14, 16, 18, 20], null],
    [15, [5, 7.5, 10], [7.5, 7.5]],
    [34, [14, 16, 18], [18, 16]],
    [10, [10], [10]],
    [10, [], null],
    [40, [10, 20, 30], [20, 20]],
    // a branch that runs into the depth limit must not hide the answer
    [40, [20, 1], [20, 20]],
    // 8 values without an answer: once took about 500 ms
    [99.5, [1, 2, 3, 4, 5, 6, 7, 8], []],
  ])(
    "%#. should return valid combination for %o and %o",
    (target, options, expected) => {
      const result = __testExports.modifiedBfs(target, [], options);

      expect(result).toEqual(expected);
    },
  );

  it("should not infinite loop", () => {
    const result = __testExports.modifiedBfs(100, [], Array(100).fill(0));

    expect(result).toHaveLength(0);
  }, 50);

  it("should not infinite loop2", () => {
    const result = __testExports.modifiedBfs(15.5, [], Array(4).fill(1));

    expect(result).toHaveLength(0);
  }, 50);
});

describe("parseAugmentSockets", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("should skip for items without sockets", () => {
    const item = createTestItem();

    const result = __testExports.parseAugmentSockets([], item);
    expect(result).toEqual("PARSER_SKIPPED");
  });

  it.each([
    [["Sockets: S"], 1],
    [["Sockets: S S"], 2],
    [["Sockets: S S S"], 3],
    [["Sockets: S S S S"], 4],
    [["Sockets: S S S S S"], 5],
  ])(
    "%#. should add correct augment socket count(%o -> %o)",
    (lines, expected) => {
      const item = createTestItem();
      item.category = ItemCategory.Gloves;

      const result = __testExports.parseAugmentSockets(lines, item);
      expect(result).toEqual("SECTION_PARSED");
      expect(item.augmentSockets?.normal).toEqual(1);
      expect(item.augmentSockets?.empty).toEqual(0);
      expect(item.augmentSockets?.current).toEqual(expected);
      expect(
        item.augmentSockets?.augments.every((v) => v === null),
      ).toBeTruthy();
      expect(item.augmentSockets?.augments.length).toEqual(expected);
    },
  );

  it("should add sockets on non-socket section", () => {
    const item = createTestItem();
    item.category = ItemCategory.Gloves;

    const result = __testExports.parseAugmentSockets(["text"], item);
    expect(result).toEqual("SECTION_SKIPPED");
    expect(item.augmentSockets?.normal).toEqual(1);
    expect(item.augmentSockets?.empty).toEqual(1);
    expect(item.augmentSockets?.current).toEqual(0);
    expect(item.augmentSockets?.augments.every((v) => v === null)).toBeTruthy();
    expect(item.augmentSockets?.augments.length).toEqual(1);
  });
});

describe("applyAugmentSockets", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("should do nothing on item without sockets", () => {
    const item = createTestItem();

    __testExports.applyAugmentSockets(item);
    expect(item).toEqual(createTestItem());
  });

  it("should set empty on item with no augment stats", () => {
    const item = createTestItem();
    item.category = ItemCategory.Gloves;
    item.augmentSockets = {
      empty: 0,
      current: 2,
      available: 2,
      normal: 2,
      augments: [null, null],
    };

    __testExports.applyAugmentSockets(item);
    expect(item.augmentSockets.empty).toEqual(2);
    expect(item.augmentSockets.current).toEqual(2);
    expect(item.augmentSockets.normal).toEqual(2);
    expect(item.augmentSockets.augments.every((v) => v === null)).toBeTruthy();
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
  ])(
    "of two possible sockets with %i opened, %i are available and both are empty",
    (current, available) => {
      const item = createTestItem();
      item.category = ItemCategory.Bow;
      item.augmentSockets = {
        empty: 0,
        current,
        available: 0,
        normal: 2,
        augments: [null, null],
      };

      __testExports.applyAugmentSockets(item);
      expect(item.augmentSockets).toMatchObject({ available, empty: 2 });
    },
  );

  it("should apply correct augment to item", () => {
    const item = createTestItem();
    item.category = ItemCategory.Bow;
    item.augmentSockets = {
      empty: 0,
      current: 2,
      available: 2,
      normal: 2,
      augments: [null, null],
    };

    const stat = makeCalcStat("#% increased Physical Damage", 18, {
      type: ModifierType.Augment,
    });
    item.statsByType = [stat];
    item.newMods = [
      {
        info: {
          type: ModifierType.Augment,
          tags: [],
        },
        stats: [stat.sources[0].stat],
      },
    ];

    __testExports.applyAugmentSockets(item);
    expect(item.augmentSockets.empty).toEqual(1);
    expect(item.augmentSockets.current).toEqual(2);
    expect(item.augmentSockets.normal).toEqual(2);
    expect(item.augmentSockets.augments[0]?.refName).toEqual(
      "Greater Iron Rune",
    );
    expect(item.augmentSockets.augments[1]).toBeNull();
  });

  it("should apply multiple different augments to item", () => {
    const item = createTestItem();
    item.category = ItemCategory.Bow;
    item.augmentSockets = {
      empty: 0,
      current: 2,
      available: 2,
      normal: 2,
      augments: [null, null],
    };

    const stat1 = makeCalcStat("#% increased Physical Damage", 18, {
      type: ModifierType.Augment,
    });
    const stat2 = makeCalcStat("Bow Attacks fire # additional Arrows", 1, {
      type: ModifierType.Augment,
    });
    item.statsByType = [stat1, stat2];
    item.newMods = [
      {
        info: {
          type: ModifierType.Augment,
          tags: [],
        },
        stats: [stat1.sources[0].stat, stat2.sources[0].stat],
      },
    ];

    __testExports.applyAugmentSockets(item);
    expect(item.augmentSockets.empty).toEqual(0);
    expect(item.augmentSockets.current).toEqual(2);
    expect(item.augmentSockets.normal).toEqual(2);
    expect(
      item.augmentSockets.augments.some(
        (i) => i?.refName === "Greater Iron Rune",
      ),
    ).toBeTruthy();
    expect(
      item.augmentSockets.augments.some(
        (i) => i?.refName === "Countess Seske's Rune of Archery",
      ),
    ).toBeTruthy();
  });

  it("should join multiline augments", () => {
    const item = createTestItem();
    item.category = ItemCategory.Staff;
    item.augmentSockets = {
      empty: 0,
      current: 2,
      available: 2,
      normal: 2,
      augments: [null, null],
    };

    const stat1 = makeCalcStat("Meta Skills gain #% increased Energy", 40, {
      type: ModifierType.Augment,
    });
    const stat2 = makeCalcStat("#% increased Spirit", -25, {
      type: ModifierType.Augment,
    });
    const stat3 = makeCalcStat("#% increased Mana Regeneration Rate", 20, {
      type: ModifierType.Augment,
    });
    item.statsByType = [stat1, stat2, stat3];
    item.newMods = [
      {
        info: {
          type: ModifierType.Augment,
          tags: [],
        },
        stats: [
          stat1.sources[0].stat,
          stat2.sources[0].stat,
          stat3.sources[0].stat,
        ],
      },
    ];

    __testExports.applyAugmentSockets(item);
    expect(item.augmentSockets.empty).toEqual(0);
    expect(item.augmentSockets.current).toEqual(2);
    expect(item.augmentSockets.normal).toEqual(2);
    expect(
      item.augmentSockets.augments.some(
        (i) => i?.refName === "Idol of the Martyr",
      ),
    ).toBeTruthy();
    expect(
      item.augmentSockets.augments.some(
        (i) => i?.refName === "Lesser Inspiration Rune",
      ),
    ).toBeTruthy();
  });

  it("should handle bonded mods", () => {
    const item = createTestItem();
    item.category = ItemCategory.BodyArmour;
    item.augmentSockets = {
      empty: 1,
      current: 1,
      available: 2,
      normal: 2,
      augments: [null, null],
    };

    const Bonded = makeCalcStat("Bonded: #% to Quality of all Skills", 5, {
      type: ModifierType.Augment,
    });
    const nonBonded = makeCalcStat(
      "Other Idols socketed in this item gain the benefits of their Bonded modifiers",
      1,
      { type: ModifierType.Augment },
    );
    item.statsByType = [Bonded, nonBonded];
    item.newMods = [
      {
        info: {
          type: ModifierType.Augment,
          tags: [],
        },
        stats: [Bonded.sources[0].stat, nonBonded.sources[0].stat],
      },
    ];

    __testExports.applyAugmentSockets(item);
    expect(item.augmentSockets.empty).toEqual(1);
    expect(item.augmentSockets.current).toEqual(1);
    expect(item.augmentSockets.normal).toEqual(2);
    expect(item.augmentSockets.augments).toHaveLength(2);
    expect(item.augmentSockets.augments[0]?.refName).toBe("Fox Idol");
    expect(item.augmentSockets.augments[1]).toBeNull();
  });
});

describe("an item text with more rune lines than any item has", () => {
  const LINES = 30;

  it("parses, and combines only the first 12 of their stats", async () => {
    setupTests();
    await init("en");
    const stats = new Set(
      Object.values(AUGMENT_DATA_BY_TRADE_ID).map((of) => of![0].baseStat),
    );
    const runeLines = [...stats]
      .filter((stat) => /^[^#\n]*#[^#\n]*$/.test(stat) && !/^Bonded/.test(stat))
      .slice(0, LINES)
      .map((stat) => `${stat.replace("#", "7")} (rune)`);
    expect(runeLines).toHaveLength(LINES);
    const oneLine = "36% increased Physical Damage (rune)";
    expect(items.HighDamageRareItem.rawText).toContain(oneLine);
    vi.mocked(combinations).mockClear();

    const item = parseClipboard(
      items.HighDamageRareItem.rawText.replace(oneLine, runeLines.join("\n")),
    )._unsafeUnwrap();

    const runes = item.statsByType.filter(
      (stat) => stat.type === ModifierType.Augment,
    );
    expect(runes.length).toBeGreaterThan(12);
    expect(combinations).toHaveBeenCalledOnce();
    expect(vi.mocked(combinations).mock.lastCall![0]).toHaveLength(12);
  });
});

describe("getSavedAugments", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("applies augments saved for martial weapons to a bow", () => {
    AppConfig<PriceCheckWidget>("price-check")!.savedAugments[
      AugmentSaveType.MartialWeapon
    ] = ["Greater Iron Rune", null];

    const bow = {
      ...createTestItem(),
      category: ItemCategory.Bow,
      augmentSockets: {
        empty: 2,
        current: 0,
        available: 2,
        normal: 2,
        augments: [null, null],
      },
    };

    expect(getSavedAugments(bow).map((base) => base?.refName ?? null)).toEqual([
      "Greater Iron Rune",
      null,
    ]);
  });
});

describe("saved empty sockets", () => {
  const bowText = `Item Class: Bows
Rarity: Rare
Vortex Song
Gemini Bow
--------
Physical Damage: 39-72
Critical Hit Chance: 5.00%
Attacks per Second: 1.15
--------
Requires: Level 78, 163 (unmet) Dex
--------
Item Level: 81
--------
{ Implicit Modifier — Attack }
+50% Surpassing chance to fire an additional Arrow
--------
{ Prefix Modifier "Devastating" (Tier: 1) — Damage, Elemental, Fire, Cold, Lightning }
87(87-100)% increased Elemental Damage with Attacks
{ Suffix Modifier "of the Sniper" (Tier: 1) }
+4 to Level of all Projectile Skills
{ Suffix Modifier "of the Falcon" (Tier: 5) — Attribute }
+18(17-20) to Dexterity
{ Suffix Modifier "of Devouring" (Tier: 2) — Mana }
Gain 30(28-35) Mana per enemy killed`;

  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("keeps sockets empty when saved as empty", () => {
    const saved = AppConfig<PriceCheckWidget>("price-check")!.savedAugments;
    saved[AugmentSaveType.All] = ["Greater Iron Rune", "Greater Iron Rune"];
    saved[ItemCategory.Bow] = [null, null];

    const item = parseClipboard(bowText).unwrapOr(null)!;

    expect(item.augmentSockets?.augments).toEqual([null, null]);
  });

  it("reapplies saved augments to the open item after clearing", () => {
    const saved = AppConfig<PriceCheckWidget>("price-check")!.savedAugments;
    saved[AugmentSaveType.All] = ["Lesser Iron Rune", "Lesser Iron Rune"];
    saved[ItemCategory.Bow] = ["Greater Iron Rune", "Greater Iron Rune"];
    const item = parseClipboard(bowText).unwrapOr(null)!;
    const refNames = () =>
      item.augmentSockets!.augments.map((a) => a?.refName ?? null);
    expect(refNames()).toEqual(["Greater Iron Rune", "Greater Iron Rune"]);

    saved[ItemCategory.Bow] = [];
    reapplySavedAugments(item);
    expect(refNames()).toEqual(["Lesser Iron Rune", "Lesser Iron Rune"]);

    saved[AugmentSaveType.All] = [];
    reapplySavedAugments(item);
    expect(refNames()).toEqual([null, null]);
    expect(
      item.statsByType.some((s) => s.type === ModifierType.AddedAugment),
    ).toBe(false);
  });
});

describe("applySavedAugments", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const saved = () => AppConfig<PriceCheckWidget>("price-check")!.savedAugments;
  const refNames = (item: ParsedItem) =>
    item.augmentSockets!.augments.map((a) => a?.refName ?? null);
  const emptyBow = (): ParsedItem => ({
    ...createTestItem(),
    category: ItemCategory.Bow,
    rarity: ItemRarity.Rare,
    weaponPHYSICAL: 100,
    augmentSockets: {
      empty: 2,
      current: 2,
      available: 2,
      normal: 2,
      augments: [null, null],
    },
  });

  it("fills both empty sockets and sums the added stat", () => {
    saved()[ItemCategory.Bow] = ["Greater Iron Rune", "Greater Iron Rune"];
    const item = emptyBow();

    applySavedAugments(item);

    expect(refNames(item)).toEqual(["Greater Iron Rune", "Greater Iron Rune"]);
    const added = item.statsByType.filter(
      (s) => s.type === ModifierType.AddedAugment,
    );
    expect(added.map((s) => s.stat.ref)).toEqual([
      "#% increased Physical Damage",
    ]);
    expect(statSourcesTotal(added[0].sources)!.value).toBe(36);
    expect(item.weaponPHYSICAL).toBeCloseTo(136);
  });

  it("leaves a socket empty for a null entry", () => {
    saved()[ItemCategory.Bow] = ["Greater Iron Rune", null];
    const item = emptyBow();

    applySavedAugments(item);

    expect(refNames(item)).toEqual(["Greater Iron Rune", null]);
  });

  it("does not touch a unique", () => {
    saved()[ItemCategory.Bow] = ["Greater Iron Rune", "Greater Iron Rune"];
    const item = { ...emptyBow(), rarity: ItemRarity.Unique };
    const before = structuredClone(item);

    applySavedAugments(item);

    expect(item).toEqual(before);
  });

  it("does not touch partly filled sockets", () => {
    saved()[ItemCategory.Bow] = ["Greater Iron Rune", "Greater Iron Rune"];
    const item = emptyBow();
    item.augmentSockets!.empty = 1;
    item.augmentSockets!.augments[0] = {
      refName: "Lesser Iron Rune",
      existing: true,
    } as EditorItem;
    const before = structuredClone(item);

    applySavedAugments(item);

    expect(item).toEqual(before);
  });

  it("useAugment rejects an index past the last socket", () => {
    expect(() => useAugment(emptyBow(), null, 2)).toThrow(
      "Augment index out of bounds",
    );
  });
});

describe("useAugment in each game language", () => {
  const helmets = {
    en: `Item Class: Helmets
Rarity: Rare
Agony Crown
Ancestral Tiara
--------
Energy Shield: 266 (augmented)
--------
Item Level: 81
--------
{ Prefix Modifier "Pulsing" (Tier: 3) — Energy Shield }
+42(42-47) to maximum Energy Shield
{ Prefix Modifier "Dauntless" (Tier: 3) — Energy Shield }
76(68-79)% increased Energy Shield`,
    ru: `Класс предмета: Шлемы
Редкость: Редкий
Агоническая корона
Фамильная тиара
--------
Энергетический щит: 266 (augmented)
--------
Уровень предмета: 81
--------
{ Префикс "Пульсирующая" (Уровень: 3) — Энергетический щит }
+42(42-47) к максимуму энергетического щита
{ Префикс "Неустрашимая" (Уровень: 3) — Энергетический щит }
76(68-79)% увеличение энергетического щита`,
  };

  const addedStats = (item: ParsedItem) =>
    item.statsByType
      .filter((s) => s.type === ModifierType.AddedAugment)
      .map((s) => ({
        ids: s.stat.trade.ids[ModifierType.Augment],
        value: statSourcesTotal(s.sources)?.value,
      }));

  const emptySocketItem = (category: ItemCategory): ParsedItem => ({
    ...createTestItem(),
    category,
    rarity: ItemRarity.Rare,
    augmentSockets: {
      empty: 1,
      current: 1,
      available: 1,
      normal: 1,
      augments: [null],
    },
  });

  it.each(["en", "ru"] as const)(
    "adds the energy shield of a rune to a helmet (%s)",
    async (lang) => {
      setupTests();
      await init(lang);
      await tradeDataLoaded;
      const item = parseClipboard(helmets[lang])._unsafeUnwrap();
      const [rune] = buildEditorItems(
        ITEM_BY_REF("ITEM", "Greater Iron Rune")!,
        item.category!,
      );

      useAugment(item, rune, 0);

      expect(item.unknownModifiers).toEqual([]);
      expect(addedStats(item)).toEqual([
        { ids: ["rune.stat_3523867985"], value: 18 },
      ]);
      // 266 / 1.76 * (1.76 + 0.18)
      expect(item.armourES).toBeCloseTo(293.2, 1);
    },
  );

  it("uses the trade id of the weapon's own accuracy, not the global one", async () => {
    setupTests();
    await init("en");
    await tradeDataLoaded;
    const item = emptySocketItem(ItemCategory.Bow);
    const [rune] = buildEditorItems(
      ITEM_BY_REF("ITEM", "Greater Vision Rune")!,
      ItemCategory.Bow,
    );

    useAugment(item, rune, 0);

    expect(addedStats(item)).toEqual([
      { ids: ["rune.stat_691932474"], value: 120 },
    ]);
  });

  // Augments whose text is not recognized because of gaps in the game data.
  // The numbers may only go down.
  it.each([
    ["en", 4],
    ["ru", 4],
    ["de", 4],
    ["es", 4],
    ["fr", 5],
    ["pt", 12],
    ["ja", 12],
    ["ko", 12],
    ["cmn-Hant", 7],
    ["th", 10],
  ])("recognizes the augments of the editor (%s)", async (lang, knownGaps) => {
    setupTests();
    await init(lang);
    await tradeDataLoaded;

    let total = 0;
    const unknown = [...ARMOUR, ...WEAPON].flatMap((category) => {
      const groups = getCategoryGroups(GROUPED_AUGMENTS, category);
      const augments = [
        ...Object.values(groups.Rune),
        ...Object.values(groups.SoulCore),
        groups.Idol,
        groups.Legacy,
        groups.Other,
      ].flat();
      total += augments.length;
      return augments.flatMap((augment) => {
        const item = emptySocketItem(category);
        useAugment(item, augment, 0);
        return item.unknownModifiers.map(
          ({ text }) => `${category}, ${augment.refName}: ${text}`,
        );
      });
    });

    expect(total).toBeGreaterThan(1000);
    expect(unknown.length, unknown.join("\n")).toBeLessThanOrEqual(knownGaps);
  });
});
