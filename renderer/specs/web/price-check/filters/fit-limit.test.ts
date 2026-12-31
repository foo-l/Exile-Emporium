import { beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import { ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { fitToLimit } from "@/web/price-check/filters/fit-limit";
import type { FilterPreset } from "@/web/price-check/filters/interfaces";
import {
  COMPLEXITY_LIMIT,
  estimateComplexity,
} from "@/web/price-check/trade/complexity";
import {
  createTradeRequest,
  withoutGrouping,
} from "@/web/price-check/trade/pathofexile-trade";
import { createTestCreateOptions } from "@specs/helper";
import { setupTests } from "@specs/vitest.setup";

// Listed on the trade site on 2026-12-31. With every row ticked its search
// counts 120, and 110 without the grouping by seller: the site refused it.
const BOW = `Item Class: Bows
Rarity: Rare
Corpse Volley
Warbow
--------
Physical Damage: 65-110 (augmented)
Lightning Damage: 9-234
Critical Hit Chance: 5.00%
Attacks per Second: 1.31 (augmented)
--------
Requires: Level 75, 41 Str, 153 Dex
--------
Sockets: S S
--------
Item Level: 81
--------
{ Implicit Modifier \u2014 Attack }
+20% to Maximum Quality (implicit)
{ Implicit Modifier \u2014 Attack }
50% reduced Projectile Range (implicit)
--------
{ Prefix Modifier "Ranger's" (Tier: 3) \u2014 Attack }
+401(347-450) to Accuracy Rating
{ Prefix Modifier "Vapourising" (Tier: 1) \u2014 Damage, Elemental, Lightning, Attack }
Adds 9(1-12) to 234(202-234) Lightning Damage
{ Suffix Modifier "of Acclaim" (Tier: 1) \u2014 Attack, Speed }
19(17-19)% increased Attack Speed
{ Suffix Modifier "of the Lamprey" (Tier: 2) \u2014 Life, Physical, Attack }
Leeches 8.76(8-8.9)% of Physical Damage as Life
{ Suffix Modifier "of Nourishment" (Tier: 1) \u2014 Life, Attack }
Grants 5 Life per Enemy Hit
{ Prefix Modifier "Razor-sharp" (Tier: 3) \u2014 Damage, Physical, Attack }
Adds 19(16-24) to 33(28-42) Physical Damage
`;

// Two defence rows and six modifier rows: 115, and 105 without the grouping.
const HELMET = `Item Class: Helmets
Rarity: Rare
Chimeric Shelter
Champion Helm
--------
Armour: 303 (augmented)
Evasion Rating: 276 (augmented)
--------
Requires: Level 75, 59 Str, 59 Dex
--------
Item Level: 82
--------
{ Prefix Modifier "Fencer's" (Tier: 5) \u2014 Defences }
54(43-55)% increased Armour and Evasion
{ Prefix Modifier "Athlete's" (Tier: 2) \u2014 Life }
+145(140-159) to maximum Life
{ Prefix Modifier "Hoarder's" (Tier: 1) \u2014 Drop }
18(16-19)% increased Rarity of Items found
{ Suffix Modifier "of Tzteosh" (Tier: 1) \u2014 Elemental, Fire, Resistance }
+44(41-45)% to Fire Resistance
{ Suffix Modifier "of the Yeti" (Tier: 5) \u2014 Elemental, Cold, Resistance }
+23(21-25)% to Cold Resistance
{ Suffix Modifier "of the Maelstrom" (Tier: 3) \u2014 Elemental, Lightning, Resistance }
+31(31-35)% to Lightning Resistance
{ Suffix Modifier "of Reinforced Skin" (Tier: 10) \u2014 Defences }
+27(12-29) to Stun Threshold
`;

// One defence and four modifiers: 100, which the site answered.
const ROBE = `Item Class: Body Armours
Rarity: Rare
Soul Jack
Vile Robe
--------
Energy Shield: 171
--------
Requires: Level 65, 78 Int
--------
Item Level: 65
--------
{ Prefix Modifier "Robust" (Tier: 8) \u2014 Life }
+82(80-99) to maximum Life
{ Prefix Modifier "Duchess'" (Tier: 3) \u2014 Defences }
+52(51-53) to Spirit
{ Suffix Modifier "of the Proficient" (Tier: 1) \u2014 Attribute }
35% reduced Attribute Requirements
{ Suffix Modifier "of the Penguin" (Tier: 7) \u2014 Elemental, Cold, Resistance }
+12(11-15)% to Cold Resistance
`;

function presetOf(text: string): { item: ParsedItem; preset: FilterPreset } {
  const item = parseClipboard(text)._unsafeUnwrap();
  const { active, presets } = createPresets(item, {
    ...createTestCreateOptions(),
    collapseListings: "api",
    defaultAllSelected: true,
  });
  return { item, preset: presets.find((preset) => preset.id === active)! };
}

/** What the site counts for the search once the grouping by seller is left out. */
function complexity(item: ParsedItem, preset: FilterPreset): number {
  const request = createTradeRequest(preset.filters, preset.stats, item);
  return estimateComplexity(withoutGrouping(request) ?? request);
}

const ticked = (preset: FilterPreset) =>
  preset.stats
    .filter((row) => !row.disabled && !row.hidden)
    .map((row) => row.text);
const leftOut = (preset: FilterPreset) =>
  preset.stats.filter((row) => row.overLimit).map((row) => row.text);

describe("fitToLimit", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("starts from a search the site would refuse", () => {
    const bow = presetOf(BOW);
    expect(complexity(bow.item, bow.preset)).toBe(110);
    const helmet = presetOf(HELMET);
    expect(complexity(helmet.item, helmet.preset)).toBe(105);
  });

  it("unticks the rows that repeat the damage of a weapon first, then the implicit modifiers", () => {
    const { item, preset } = presetOf(BOW);
    const before = ticked(preset);

    fitToLimit([preset], item);

    // room is kept for the one filter a click in the listings adds
    expect(complexity(item, preset)).toBe(COMPLEXITY_LIMIT - 10);
    expect(leftOut(preset)).toEqual([
      "Attacks per Second: #",
      "Critical Hit Chance: #%",
      "#% to Maximum Quality",
      "#% reduced Projectile Range",
    ]);
    expect(ticked(preset)).toEqual(
      before.filter((text) => !leftOut(preset).includes(text)),
    );
  });

  it("then unticks the modifiers of the lowest tiers", () => {
    const { item, preset } = presetOf(HELMET);

    fitToLimit([preset], item);

    expect(complexity(item, preset)).toBe(COMPLEXITY_LIMIT - 10);
    // tiers 5, 3 and 10, in the order of the list
    expect(leftOut(preset)).toEqual([
      "#% to Cold Resistance",
      "#% to Lightning Resistance",
      "# to Stun Threshold",
    ]);
  });

  it("keeps a row the player's own rule ticks, and takes the next one", () => {
    const { item, preset } = presetOf(HELMET);

    fitToLimit([preset], item, (row) => row.text === "# to Stun Threshold");

    expect(complexity(item, preset)).toBe(COMPLEXITY_LIMIT - 10);
    expect(leftOut(preset)).not.toContain("# to Stun Threshold");
    expect(leftOut(preset)).toHaveLength(3);
  });

  it("fills the room it kept when the search already has a currency", () => {
    const { item, preset } = presetOf(HELMET);
    preset.filters.trade.currency = "exalted";

    fitToLimit([preset], item);

    expect(complexity(item, preset)).toBe(COMPLEXITY_LIMIT);
    expect(leftOut(preset)).toHaveLength(3);
  });

  it("changes nothing in a search the site accepts", () => {
    const { item, preset } = presetOf(ROBE);
    const before = ticked(preset);

    fitToLimit([preset], item);

    expect(ticked(preset)).toEqual(before);
    expect(leftOut(preset)).toEqual([]);
  });

  it("leaves a unique item alone: its search is counted another way", () => {
    const { item, preset } = presetOf(BOW);
    const before = ticked(preset);

    fitToLimit([preset], { ...item, rarity: ItemRarity.Unique });

    expect(ticked(preset)).toEqual(before);
  });
});
