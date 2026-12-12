import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTestCreateOptions } from "@specs/helper";
import { FracturedItem, RareItem } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const ATTACK_LEVELS = "# to Level of all Attack Skills";
const SPELL_LEVELS = "# to Level of all Spell Skills";
const ACCURACY = "# to Accuracy Rating";

// What the game copies without the advanced description.
function plain(text: string) {
  return text
    .split("\n")
    .filter((line) => !line.startsWith("{"))
    .join("\n")
    .replace(/\(\d+(\.\d+)?-\d+(\.\d+)?\)/g, "");
}

function rollOf(text: string, statRef: string, presetId?: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  const { presets } = createPresets(item, createTestCreateOptions());
  const preset = presetId
    ? presets.find((p) => p.id === presetId)!
    : presets[0];
  return preset.stats.find((stat) => stat.statRef === statRef)?.roll;
}

describe("default search value of a skill level stat", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("starts at its value", () => {
    expect(
      rollOf(plain(FracturedItem.rawText), ATTACK_LEVELS)?.default.min,
    ).toBe(3);
  });

  it("starts at its value when it is a single level", () => {
    const text = plain(FracturedItem.rawText).replace(
      "+3 to Level of all Attack Skills",
      "+1 to Level of all Attack Skills",
    );
    expect(rollOf(text, ATTACK_LEVELS)?.default.min).toBe(1);
  });

  it("starts at its value in the base item preset", () => {
    // three explicit lines in all, so the base item preset exists
    const text =
      plain(RareItem.rawText)
        .split("\n")
        .filter((line) => !line.startsWith("Adds "))
        .join("\n") + "+3 to Level of all Spell Skills\n";
    expect(
      rollOf(text, SPELL_LEVELS, "filters.preset_base_item")?.default.min,
    ).toBe(3);
  });

  it("is left alone by other stats, which keep the percent", () => {
    expect(rollOf(plain(RareItem.rawText), ACCURACY)?.default.min).toBe(51);
  });
});
