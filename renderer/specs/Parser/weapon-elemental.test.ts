import { parseClipboard } from "@/parser";
import { HighDamageRareItem } from "./items";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";

const PHYSICAL = "Physical Damage: 414-1,043 (augmented)";
const FIRST_SUFFIX = '{ Suffix Modifier "of Infamy"';
const RUNE = "36% increased Physical Damage (rune)";
const COLD_MOD = `{ Prefix Modifier "Frozen" (Tier: 5) — Damage, Elemental, Cold, Attack }
Adds 10(8-12) to 20(18-22) Cold Damage`;

// HighDamageRareItem with extra property lines, an extra prefix and an extra rune line
function crossbow(props: string[], rune?: string) {
  return HighDamageRareItem.rawText
    .replace(PHYSICAL, [PHYSICAL, ...props].join("\n"))
    .replace(FIRST_SUFFIX, `${COLD_MOD}\n${FIRST_SUFFIX}`)
    .replace(RUNE, rune ? `${RUNE}\n${rune}` : RUNE);
}

function elemental(clipboard: string) {
  const item = parseClipboard(clipboard)._unsafeUnwrap();
  return {
    elemental: item.weaponELEMENTAL,
    fire: item.weaponFIRE,
    cold: item.weaponCOLD,
    lightning: item.weaponLIGHTNING,
  };
}

describe("weapon elemental damage", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("reads Cold Damage and the flat cold modifier as cold only", () => {
    expect(elemental(crossbow(["Cold Damage: 10-20 (augmented)"]))).toEqual({
      elemental: 15,
      fire: undefined,
      cold: 15,
      lightning: undefined,
    });
  });

  it("adds Cold Damage and Lightning Damage into the elemental total", () => {
    const parsed = elemental(
      crossbow([
        "Cold Damage: 10-20 (augmented)",
        "Lightning Damage: 1-41 (augmented)",
      ]),
    );

    expect(parsed.elemental).toBe(36);
    // only the cold damage has a modifier the app can split out
    expect(parsed.cold).toBe(15);
    expect(parsed.lightning).toBeUndefined();
  });

  it("adds up two flat cold sources instead of keeping the last one", () => {
    const parsed = elemental(
      crossbow(
        ["Cold Damage: 14-26 (augmented)"],
        "Adds 4 to 6 Cold Damage (rune)",
      ),
    );

    expect(parsed).toMatchObject({ elemental: 20, cold: 20 });
  });

  it("keeps no weapon properties on a unique weapon", () => {
    const item = parseClipboard(
      crossbow(["Cold Damage: 10-20 (augmented)"]).replace(
        "Rarity: Rare\nDragon Core\nSiege Crossbow",
        "Rarity: Unique\nDouble Vision\nDyad Crossbow",
      ),
    )._unsafeUnwrap();

    expect([
      item.weaponPHYSICAL,
      item.weaponELEMENTAL,
      item.weaponCOLD,
      item.weaponAS,
      item.weaponCRIT,
      item.weaponRELOAD,
    ]).toEqual(Array(6).fill(undefined));
  });
});
