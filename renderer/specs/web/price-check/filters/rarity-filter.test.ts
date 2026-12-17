import { beforeEach, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { ItemCategory, parseClipboard } from "@/parser";
import { ItemRarity, ParsedItem } from "@/parser/ParsedItem";
import {
  chooseRarity,
  createFilters,
} from "@/web/price-check/filters/create-item-filters";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import { createTestCreateOptions, createTestItem } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";
import { RareItem } from "@specs/Parser/items";

function itemOf(
  rarity: ItemRarity | undefined,
  category: ItemCategory,
  refName = "test",
): ParsedItem {
  const item = createTestItem();
  return { ...item, rarity, category, info: { ...item.info, refName } };
}

describe("default rarity filter", () => {
  it.each([
    [
      "adorned jewel",
      ItemRarity.Magic,
      ItemCategory.Jewel,
      false,
      "magic",
      false,
    ],
    [
      "magic jewel, exact",
      ItemRarity.Magic,
      ItemCategory.Jewel,
      true,
      "magic",
      false,
    ],
    [
      "magic bow",
      ItemRarity.Magic,
      ItemCategory.Bow,
      false,
      "nonunique",
      false,
    ],
    [
      "magic bow, exact",
      ItemRarity.Magic,
      ItemCategory.Bow,
      true,
      "magic",
      false,
    ],
    [
      "normal bow",
      ItemRarity.Normal,
      ItemCategory.Bow,
      false,
      "nonunique",
      false,
    ],
    [
      "normal bow, exact",
      ItemRarity.Normal,
      ItemCategory.Bow,
      true,
      "normal",
      false,
    ],
    ["rare bow", ItemRarity.Rare, ItemCategory.Bow, false, "nonunique", false],
    [
      "magic flask, exact",
      ItemRarity.Magic,
      ItemCategory.Flask,
      true,
      "nonunique",
      false,
    ],
    [
      "magic waystone, exact",
      ItemRarity.Magic,
      ItemCategory.Map,
      true,
      "nonunique",
      false,
    ],
    [
      "rare bow, exact",
      ItemRarity.Rare,
      ItemCategory.Bow,
      true,
      "nonunique",
      false,
    ],
  ])("%s", (_, rarity, category, exact, value, disabled) => {
    const filters = createFilters(itemOf(rarity, category), {
      ...createTestCreateOptions(),
      exact,
    });
    expect(filters.rarity).toEqual({ value, disabled });
  });

  it("an exact Idol of Estazunti is searched as non-unique", () => {
    const item = itemOf(
      ItemRarity.Normal,
      ItemCategory.Bow,
      "Idol of Estazunti",
    );
    const filters = createFilters(item, {
      ...createTestCreateOptions(),
      exact: true,
    });
    expect(filters.rarity).toEqual({ value: "nonunique", disabled: false });
  });

  it.each([
    ["unique", ItemRarity.Unique, ItemCategory.Bow],
    ["currency", undefined, ItemCategory.Currency],
    ["gem", undefined, ItemCategory.SkillGem],
  ])("a %s has no rarity filter", (_, rarity, category) => {
    const filters = createFilters(itemOf(rarity, category), {
      ...createTestCreateOptions(),
      exact: true,
    });
    expect(filters.rarity).toBeUndefined();
  });
});

describe("choosing a rarity", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function rarityOption(
    choose: (
      rarity: NonNullable<ReturnType<typeof createFilters>["rarity"]>,
    ) => void,
  ) {
    const item = parseClipboard(RareItem.rawText)._unsafeUnwrap();
    const filters = createFilters(item, createTestCreateOptions());
    choose(filters.rarity!);
    return createTradeRequest(filters, [], item).query.filters.type_filters
      ?.filters.rarity?.option;
  }

  it("searches non-unique by default", () => {
    expect(rarityOption(() => {})).toBe("nonunique");
  });

  it.each(["normal", "magic", "rare"] as const)(
    "searches only %s",
    (choice) => {
      expect(rarityOption((r) => chooseRarity(r, choice))).toBe(choice);
    },
  );

  it("choosing the active rarity again goes back to non-unique", () => {
    expect(
      rarityOption((r) => {
        chooseRarity(r, "rare");
        chooseRarity(r, "rare");
      }),
    ).toBe("nonunique");
  });

  it("choosing another rarity replaces the first", () => {
    expect(
      rarityOption((r) => {
        chooseRarity(r, "normal");
        chooseRarity(r, "magic");
      }),
    ).toBe("magic");
  });

  it("choosing a rarity turns on a filter that was off", () => {
    expect(
      rarityOption((r) => {
        r.value = "magic";
        r.disabled = true;
        chooseRarity(r, "magic");
      }),
    ).toBe("magic");
  });
});
