/** The duplicates filter of Mageblood: too complex for the trade site without a login. */
import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { createUniquePresets } from "@/web/price-check/filters/create-unique-filters";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import { Mageblood } from "@specs/Parser/items";
import { createTestCreateOptions } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

function preset(builtinBrowser: boolean) {
  const item = parseClipboard(Mageblood.rawText)._unsafeUnwrap();
  const options = { ...createTestCreateOptions(), builtinBrowser };
  const { filters, stats } = createUniquePresets(item, options).presets[0];
  const duplicates = stats.find((s) => s.tradeId.includes("item.duplicates"))!;
  return { item, filters, stats, duplicates };
}

describe("Mageblood duplicates", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("is on by default only with the built-in browser", () => {
    expect(preset(true).duplicates.disabled).toBe(false);
    expect(preset(false).duplicates.disabled).toBe(true);
  });

  it.each([
    [1, { min: 1 }, { min: 2 }],
    [2, { min: 2, max: 2 }, { min: 1, max: 3 }],
  ])(
    "one known legacy and %i duplicates count over every legacy",
    (count, value, each) => {
      const { item, filters, stats, duplicates } = preset(true);
      duplicates.roll!.min = count;
      stats
        .filter((s) => s.statRef.startsWith("Legacy of"))
        .forEach((s, i) => (s.disabled = i > 0));

      const { query } = createTradeRequest(filters, stats, item);
      const group = query.stats.find((s) => s.type === "count")!;
      expect(group.value).toEqual(value);
      expect(group.filters.length).toBeGreaterThan(4);
      expect(group.filters.every((f) => f.value)).toBe(true);
      expect(group.filters[0].value).toEqual(each);
    },
  );

  it("counts no duplicates when the box is empty", () => {
    const { item, filters, stats, duplicates } = preset(true);
    duplicates.roll!.min = "";
    const { query } = createTradeRequest(filters, stats, item);
    expect(query.stats.some((s) => s.type === "count")).toBe(false);
  });

  it("three duplicates without a known legacy is not a valid Mageblood", () => {
    const { item, filters, stats, duplicates } = preset(true);
    duplicates.roll!.min = 3;
    for (const s of stats) {
      if (s.statRef.startsWith("Legacy of")) s.disabled = true;
    }
    expect(() => createTradeRequest(filters, stats, item)).toThrow(
      /^not valid Mageblood/,
    );
  });
});
