import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { NormalShield, WandRareItem } from "./items";

// upstream issue 1135, shortened
const trap = (skill: string) => `Item Class: Traps
Rarity: Rare
Rapture Implement
Medallion Trap
--------
Item Level: 54
--------
Grants Skill: ${skill}
--------
{ Suffix Modifier "of Ease" (Tier: 4) — Attack, Speed }
9(8-10)% increased Attack Speed
`;

function parse(text: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  return {
    unknown: item.unknownModifiers.map((mod) => mod.text),
    stats: item.statsByType.map((calc) => calc.stat.ref),
  };
}

describe("granted skill lines", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("does not report a trap's own skill as not recognized", () => {
    const result = parse(trap("Shrapnel Trap"));
    expect(result.unknown).toEqual([]);
    expect(result.stats).toEqual(["#% increased Attack Speed"]);
  });

  it("keeps a trap skill the trade site can search", () => {
    expect(parse(trap("Level 10 Conduit")).stats).toContain(
      "Grants Skill: Level # Conduit",
    );
  });

  it("still skips Raise Shield on a shield", () => {
    expect(parse(NormalShield.rawText)).toEqual({ unknown: [], stats: [] });
  });

  it("keeps a granted skill on an item that is not a trap", () => {
    expect(parse(WandRareItem.rawText).stats).toContain(
      "Grants Skill: Level # Chaos Bolt",
    );
  });

  it("still reports an unknown granted skill on an item that is not a trap", () => {
    const wand = WandRareItem.rawText.replace("Chaos Bolt", "No Such Skill");
    expect(parse(wand).unknown).toEqual([
      "Grants Skill: Level 20 No Such Skill",
    ]);
  });
});
