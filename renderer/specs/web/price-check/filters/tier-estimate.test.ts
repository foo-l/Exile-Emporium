import { ItemRarity, parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { FilterTag } from "@/web/price-check/filters/interfaces";
import {
  estimateTiers,
  mayEstimateTier,
} from "@/web/price-check/filters/tier-estimate";
import {
  loadTiers,
  type TierData,
} from "@/web/price-check/filters/tier-ladder";
import { createTestCreateOptions } from "@specs/helper";
import { RARE_BOW, RARE_GLOVES, RARE_RING } from "../../../../e2e/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const plain = (text: string) =>
  text.replace(/^\{.*\}\n/gm, "").replace(/\(\d+-\d+\)/g, "");
const RING = plain(RARE_RING).replace(
  "Resistances\n",
  "Resistances (implicit)\n",
);
const BOW = plain(RARE_BOW);
const GLOVES = plain(RARE_GLOVES);
const COLD = "#% to Cold Resistance";

function row(text: string, statRef: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  const filter = createPresets(item, createTestCreateOptions())
    .presets.flatMap((preset) => preset.stats)
    .find((f) => f.statRef === statRef);
  if (!filter) throw new Error(`no row ${statRef}`);
  return { item, filter };
}

describe("the tier worked out from the value of a row", () => {
  let data: TierData;
  beforeEach(async () => {
    setupTests();
    await init("en");
    data = await loadTiers();
  });

  function own(text: string, statRef: string, fromScreen = false) {
    const { item, filter } = row(text, statRef);
    return estimateTiers(data, filter, item, fromScreen)?.find(
      (tier) => tier.own,
    );
  }

  it.each([
    ["Adds # to # Lightning damage to Attacks", 4, "1–2 / 33–40"],
    ["# to Accuracy Rating", 1, "451–550"],
    ["# to Dexterity", 3, "28–30"],
    [COLD, 3, "31–35"],
  ])("finds the tier the advanced text names", (ref, tier, range) => {
    expect(own(GLOVES, ref)).toMatchObject({ tier, text: range });
  });

  it("leaves the parsed item as it is", () => {
    const { item, filter } = row(RING, COLD);
    const before = structuredClone(filter.sources[0].modifier.info);

    expect(estimateTiers(data, filter, item, false)).toBeDefined();
    expect(filter.sources[0].modifier.info).toEqual(before);
    expect(before.tier).toBeUndefined();
    expect(before.generation).toBeUndefined();
  });

  it("gives none for a stat that a hybrid modifier or the other affix has too", () => {
    // 57 is a tier of the pure modifier as well
    expect(own(BOW, "# to Accuracy Rating")).toBeUndefined();
    expect(own(GLOVES, "#% increased Evasion Rating")).toBeUndefined();
    expect(own(RING, "#% increased Mana Regeneration Rate")).toBeUndefined();
  });

  it("gives none for a value of no tier, or of two", () => {
    const value = (n: number) => RING.replace("+15%", `+${n}%`);
    expect(own(value(900), COLD)).toBeUndefined();

    const { item, filter } = row(RING, COLD);
    const key = "suffix base_cold_damage_resistance_%";
    const twice: TierData = {
      ...data,
      groups: [{ [key]: 0 }],
      bases: { "Prismatic Ring": 0 },
      unsure: [[]],
      ladders: [
        [
          [70, [[14, 20]]],
          [1, [[10, 15]]],
        ],
      ],
    };
    expect(estimateTiers(twice, filter, item, false)).toBeUndefined();
    // the item level allows only one of them
    const low = { ...item, itemLevel: 60 };
    expect(estimateTiers(twice, filter, low, false)?.[1].own).toBe(true);
    const unknown = { ...item, itemLevel: undefined };
    expect(estimateTiers(twice, filter, unknown, false)).toBeUndefined();
  });

  it("gives none for a unique, a property, a sum or an implicit modifier", () => {
    const { item, filter } = row(RING, COLD);
    expect(
      mayEstimateTier(filter, { ...item, rarity: ItemRarity.Unique }, false),
    ).toBe(false);
    for (const tag of [FilterTag.Property, FilterTag.Pseudo]) {
      expect(mayEstimateTier({ ...filter, tag }, item, false)).toBe(false);
    }
    expect(
      mayEstimateTier(
        { ...filter, sources: [...filter.sources, ...filter.sources] },
        item,
        false,
      ),
    ).toBe(false);
    expect(own(RING, "#% to all Elemental Resistances")).toBeUndefined();
  });

  it("gives none for an advanced text, with or without a tier in it", () => {
    for (const text of [RARE_RING, RARE_RING.replace(/ \(Tier: \d+\)/g, "")]) {
      const { item, filter } = row(text, COLD);
      expect(mayEstimateTier(filter, item, false)).toBe(false);
    }
  });

  it("gives none where something else changed the values", () => {
    const { item, filter } = row(RING, COLD);
    expect(mayEstimateTier(filter, item, false)).toBe(true);
    expect(
      mayEstimateTier(filter, { ...item, isSanctified: true }, false),
    ).toBe(false);
    expect(mayEstimateTier(filter, { ...item, quality: 20 }, false)).toBe(
      false,
    );
    expect(
      own(RING.replace("+15%", "20% increased Effect of Suffixes\n+15%"), COLD),
    ).toBeUndefined();
  });

  it("on a screen read, a line can also be an implicit, a rune or an enchant", () => {
    expect(own(RING, COLD, true)?.tier).toBe(7);

    // a Sapphire Ring has the stat as its implicit modifier
    const sapphire = RING.replace("Prismatic Ring", "Sapphire Ring");
    expect(own(sapphire, COLD)?.tier).toBe(7);
    expect(own(sapphire, COLD, true)).toBeUndefined();

    // a rune gives gloves one of these stats, and not the other
    expect(own(GLOVES, COLD, true)).toBeUndefined();
    expect(own(GLOVES, "# to Accuracy Rating", true)?.tier).toBe(1);

    const corrupted = `${RING}--------\nCorrupted\n`;
    expect(own(corrupted, COLD)?.tier).toBe(7);
    expect(own(corrupted, COLD, true)).toBeUndefined();
  });
});
