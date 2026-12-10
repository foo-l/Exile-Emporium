import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTestCreateOptions } from "@specs/helper";
import { RareItem } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

// What the game copies without the advanced description: no
// "{ Prefix Modifier ... }" headers and no "(min-max)" roll ranges.
const PLAIN_TEXT = RareItem.rawText
  .split("\n")
  .filter((line) => !line.startsWith("{"))
  .join("\n")
  .replace(/\(\d+-\d+\)/g, "");

function defaultRange(clipboard: string, statRef: string) {
  const item = parseClipboard(clipboard)._unsafeUnwrap();
  const { presets } = createPresets(item, createTestCreateOptions());
  const filter = presets[0].stats.find((stat) => stat.statRef === statRef);
  return filter?.roll?.default;
}

describe("default search range of a stat (10%)", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("is applied around the value when the text has no roll ranges", () => {
    expect(defaultRange(PLAIN_TEXT, "# to Accuracy Rating")).toEqual({
      min: 51,
      max: 63,
    });
  });

  it("stays inside the roll range when the text has one", () => {
    // +57(41-60) to Accuracy Rating
    expect(defaultRange(RareItem.rawText, "# to Accuracy Rating")).toEqual({
      min: 51,
      max: 60,
    });
    // a modifier without a range in advanced text has a fixed value
    expect(defaultRange(RareItem.rawText, "#% increased Light Radius")).toEqual(
      { min: 15, max: 15 },
    );
  });
});
