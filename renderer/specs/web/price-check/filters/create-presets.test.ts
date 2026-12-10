import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTestCreateOptions } from "@specs/helper";
import { MagicItem, RareItem } from "@specs/Parser/items";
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
