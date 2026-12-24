import { parseClipboard } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { FilterTag, StatFilter } from "@/web/price-check/filters/interfaces";
import { stashTextOf } from "@/web/price-check/filters/stash-text";
import { STASH_SEARCH_LIMIT } from "@/web/stash-search/defaults";
import { createTestCreateOptions } from "@specs/helper";
import { RARE_BOW } from "../../../../e2e/items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { describe, expect, it } from "vitest";

const filter = (
  text: string,
  { disabled = false, tag = FilterTag.Explicit } = {},
): StatFilter => ({
  tradeId: ["explicit.stat_1"],
  statRef: text,
  text,
  tag,
  sources: [],
  disabled,
});

describe("the stash search text of the ticked stats", () => {
  it.each([
    ["#% increased Attack Speed", '"increased Attack Speed"'],
    ["+# to maximum Life", '"to maximum Life"'],
    ["Adds # to # Fire Damage", '"Adds" "to" "Fire Damage"'],
    // the words before the number are the same on dozens of modifiers
    [
      "Small Passive Skills in Radius also grant #% increased Stun Threshold",
      '"Small Passive Skills in Radius also grant" "increased Stun Threshold"',
    ],
    ["1.5% of Damage\nper 10 Spirit", '"of Damage" "per" "Spirit"'],
    ["# % d'augmentation des Dégâts", '"d\'augmentation des Dégâts"'],
    ["火焰抗性 +#%", '"火焰抗性"'],
  ])("%j has its words without the numbers", (text, expected) => {
    expect(stashTextOf([filter(text)])).toEqual({ text: expected, leftOut: 0 });
  });

  it("holds no character with a meaning in the game's search", () => {
    expect(
      stashTextOf([filter('Grants "Doom" (Unique) to raros|raras')]).text,
    ).toBe('"Grants" "Doom" "Unique" "to raros" "raras"');
  });

  it("joins the stats with a space and leaves out what another term covers", () => {
    expect(
      stashTextOf([
        filter("Adds # to # Fire Damage"),
        filter("Adds # to # Cold Damage"),
        filter("# to maximum Life"),
        filter("# to maximum Life", { tag: FilterTag.Implicit }),
      ]),
    ).toEqual({
      text: '"Adds" "Fire Damage" "Cold Damage" "to maximum Life"',
      leftOut: 0,
    });
  });

  it("skips unticked stats and counts ticked ones that are no line of an item", () => {
    expect(
      stashTextOf([
        filter("# to Strength"),
        filter("# to Dexterity", { disabled: true }),
        filter("Total DPS: #", { tag: FilterTag.Property }),
        filter("#% total Elemental Resistance", { tag: FilterTag.Pseudo }),
        filter("# to Intelligence", { tag: FilterTag.Not }),
      ]),
    ).toEqual({ text: '"to Strength"', leftOut: 3 });
  });

  it("drops stats from the end until the text fits", () => {
    // in quotes 124, so two and the space between them are 249
    const long = (letter: string) => filter(letter.repeat(122));
    const two = stashTextOf([long("a"), long("b")]);
    expect(two.text).toHaveLength(249);
    expect(two.leftOut).toBe(0);

    expect(stashTextOf([long("a"), long("b"), long("c")])).toEqual({
      text: two.text,
      leftOut: 1,
    });
    expect(
      stashTextOf([filter("x".repeat(STASH_SEARCH_LIMIT - 2))]).text,
    ).toHaveLength(STASH_SEARCH_LIMIT);
    expect(stashTextOf([filter("x".repeat(STASH_SEARCH_LIMIT - 1))])).toEqual({
      text: "",
      leftOut: 1,
    });
  });

  it("is empty when nothing is ticked", () => {
    expect(stashTextOf([])).toEqual({ text: "", leftOut: 0 });
  });

  it("each term of a copied item is in the item's own text", async () => {
    setupTests();
    await init("en");
    const item = parseClipboard(RARE_BOW)._unsafeUnwrap();
    const { presets } = createPresets(item, createTestCreateOptions());
    const { text } = stashTextOf(
      presets[0].stats.map((stat) => ({ ...stat, disabled: false })),
    );

    // the added damage lines are part of the damage per second rows
    expect(text).toBe('"to Accuracy Rating" "increased Light Radius"');
    for (const term of ["to Accuracy Rating", "increased Light Radius"]) {
      expect(RARE_BOW).toContain(term);
    }
  });
});
