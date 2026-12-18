import { ItemCategory, ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { FilterTag } from "@/web/price-check/filters/interfaces";
import {
  createTestCreateOptions,
  createTestItem,
  makeCalcStat,
} from "@specs/helper";
import {
  MagicItem,
  NormalItem,
  RareItem,
  TwoLineOneImplicitItem,
} from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const BASE_ITEM = "filters.preset_base_item";
const PSEUDO = "filters.preset_pseudo";

function presetsOf(clipboard: string, defaultBaseItemOnMagic: boolean) {
  const item = parseClipboard(clipboard)._unsafeUnwrap();
  const { active, presets } = createPresets(item, {
    ...createTestCreateOptions(),
    defaultBaseItemOnMagic,
  });
  return { active, ids: presets.map((preset) => preset.id) };
}

describe('"Base item" filter by default on magic items', () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("is selected for a magic item when the setting is on", () => {
    expect(presetsOf(MagicItem.rawText, true)).toEqual({
      active: BASE_ITEM,
      ids: [PSEUDO, BASE_ITEM],
    });
  });

  it("is not selected when the setting is off", () => {
    expect(presetsOf(MagicItem.rawText, false).active).toBe(PSEUDO);
  });

  it("does not change a rare item", () => {
    expect(presetsOf(RareItem.rawText, true)).toEqual(
      presetsOf(RareItem.rawText, false),
    );
  });
});

const EXACT = "filters.preset_exact";

function presetsFor(item: ParsedItem, defaultAllSelected = false) {
  return createPresets(item, {
    ...createTestCreateOptions(),
    defaultAllSelected,
  });
}

function onlyExact(item: ParsedItem) {
  const { active, presets } = presetsFor(item);
  expect(active).toBe(EXACT);
  expect(presets.map((preset) => preset.id)).toEqual([EXACT]);
  return presets[0];
}

describe("exact preset only", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("normal base: searches normal rarity and the item level", () => {
    const { filters } = onlyExact(
      parseClipboard(NormalItem.rawText)._unsafeUnwrap(),
    );

    expect(filters.rarity).toEqual({ value: "normal", disabled: false });
    expect(filters.itemLevel).toEqual({ value: 81, disabled: false });
  });

  it("tablet: every modifier at its exact value, uses remaining at least as many", () => {
    // the fixture's "Delirium Precursor Tablet" base is no longer in the item data
    const text = TwoLineOneImplicitItem.rawText.replace(
      "Delirium Precursor Tablet",
      "Delirium Tablet",
    );
    const { stats } = onlyExact(parseClipboard(text)._unsafeUnwrap());

    const uses = stats.find((f) => f.statRef === "# uses remaining")!;
    expect(uses.roll).toMatchObject({
      value: 17,
      min: 17,
      default: { min: 17, max: 17 },
    });
    for (const filter of stats) {
      expect(filter.disabled).toBe(false);
      expect(filter.roll?.default).toEqual({
        min: filter.roll?.value,
        max: filter.roll?.value,
      });
    }
  });

  it("unidentified unique: only its implicits, all enabled", () => {
    const text = `Item Class: Rings
Rarity: Unique
Sapphire Ring
--------
Item Level: 54
--------
{ Implicit Modifier — Elemental, Cold, Resistance }
+23(20-30)% to Cold Resistance
--------
Unidentified
`;
    const { filters, stats } = onlyExact(parseClipboard(text)._unsafeUnwrap());

    expect(filters.unidentified).toEqual({ value: true, disabled: false });
    expect(stats.map((f) => [f.statRef, f.tag, f.disabled])).toEqual([
      ["#% to Cold Resistance", FilterTag.Implicit, false],
    ]);
  });

  it("trial: no pseudo or base item preset", () => {
    onlyExact({
      ...createTestItem(),
      category: ItemCategory.Currency,
      areaLevel: 70,
      trials: { numberOfTrials: 3 },
    });
  });

  describe("magic flask", () => {
    function flask(enchantRef = "#% increased Movement Speed"): ParsedItem {
      const enchant = makeCalcStat("#% increased Movement Speed", 10, {
        type: ModifierType.Enchant,
      });
      return {
        ...createTestItem(),
        rarity: ItemRarity.Magic,
        category: ItemCategory.Flask,
        statsByType: [
          { ...enchant, stat: { ...enchant.stat, ref: enchantRef } },
          makeCalcStat("# to maximum Life", 10),
        ],
      };
    }

    it("hides and disables enchant filters", () => {
      const enchant = onlyExact(flask()).stats.find(
        (f) => f.tag === FilterTag.Enchant,
      );

      expect(enchant).toMatchObject({
        disabled: true,
        hidden: "hide_harvest_and_instilling",
      });
    });

    it("keeps them with 'Gains no Charges during Flask Effect'", () => {
      // PoE1 stat, not in the PoE2 data; the ref is swapped in by hand
      const enchant = onlyExact(
        flask("Gains no Charges during Flask Effect"),
      ).stats.find((f) => f.tag === FilterTag.Enchant);

      expect([enchant?.disabled, enchant?.hidden]).toEqual([false, undefined]);
    });
  });
});

