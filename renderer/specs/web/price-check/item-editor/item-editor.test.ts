import { BaseType, init, ITEM_BY_REF } from "@/assets/data";
import { ItemCategory, ItemRarity, ParsedItem } from "@/parser";
import { ItemEditorType } from "@/parser/meta";
import { statSourcesTotal, sumStatsByModType } from "@/parser/modifiers";
import {
  applyCatalyst,
  getItemEditorType,
} from "@/web/price-check/item-editor/item-editor";
import { createParsedModifier, createTestItem } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";

function itemOf(category?: ItemCategory, rarity = ItemRarity.Rare) {
  return { ...createTestItem(), category, rarity };
}

describe("getItemEditorType", () => {
  it.each([ItemCategory.Ring, ItemCategory.Amulet, ItemCategory.Jewel])(
    "%s takes a catalyst",
    (category) => {
      expect(getItemEditorType(itemOf(category))).toBe(ItemEditorType.Catalyst);
    },
  );

  it.each([ItemCategory.BodyArmour, ItemCategory.Bow])(
    "%s takes augments",
    (category) => {
      expect(getItemEditorType(itemOf(category))).toBe(ItemEditorType.Augment);
    },
  );

  it.each([
    ["a unique ring", itemOf(ItemCategory.Ring, ItemRarity.Unique)],
    ["an item without a category", itemOf(undefined)],
    ["a belt", itemOf(ItemCategory.Belt)],
  ])("%s gets no editor", (_, item) => {
    expect(getItemEditorType(item)).toBe(ItemEditorType.None);
  });
});

describe("applyCatalyst", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const catalyst = (refName: string) => ITEM_BY_REF("ITEM", refName)![0];

  function ring(): ParsedItem {
    const life = createParsedModifier("# to maximum Life", 50);
    life.info.tags = ["Life"];
    const mana = createParsedModifier("# to maximum Mana", 40);
    mana.info.tags = ["Mana"];
    const item = itemOf(ItemCategory.Ring);
    item.newMods = [life, mana];
    item.statsByType = sumStatsByModType(item.newMods);
    return item;
  }

  const total = (item: ParsedItem, ref: string) =>
    statSourcesTotal(
      item.statsByType.find((calc) => calc.stat.ref === ref)!.sources,
    )!.value;

  it("adds the catalyst quality to the mods with its tag", () => {
    const item = ring();

    applyCatalyst(item, catalyst("Flesh Catalyst"), 20);

    expect(item.quality).toBe(20);
    expect(item.qualityType).toBe("life_catalyst");
    expect(item.newMods[0].info).toMatchObject({
      rollIncr: 20,
      addedIncr: true,
    });
    expect(item.newMods[1].info.rollIncr).toBeUndefined();
    expect(total(item, "# to maximum Life")).toBe(60);
    expect(total(item, "# to maximum Mana")).toBe(40);
  });

  it("takes the old catalyst back off when another is applied", () => {
    const item = ring();
    applyCatalyst(item, catalyst("Flesh Catalyst"), 20);

    applyCatalyst(item, catalyst("Neural Catalyst"), 20);

    expect(item.qualityType).toBe("mana_catalyst");
    expect(item.newMods[0].info.rollIncr).toBe(0);
    expect(item.newMods[0].info.addedIncr).toBeUndefined();
    expect(item.newMods[1].info).toMatchObject({
      rollIncr: 20,
      addedIncr: true,
    });
    expect(total(item, "# to maximum Life")).toBe(50);
    expect(total(item, "# to maximum Mana")).toBe(48);
  });

  it("throws on an item whose quality is not from a catalyst", () => {
    const item = { ...ring(), qualityType: "armour" };

    expect(() => applyCatalyst(item, catalyst("Flesh Catalyst"), 20)).toThrow(
      "Invalid quality type",
    );
  });

  // bug: an unknown catalyst tag throws a TypeError after quality and qualityType were already changed
  it.fails("leaves the item unchanged for a catalyst it does not know", () => {
    const item = ring();
    const before = structuredClone(item);
    const unknown = { tags: ["catalyst", "unknown_catalyst"] } as BaseType;

    try {
      applyCatalyst(item, unknown, 20);
    } catch (e) {
      expect(e).not.toBeInstanceOf(TypeError);
    }
    expect(item).toEqual(before);
  });
});
