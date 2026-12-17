import { init } from "@/assets/data";
import { ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { finalFilterTweaks } from "@/web/price-check/filters/create-stat-filters";
import { FilterTag, StatFilter } from "@/web/price-check/filters/interfaces";
import {
  createFilterCreationContext,
  createTestCreateOptions,
  createTestItem,
  createTestStatFilter,
} from "@specs/helper";
import { FracturedItem, SpectreIncSpirit } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";

const DESTROYS_SOCKETS =
  "Destroys all Augment Sockets on the item to create a Jewel Socket";

function filter(tag: FilterTag, statRef = "a stat"): StatFilter {
  return { ...createTestStatFilter(), tag, statRef, disabled: true };
}

function tweak(item: ParsedItem, filters: StatFilter[]) {
  const ctx = createFilterCreationContext(item, 10, filters);
  finalFilterTweaks(ctx);
  return ctx.filters;
}

function unique(refName = "Some Unique"): ParsedItem {
  const item = createTestItem();
  return {
    ...item,
    rarity: ItemRarity.Unique,
    info: { ...item.info, refName },
  };
}

describe("runes on uniques", () => {
  it("disables and hides rune filters, except the one that destroys sockets", () => {
    const [rune, added, destroys] = tweak(unique(), [
      { ...filter(FilterTag.Augment), disabled: false },
      filter(FilterTag.AddedAugment),
      filter(FilterTag.Augment, DESTROYS_SOCKETS),
    ]);

    expect(rune).toMatchObject({
      disabled: true,
      hidden: "filters.hide_const_roll",
    });
    expect(added.hidden).toBe("filters.hide_const_roll");
    expect(destroys.hidden).toBeUndefined();
  });

  it.each(["Morior Invictus", "Darkness Enthroned"])(
    "leaves rune filters visible on %s",
    (refName) => {
      const [rune] = tweak(unique(refName), [filter(FilterTag.Augment)]);

      expect(rune.hidden).toBeUndefined();
    },
  );

  it("enables the visible filters when 3 or fewer are left", () => {
    const filters = tweak(unique(), [
      filter(FilterTag.Augment),
      filter(FilterTag.Explicit),
      filter(FilterTag.Explicit),
      filter(FilterTag.Explicit),
    ]);

    expect(filters.map((f) => f.disabled)).toEqual([true, false, false, false]);
  });

  it("leaves them disabled when more than 3 are visible", () => {
    const filters = tweak(
      unique(),
      Array.from({ length: 4 }, () => filter(FilterTag.Explicit)),
    );

    expect(filters.every((f) => f.disabled)).toBe(true);
  });
});

describe("low item level magic items", () => {
  it.each([
    [78, true],
    [79, false],
  ])(
    "item level %d adds the hidden 'Rarity: Magic' filter: %s",
    (itemLevel, added) => {
      const item = { ...createTestItem(), rarity: ItemRarity.Magic, itemLevel };

      const rarity = tweak(item, []).find(
        (f) => f.tradeId[0] === "item.rarity_magic",
      );

      expect(rarity && [rarity.disabled, rarity.hidden]).toEqual(
        added ? [true, "filters.hide_low_ilvl"] : undefined,
      );
    },
  );
});

describe("parsed items", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function presets(text: string) {
    const item = parseClipboard(text)._unsafeUnwrap();
    return createPresets(item, createTestCreateOptions()).presets;
  }

  it("fractured: hidden in the pseudo preset, enabled in the base item preset", () => {
    const [pseudo, baseItem] = presets(FracturedItem.rawText);
    const fractured = (stats: StatFilter[]) =>
      stats.filter((f) => f.tag === FilterTag.Fractured);

    expect(fractured(pseudo.stats).map((f) => f.hidden)).toEqual([
      "filters.hide_for_crafting",
    ]);
    expect(baseItem.stats.map((f) => [f.tag, f.disabled])).toEqual([
      [FilterTag.Fractured, false],
      ...Array(5).fill([FilterTag.Explicit, true]),
    ]);
  });

  it.each([
    [18, true, "filters.hide_not_max_level"],
    [19, false, undefined],
  ])("granted skill level %d: disabled %s", (level, disabled, hidden) => {
    const text = SpectreIncSpirit.rawText.replace("Level 17", `Level ${level}`);
    const skill = presets(text)[0].stats.find((f) => f.tag === FilterTag.Skill);

    expect([skill?.disabled, skill?.hidden]).toEqual([disabled, hidden]);
  });
});