const RING_WITH_SUMS = [
  "Item Class: Rings",
  "Rarity: Rare",
  "Test Loop",
  "Ruby Ring",
  "--------",
  "Item Level: 60",
  "--------",
  "+30% to Fire Resistance",
  "+25% to Cold Resistance",
  "+80 to maximum Life",
].join("\n");

describe("pseudo filters", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("start unticked: their number is a sum, not a line of the item", () => {
    const { presets } = presetsFor(
      parseClipboard(RING_WITH_SUMS)._unsafeUnwrap(),
    );

    const pseudo = presets[0].stats.filter((f) => f.tag === FilterTag.Pseudo);
    expect(pseudo.map((f) => f.statRef)).toContain(
      "#% total Elemental Resistance",
    );
    for (const filter of pseudo) {
      expect(filter.disabled).toBe(true);
    }
  });

  it("come after the item's own lines, which stay in the list", () => {
    const { presets } = presetsFor(
      parseClipboard(RING_WITH_SUMS)._unsafeUnwrap(),
    );

    const shown = presets[0].stats.filter((f) => !f.hidden);
    expect(shown.map((f) => [f.tag, f.statRef])).toEqual([
      [FilterTag.Explicit, "#% to Fire Resistance"],
      [FilterTag.Explicit, "#% to Cold Resistance"],
      [FilterTag.Explicit, "# to maximum Life"],
      [FilterTag.Pseudo, "#% total Elemental Resistance"],
    ]);
  });

  it("a sum of one line with the same number is left out", () => {
    const { presets } = presetsFor(
      parseClipboard(RING_WITH_SUMS)._unsafeUnwrap(),
    );

    expect(presets[0].stats.map((f) => f.statRef)).not.toContain(
      "+# total maximum Life",
    );
  });

  it("a unique lists its own lines too", () => {
    const text = RING_WITH_SUMS.replace("Rarity: Rare", "Rarity: Unique")
      .replace("Test Loop", "Blistering Bond")
      .replace("+25% to Cold Resistance\n", "");
    const stats = presetsFor(parseClipboard(text)._unsafeUnwrap()).presets[0]
      .stats;

    expect(stats.map((f) => [f.tag, f.statRef])).toEqual([
      [FilterTag.Explicit, "#% to Fire Resistance"],
      [FilterTag.Explicit, "# to maximum Life"],
    ]);
  });
});

describe("a unique tablet", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("keeps its uses as one filter in place of the implicit line", () => {
    const text = TwoLineOneImplicitItem.rawText
      .replace("Rarity: Rare", "Rarity: Unique")
      .replace("Planar Challenge", "Clear Skies")
      .replace("Delirium Precursor Tablet", "Delirium Tablet");
    const item = parseClipboard(text)._unsafeUnwrap();
    expect(item.rarity).toBe(ItemRarity.Unique);
    const stats = presetsFor(item).presets[0].stats;

    const uses = stats.filter((f) => f.statRef.includes("remaining"));
    expect(uses.map((f) => [f.statRef, f.hidden, f.roll?.value])).toEqual([
      ["# uses remaining", undefined, 17],
    ]);
  });
});

describe("select all filters by default", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("enables every filter that is not hidden, in every preset", () => {
    const item = parseClipboard(RareItem.rawText)._unsafeUnwrap();
    const { presets } = presetsFor(item, true);

    const stats = presets.flatMap((preset) => preset.stats);
    expect(stats.some((f) => f.hidden && f.disabled)).toBe(true);
    for (const filter of stats.filter(
      (f) => !f.hidden && f.tag !== FilterTag.Pseudo,
    )) {
      expect(filter.disabled).toBe(false);
    }
  });

  it("ticks the item's lines and leaves their sums unticked", () => {
    const { presets } = presetsFor(
      parseClipboard(RING_WITH_SUMS)._unsafeUnwrap(),
      true,
    );

    const shown = presets[0].stats.filter((f) => !f.hidden);
    expect(shown.map((f) => [f.statRef, f.disabled])).toEqual([
      ["#% to Fire Resistance", false],
      ["#% to Cold Resistance", false],
      ["# to maximum Life", false],
      ["#% total Elemental Resistance", true],
    ]);
  });
});
