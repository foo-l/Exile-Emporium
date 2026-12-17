import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTestCreateOptions } from "@specs/helper";
import { RareItem } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const REQUIREMENTS = [
  "# Strength Requirement",
  "# Dexterity Requirement",
  "# Intelligence Requirement",
];

const WITH_REQUIREMENT = (stat: string, roll = 40) =>
  RareItem.rawText +
  '{ Suffix Modifier "of the Philosopher" (Tier: 3) }\n' +
  `+${stat.replace("#", `${roll}(30-50)`)}\n`;

function statFilter(text: string, statRef: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  const { presets } = createPresets(item, createTestCreateOptions());
  return presets[0].stats.find((filter) => filter.statRef === statRef)!;
}

describe("attribute requirement mods", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it.each(REQUIREMENTS)("%s fills the maximum, not the minimum", (ref) => {
    const filter = statFilter(WITH_REQUIREMENT(ref), ref);

    expect(filter.roll?.min).toBeUndefined();
    expect(filter.roll?.max).toBeDefined();
  });

  it("rates the lowest requirement as the best roll", () => {
    const [ref] = REQUIREMENTS;

    expect(statFilter(WITH_REQUIREMENT(ref, 30), ref).roll?.goodness).toBe(1);
    expect(statFilter(WITH_REQUIREMENT(ref, 50), ref).roll?.goodness).toBe(0);
  });
});
