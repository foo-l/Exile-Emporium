import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { affixOf, tierRange } from "@/web/price-check/filters/tier-detail";
import { createTestCreateOptions } from "@specs/helper";
import {
  ArmourHighValueRareItem,
  HighCritWeapon,
  ItemAllTheModifierTypes,
  RareWithImplicit,
  SpectreIncSpirit,
  TwoImplicitItem,
} from "@specs/Parser/items";
import { FilterTag } from "@/web/price-check/filters/interfaces";
import { RARE_BOW, WAYSTONE } from "../../../../e2e/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

function filters(text: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  const { presets } = createPresets(item, createTestCreateOptions());
  return { item, stats: presets[0].stats };
}

function find(text: string, statRef: string) {
  const { item, stats } = filters(text);
  const filter = stats.find((f) => f.statRef === statRef);
  if (!filter)
    throw new Error(`no row ${statRef}: ${stats.map((f) => f.statRef)}`);
  return { item, filter };
}

describe("tier detail of a stat row", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("a one-value stat gives its tier and range", () => {
    const { item, filter } = find(RARE_BOW, "# to Accuracy Rating");

    expect(tierRange(filter, item)).toEqual({ tier: 1, text: "41–60" });
    expect(affixOf(filter)).toBe("suffix");
  });

  it("decimals stay as the copy writes them", () => {
    const text = ItemAllTheModifierTypes.rawText.replace(
      "7.59(7-7.9)%",
      "7.59(7.41-7.9)%",
    );
    const { item, filter } = find(
      text,
      "Leeches #% of Physical Damage as Mana",
    );

    expect(tierRange(filter, item)?.text).toBe("7.41–7.9");
  });

  it("a negated stat is ordered low to high", () => {
    const { item, filter } = find(
      ArmourHighValueRareItem.rawText,
      "#% increased Duration of Bleeding on You",
    );

    expect(tierRange(filter, item)).toEqual({ tier: 3, text: "46–50" });
  });

  it("a line that a sum would only repeat keeps its row, with the range", () => {
    const { item, stats } = filters(TwoImplicitItem.rawText);
    expect(stats.map((f) => f.statRef)).not.toContain(
      "#% total to Fire Resistance",
    );
    const filter = stats.find((f) => f.statRef === "#% to Fire Resistance")!;

    expect(tierRange(filter, item)).toEqual({ tier: 3, text: "31–35" });
    expect(affixOf(filter)).toBe("suffix");
  });

  it("a row from two modifiers gives no range and no letter", () => {
    const { item, stats } = filters(TwoImplicitItem.rawText);
    const filter = stats.find((f) => f.statRef === "+# total maximum Life")!;

    expect(filter.sources.length).toBe(2);
    expect(tierRange(filter, item)).toBeUndefined();
    expect(affixOf(filter)).toBeUndefined();
  });

  it("a property row gives nothing", () => {
    const { item, stats } = filters(HighCritWeapon.rawText);
    const filter = stats.find((f) => f.statRef === "Critical Hit Chance: #%")!;

    expect(filter.sources.length).toBe(1);
    expect(tierRange(filter, item)).toBeUndefined();
    expect(affixOf(filter)).toBeUndefined();
  });

  it("a property row from one ranged modifier gives no range", () => {
    const { item, stats } = filters(SpectreIncSpirit.rawText);
    const filter = stats.find((f) => f.statRef === "Spirit: #%")!;

    expect(filter.sources[0].contributes?.min).toBe(51);
    expect(tierRange(filter, item)).toBeUndefined();
  });

  it("an implicit row has no tier, so no range and no letter", () => {
    const item = parseClipboard(RareWithImplicit.rawText)._unsafeUnwrap();
    const filter = createPresets(item, createTestCreateOptions())
      .presets.flatMap((preset) => preset.stats)
      .find((f) => f.tag === FilterTag.Implicit)!;

    expect(filter.sources[0].contributes?.min).toBe(7);
    expect(tierRange(filter, item)).toBeUndefined();
    expect(affixOf(filter)).toBeUndefined();
  });

  it("a corrupted modifier gives no letter", () => {
    const { filter } = find(RARE_BOW, "# to Accuracy Rating");
    const [source] = filter.sources;
    const corrupted = {
      ...filter,
      sources: [
        {
          ...source,
          modifier: {
            ...source.modifier,
            info: { ...source.modifier.info, generation: "corrupted" as const },
          },
        },
      ],
    };

    expect(affixOf(corrupted)).toBeUndefined();
  });

  it("float noise is dropped from the bounds", () => {
    const { item, filter } = find(RARE_BOW, "# to Accuracy Rating");
    const [source] = filter.sources;
    const noisy = {
      ...filter,
      sources: [
        { ...source, contributes: { value: 0.5, min: 0.1 + 0.2, max: 0.7 } },
      ],
    };

    expect(tierRange(noisy, item)?.text).toBe("0.3–0.7");
  });

  it("a two-value stat gives no range", () => {
    const { item, stats } = filters(
      TwoImplicitItem.rawText +
        '{ Prefix Modifier "Shocking" (Tier: 4) }\nAdds 5(1-5) to 82(62-89) Lightning Damage\n',
    );
    const filter = stats.find((f) =>
      f.statRef.startsWith("Adds # to # Lightning"),
    )!;

    expect(filter.sources.length).toBe(1);
    expect(tierRange(filter, item)).toBeUndefined();
  });

  it("a legacy roll gives no range", () => {
    const { item, filter } = find(
      RARE_BOW.replace("+57(41-60)", "+65(41-60)"),
      "# to Accuracy Rating",
    );

    expect(tierRange(filter, item)).toBeUndefined();
  });

  it("a stat without a bracket gives no range", () => {
    const { item, stats } = filters(RARE_BOW);
    const filter = stats.find(
      (f) => f.statRef === "#% increased Light Radius",
    )!;

    expect(tierRange(filter, item)).toBeUndefined();
  });

  it("maps and tablets give no range", () => {
    const { item, stats } = filters(WAYSTONE);
    const damage = stats.find((f) => f.statRef.includes("Monster Damage"))!;

    expect(damage.sources[0].modifier.info.tier).toBe(1);
    expect(tierRange(damage, item)).toBeUndefined();
  });

  it("a plain copy gives no range and no affix", () => {
    const plain = RARE_BOW.replace(/^\{.*\}\n/gm, "").replace(
      /\(\d+-\d+\)/g,
      "",
    );
    const { item, filter } = find(plain, "# to Accuracy Rating");

    expect(tierRange(filter, item)).toBeUndefined();
    expect(affixOf(filter)).toBeUndefined();
  });
});
