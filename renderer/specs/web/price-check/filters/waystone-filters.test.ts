import { parseClipboard } from "@/parser";
import { ItemCategory } from "@/parser/meta";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { FilterTag } from "@/web/price-check/filters/interfaces";
import { createTestCreateOptions } from "@specs/helper";
import { RareMap, RareMapFakeAllProps } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

function pseudoPreset(clipboard: string) {
  const item = parseClipboard(clipboard)._unsafeUnwrap();
  const { active, presets } = createPresets(item, createTestCreateOptions());
  expect(active).toBe("filters.preset_pseudo");
  return presets[0];
}

describe("waystone filters", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("searches the waystone base and tier, with no corrupted or item level filter", () => {
    const { filters } = pseudoPreset(RareMap.rawText);

    expect(filters.searchExact).toEqual({
      baseType: "Waystone (Tier 14)",
      baseTypeTrade: "Waystone (Tier 14)",
    });
    expect(filters.searchRelaxed).toEqual({
      category: ItemCategory.Map,
      disabled: false,
    });
    expect(filters.mapTier).toEqual({ value: 14, disabled: false });
    expect(filters.corrupted).toBeUndefined();
    expect(filters.itemLevel).toBeUndefined();
  });

  it("adds the waystone properties as disabled filters", () => {
    const { stats } = pseudoPreset(RareMap.rawText);

    expect(
      stats
        .filter((f) => f.tag === FilterTag.Property)
        .map((f) => [f.statRef, f.roll?.value, f.disabled, f.hidden]),
    ).toEqual([
      ["Revives Available: #", 2, true, "filters.hide_revives"],
      ["Monster Pack Size: #", 34, true, undefined],
      ["Rare Monsters: #", 28, true, undefined],
      ["Waystone Drop Chance: #%", 75, true, undefined],
    ]);
  });

  it("disables and hides every waystone modifier", () => {
    const { stats } = pseudoPreset(RareMap.rawText);
    const mods = stats.filter((f) => f.tag !== FilterTag.Property);

    expect(mods.map((f) => [f.tag, f.disabled, f.hidden])).toEqual(
      Array(5).fill([FilterTag.Explicit, true, "filters.hide_for_map"]),
    );
  });

  it("searches Monster Rarity and Monster Effectiveness under the rare and magic monster ids", () => {
    const { stats } = pseudoPreset(RareMapFakeAllProps.rawText);

    // "Revives Available: 0" makes no filter
    expect(
      stats
        .filter((f) => f.tag === FilterTag.Property)
        .map((f) => [f.statRef, f.tradeId]),
    ).toEqual([
      ["Monster Pack Size: #", ["item.map_pack_size"]],
      ["Magic Monsters: #", ["item.map_magic_monsters"]],
      ["Rare Monsters: #", ["item.map_rare_monsters"]],
      ["Waystone Drop Chance: #%", ["item.map_drop_chance"]],
      ["Map Item Rarity: #%", ["item.map_item_rarity"]],
      ["Monster Rarity: #%", ["item.map_rare_monsters"]],
      ["Monster Effectiveness: #%", ["item.map_magic_monsters"]],
    ]);
  });
});
