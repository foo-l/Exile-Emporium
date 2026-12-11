import { init } from "@/assets/data";
import { ModifierType } from "@/parser/modifiers";
import { tryParseTranslation } from "@/parser/stat-translations";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";

// Real stat data: stat-translation.test.ts mocks @/assets/data for the whole file.
function parse(string: string, modType: ModifierType, refName?: string) {
  return tryParseTranslation({ string, unscalable: false }, modType, {
    refName,
  });
}

describe("one stat line with several trade ids", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it.each([
    ["Sandstorm Visage", "explicit.stat_1464727508"],
    ["Vestige of Darkness", "explicit.stat_2080373320"],
  ])("picks the trade id of %s by the item name", (refName, tradeId) => {
    const parsed = parse(
      "Enemies in your Presence are Blinded",
      ModifierType.Explicit,
      refName,
    );

    expect(parsed?.stat.trade.ids).toEqual({ explicit: [tradeId] });
  });

  it("falls back to the trade site's stat list for an unknown item name", () => {
    const parsed = parse(
      "Enemies in your Presence are Blinded",
      ModifierType.Explicit,
      "Some Other Unique",
    );

    // a naive stat built from the trade site list carries no game stat id
    expect(parsed?.stat).not.toHaveProperty("id");
    expect(parsed?.stat.trade.ids).toEqual({
      explicit: ["explicit.stat_1464727508"],
    });
  });

  it("merges both explicit ids of '# to maximum Runic Ward'", () => {
    const parsed = parse("+50 to maximum Runic Ward", ModifierType.Explicit);

    expect(parsed?.stat.trade.ids.explicit).toEqual([
      "explicit.stat_3336230913",
      "explicit.stat_774059442",
    ]);
  });

  it("merges both explicit ids of the Delirium Fog tablet stat", () => {
    const parsed = parse(
      "Delirium Fog in Map lasts 5 additional seconds before dissipating",
      ModifierType.Explicit,
    );

    expect(parsed?.stat.trade.ids.explicit).toEqual([
      "explicit.stat_1174954559",
      "explicit.stat_3226351972",
    ]);
  });

  it("gives a rune Runic Ward line the same ids before and after an explicit one", () => {
    const line = "+50 to maximum Runic Ward";
    const before = parse(line, ModifierType.Augment)?.stat.trade.ids;
    parse(line, ModifierType.Explicit);
    const after = parse(line, ModifierType.Augment)?.stat.trade.ids;

    // the rune-only stat, not the explicit one with merged ids
    expect(before).toEqual({
      explicit: ["explicit.stat_774059442"],
      implicit: ["implicit.stat_774059442"],
      rune: ["rune.stat_774059442"],
    });
    expect(after).toEqual(before);
  });
});
