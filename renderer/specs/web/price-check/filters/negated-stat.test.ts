import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTestCreateOptions } from "@specs/helper";
import { RareItem, UniqueItem } from "@specs/Parser/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const LIGHT_RADIUS = "#% increased Light Radius";
const ATTR_REQ = "#% increased Attribute Requirements";

// RareItem with its Light Radius line negated and a negated
// "reduced Attribute Requirements" suffix added.
const NEGATED_RARE =
  RareItem.rawText.replace(
    "15% increased Light Radius",
    "10(8-12)% reduced Light Radius",
  ) +
  '{ Suffix Modifier "of the Philosopher" (Tier: 3) }\n' +
  "15(15-18)% reduced Attribute Requirements\n";

function parse(text: string) {
  return parseClipboard(text)._unsafeUnwrap();
}

function pseudoFilter(text: string, statRef: string) {
  const { presets } = createPresets(parse(text), createTestCreateOptions());
  return presets[0].stats.find((filter) => filter.statRef === statRef)!;
}

describe("negated stat wording", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses a 'reduced' line as a negative roll of the 'increased' stat", () => {
    const stat = parse(NEGATED_RARE)
      .newMods.flatMap((mod) => mod.stats)
      .find((stat) => stat.stat.ref === ATTR_REQ);

    expect(stat?.roll).toMatchObject({ value: -15, min: -18, max: -15 });
  });

  it("searches 'at least 15% reduced' for a stat where lower is better", () => {
    const filter = pseudoFilter(NEGATED_RARE, ATTR_REQ);

    expect(filter.text).toBe("#% reduced Attribute Requirements");
    expect(filter.roll).toMatchObject({
      value: 15,
      min: 15,
      max: undefined,
      default: { min: 15, max: 17 },
      isNegated: true,
      tradeInvert: true,
    });
  });

  it("searches 'at most 11% reduced' for a stat where higher is better", () => {
    const filter = pseudoFilter(NEGATED_RARE, LIGHT_RADIUS);

    expect(filter.text).toBe("#% reduced Light Radius");
    expect(filter.roll).toMatchObject({
      value: 10,
      min: undefined,
      max: 11,
      default: { min: 9, max: 11 },
      isNegated: true,
      tradeInvert: true,
    });
  });

  it("mirrors the roll bounds of a unique to positive numbers", () => {
    const text = UniqueItem.rawText.replace(
      "40% increased Mana Regeneration Rate\n--------",
      "10(8-12)% reduced Light Radius\n--------",
    );

    expect(pseudoFilter(text, LIGHT_RADIUS).roll).toMatchObject({
      value: 10,
      bounds: { min: 8, max: 12 },
      isNegated: true,
    });
  });

  it("leaves an 'increased' line as it is", () => {
    const roll = pseudoFilter(RareItem.rawText, LIGHT_RADIUS).roll;

    expect(roll).toMatchObject({ value: 15, isNegated: false });
    expect(roll?.tradeInvert).toBeFalsy();
  });
});
