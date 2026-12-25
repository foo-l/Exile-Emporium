import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import {
  compareWorn,
  differenceText,
} from "@/web/price-check/worn-item/compare-worn";
import { setupTests } from "@specs/vitest.setup";
import {
  ArmourHighValueRareItem,
  NewExplicitTypeDefinitions,
} from "@specs/Parser/items";
import { beforeEach, describe, expect, it } from "vitest";
import { MAGIC_MAUL, RARE_BOW } from "../../../../e2e/items";

const ACCURACY = "# to Accuracy Rating";
const BLEEDING = "#% reduced Duration of Bleeding on You";
const LIGHTNING = "Adds # to # Lightning Damage";

function compare(checked: string, worn: string) {
  return compareWorn(
    parseClipboard(checked)._unsafeUnwrap(),
    parseClipboard(worn)._unsafeUnwrap(),
  );
}

describe("compareWorn", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("finds no difference between an item and itself", () => {
    expect(compare(RARE_BOW, RARE_BOW)).toEqual([]);
  });

  it("gives the difference in a stat both have, in both directions", () => {
    const better = RARE_BOW.replace("+57(41-60)", "+60(41-60)");
    expect(compare(better, RARE_BOW)).toEqual([
      { text: ACCURACY, delta: 3, better: true },
    ]);
    expect(compare(RARE_BOW, better)).toEqual([
      { text: ACCURACY, delta: -3, better: false },
    ]);
  });

  it("shows a stat only one of them has as gained or lost", () => {
    const without = RARE_BOW.replace("+57(41-60) to Accuracy Rating\n", "");
    expect(compare(RARE_BOW, without)).toEqual([
      { text: ACCURACY, delta: 57, better: true, only: "checked" },
    ]);
    expect(compare(without, RARE_BOW)).toEqual([
      { text: ACCURACY, delta: -57, better: false, only: "worn" },
    ]);
  });

  it("judges a stat where lower is better, in the wording of the items", () => {
    const text = ArmourHighValueRareItem.rawText;
    const less = text.replace("48(50-46)% reduced", "46(50-46)% reduced");
    expect(compare(less, text)).toEqual([
      { text: BLEEDING, delta: -2, better: false },
    ]);
  });

  it("compares the computed properties both have", () => {
    const text = ArmourHighValueRareItem.rawText;
    const [armour, ...rest] = compare(
      text.replace("Armour: 3075", "Armour: 3175"),
      text,
    );
    expect(armour).toEqual({
      text: "item.armour",
      property: true,
      delta: 100,
      better: true,
    });
    expect(rest).toEqual([]);
  });

  it("counts a weapon without elemental damage by its physical damage", () => {
    const physical = RARE_BOW.replace(/^Elemental Damage.*\n/m, "").replace(
      /^\{ Prefix.*\nAdds.*\n/gm,
      "",
    );
    const differences = compare(physical, RARE_BOW);
    // 86 elemental damage at 1.2 attacks per second, between whole totals
    expect(differences.find((d) => d.text === "item.total_dps")).toEqual({
      text: "item.total_dps",
      property: true,
      delta: -104,
      better: false,
    });
    expect(differences.find((d) => d.text === LIGHTNING)).toEqual({
      text: LIGHTNING,
      delta: -43.5,
      better: false,
      only: "worn",
    });
  });

  it("names an allocated passive and gives it no number", () => {
    const text = NewExplicitTypeDefinitions.rawText;
    const other = text.replace("Allocates Cooked", "Allocates Void");
    expect(compare(other, text)).toEqual([
      { text: "Allocates Void", only: "checked" },
      { text: "Allocates Cooked", only: "worn" },
    ]);
  });

  it("compares weapons of different classes", () => {
    expect(compare(MAGIC_MAUL, RARE_BOW)).toContainEqual({
      text: "# to Strength",
      delta: 8,
      better: true,
      only: "checked",
    });
  });
});

describe("differenceText", () => {
  it.each([
    ["# to maximum Life", 23, "+23 to maximum Life"],
    ["+#% to Fire Resistance", -10, "-10% to Fire Resistance"],
    ["Adds # to # Fire Damage", 5, "Adds # to # Fire Damage: +5"],
    ["Has an additional Arrow", 1, "Has an additional Arrow: +1"],
    ["Allocates Void", undefined, "Allocates Void"],
  ])("%s with %s reads %s", (text, delta, expected) => {
    expect(differenceText(text, delta)).toBe(expected);
  });
});
