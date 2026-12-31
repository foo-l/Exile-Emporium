import {
  createClipboardFromOcr,
  findItemInOcrText,
  ItemCategory,
  ItemRarity,
  parseClipboard,
} from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import { createTestCreateOptions } from "@specs/helper";
import { RareItem } from "./items";
import { beforeEach, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

// What the game draws on screen: small-caps header, no "Item Class"/"Rarity"
// lines, no separators and no "{ Prefix Modifier ... }" headers.
const RARE_BOW_TOOLTIP = `OBLIVION STRIKE
RIDER BOW
Bow
Physical Damage: 36-61
Critical Hit Chance: 5.00%
Attacks per Second: 1.20
Requires: Level 51, 103 Dex
Adds 5 to 82 Lightning Damage
Adds 27 to 36 Fire Damage
Adds 9 to 13 Cold Damage
+57 to Accuracy Rating
15% increased Light Radius`;

// Recognized by the bundled Tesseract build from a macOS capture of a window
// showing that tooltip among other interface text. Two lines are misread.
const CAPTURED_WINDOW_TEXT = `Clearfell Encampment
Inventory
OBLIVION STRIKE
RIDER BOW
Bow
Physical Damage: 36-61
‘itical Hit Chance: 5.00%
Attacks per Second: 1.20
Requires: Level 51, 103 Dex
Adds 5 to 82 Lightning Damage
Adds 27 to 36 Fire Damage
Adds 9 to 13 Cold Damage
+57 to Accuracy Rating
increased Light Radius
#Trade: WTS Greater Jeweller's Orb 5 ex
@From Someone: hi, still available?`;

const BOW_STATS = [
  "# to Accuracy Rating",
  "#% increased Light Radius",
  "Adds # to # Cold Damage",
  "Adds # to # Fire Damage",
  "Adds # to # Lightning Damage",
];

// Read by the app's OCR worker from a 1920x1080 GeForce NOW window; the chat
// lines of other players are left out. The game draws the whole tooltip in
// small caps, and marks of the background end up around the lines.
const GAME_WINDOW_TEXT = `Tomb of the Consort
4 CORRUPTION SHROUD >
Ne a FUR PLATE
COFFIN BopDy ARMOUR
COFFIN Con ARMOUR: 110
REQUIRES: 10 STRENGTH
+23 TO ARMOUR
24% INCREASED ARMOUR
1.5 LIFE REGENERATION PER SECOND
2 TO 4 PHYSICAL THORNS DAMAGE
cn 5
|
_`;

function parseOcr(ocrText: string) {
  const draft = findItemInOcrText(ocrText);
  expect(draft).toBeDefined();
  const clipboard = createClipboardFromOcr(draft!.text, draft!.rarity);
  expect(clipboard).toBeDefined();
  return parseClipboard(clipboard!)._unsafeUnwrap();
}

function statRefs(item: ReturnType<typeof parseOcr>) {
  return item.statsByType.map((calc) => calc.stat.ref).sort();
}

describe("OCR item text", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses a rare item tooltip with its modifiers", () => {
    const item = parseOcr(RARE_BOW_TOOLTIP);

    expect(item.rarity).toBe(ItemRarity.Rare);
    expect(item.category).toBe(ItemCategory.Bow);
    expect(item.info.refName).toBe("Rider Bow");
    expect(item.weaponPHYSICAL).toBe(48.5);
    expect(item.weaponAS).toBe(1.2);
    expect(item.weaponCRIT).toBe(5);
    expect(item.requires).toMatchObject({ level: 51, dex: 103 });
    expect(statRefs(item)).toEqual(BOW_STATS);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("parses a tooltip read in capitals, as the game draws it", () => {
    const item = parseOcr(RARE_BOW_TOOLTIP.toUpperCase());

    expect(item.rarity).toBe(ItemRarity.Rare);
    expect(item.info.refName).toBe("Rider Bow");
    expect(item.weaponPHYSICAL).toBe(48.5);
    expect(item.weaponAS).toBe(1.2);
    expect(item.weaponCRIT).toBe(5);
    expect(item.requires).toMatchObject({ level: 51, dex: 103 });
    expect(statRefs(item)).toEqual(BOW_STATS);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("parses text read from the game, with stray marks around its lines", () => {
    const draft = findItemInOcrText(GAME_WINDOW_TEXT)!;

    expect(draft.rarity).toBe(ItemRarity.Rare);
    expect(draft.text.split("\n")).toEqual([
      "CORRUPTION SHROUD",
      "Fur Plate",
      "COFFIN BopDy ARMOUR",
      "Armour: 110",
      "Requires: 10 Strength",
      "+23 to Armour",
      "24% increased Armour",
      "1.5 Life Regeneration per second",
      "2 to 4 Physical Thorns damage",
    ]);

    const item = parseOcr(GAME_WINDOW_TEXT);
    expect(item.info.refName).toBe("Fur Plate");
    expect(item.armourAR).toBe(110);
    expect(item.requires).toMatchObject({ str: 10 });
    expect(statRefs(item)).toEqual([
      "# Life Regeneration per second",
      "# to # Physical Thorns damage",
      "# to Armour",
      "#% increased Armour",
    ]);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("keeps a magic item magic when marks surround its name", () => {
    const draft = findItemInOcrText(
      ["a | HALE FUR PLATE >", "ARMOUR: 110", "+23 TO MAXIMUM LIFE"].join("\n"),
    )!;

    expect(draft.rarity).toBe(ItemRarity.Magic);
    expect(parseOcr(draft.text).info.refName).toBe("Fur Plate");
  });

  it("parses text recognized from a captured window", () => {
    const draft = findItemInOcrText(CAPTURED_WINDOW_TEXT)!;

    // starts at the item name, with the base type spelled as in the database
    expect(draft.text.split("\n").slice(0, 2)).toEqual([
      "OBLIVION STRIKE",
      "Rider Bow",
    ]);
    // the misread last modifier is kept, with one line of the text below it
    expect(draft.text.split("\n").slice(-2)).toEqual([
      "increased Light Radius",
      "#Trade: WTS Greater Jeweller's Orb 5 ex",
    ]);

    const item = parseOcr(CAPTURED_WINDOW_TEXT);
    expect(item.rarity).toBe(ItemRarity.Rare);
    expect(item.info.refName).toBe("Rider Bow");
    expect(statRefs(item)).toEqual(
      BOW_STATS.filter((ref) => ref !== "#% increased Light Radius"),
    );
    // what is below the last stat is in the review text, not in the filters
    expect(item.unknownModifiers).toEqual([]);
  });

  it("stops at the end of the tooltip", () => {
    const draft = findItemInOcrText(
      [RARE_BOW_TOOLTIP, "Trade", "Party", "Social", "+10 to Strength"].join(
        "\n",
      ),
    )!;

    expect(draft.text).toBe(
      [
        RARE_BOW_TOOLTIP.replace("RIDER BOW", "Rider Bow"),
        "Trade",
        "Party",
      ].join("\n"),
    );
  });

  it("prefers the item with a tooltip over an item name elsewhere on screen", () => {
    const item = parseOcr(["Exalted Orb", RARE_BOW_TOOLTIP].join("\n"));

    expect(item.info.refName).toBe("Rider Bow");
    expect(statRefs(item)).toEqual(BOW_STATS);
  });

  it("joins a modifier the tooltip wrapped onto two lines", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "15% increased\nLight Radius",
      ),
    );

    expect(statRefs(item)).toEqual(BOW_STATS);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("joins a wrapped modifier whose first line is a modifier by itself", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "20% increased Critical Hit Chance\nfor Spells",
      ),
    );

    expect(statRefs(item)).toContain(
      "#% increased Critical Hit Chance for Spells",
    );
    expect(item.unknownModifiers).toEqual([]);
  });

  it("keeps a misread modifier between two stats visible instead of dropping it", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "Adds 9 to 13 Cold Damage",
        "Adds 9 to 13 Cqld Domoge",
      ),
    );

    expect(item.statsByType).toHaveLength(4);
    expect(item.unknownModifiers.map((mod) => mod.text)).toEqual([
      "Adds 9 to 13 Cqld Domoge",
    ]);
  });

  it("leaves the lines below the last stat out of the filters: the grey help text of a tooltip", () => {
    const item = parseOcr(
      `${RARE_BOW_TOOLTIP}\nPlace this item on the Relic Altar at the start of the\nTrial of the Sekhemas`,
    );

    expect(item.statsByType).toHaveLength(5);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("corrects misread letters in a modifier from the modifier data", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "15% INCREASED LIQHT RADLUS",
      ).replace("+57 to Accuracy Rating", "+57 T0 ACCURACY RAT1NG"),
    );

    expect(statRefs(item)).toEqual(BOW_STATS);
    expect(item.unknownModifiers).toEqual([]);
  });

  // read from captures of the game: marks inside a line, not only at its ends
  it.each([
    [
      "23(23-25)% INCREASED RARITY. OF ITEMS FOUNDT!",
      "23(23-25)% increased Rarity of Items found",
    ],
    [
      "ADDS 1(1-8) TO 133(108- 155) LIGHTNING DAMAGE",
      "Adds 1(1-8) to 133(108-155) Lightning Damage",
    ],
    [
      "11(11-14)% | INCREASED. RARITY OF ITEMS FOUND",
      "11(11-14)% increased Rarity of Items found",
    ],
  ])("reads the modifier in %s", (line, expected) => {
    const draft = findItemInOcrText(
      `OBLIVION TURN\nRUBY RING\n+104 TO MAXIMUM MANA\n${line}`,
    )!;
    expect(draft.text.split("\n").at(-1)).toBe(expected);
  });

  it("allows more misread letters in a long modifier than in a short one", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "15% LNCREESED LIQHT RADLUS",
      ) + "\n20% LNCREESED ELEMEMTAL DAMAGE WITH ATTACKS",
    );
    expect(statRefs(item)).not.toContain("#% increased Light Radius");
    expect(statRefs(item)).toContain(
      "#% increased Elemental Damage with Attacks",
    );
  });

  it("finds a unique's name among marks and letters of the background", () => {
    const draft = findItemInOcrText(
      `S| i i & “MORIOR: INVICTUS: 4 rj i URS
BODY ARMOUR
ARMOUR: 518
284% INCREASED ARMOUR, EVASION AND ENERGY SHIELD
+10 TO SPIRIT PER SOCKETED RUNE OR SOUL CORE`,
    )!;
    expect(draft.rarity).toBe(ItemRarity.Unique);
    expect(draft.text.split("\n")[0]).toBe("Morior Invictus");
  });

  it("does not correct a modifier whose value was not read", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "increased Liqht Radius",
      ),
    );

    // as the last line it is left out; it is not turned into a stat
    expect(item.statsByType).toHaveLength(4);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("corrects a misread base type, property name and marks stuck to words", () => {
    const draft = findItemInOcrText(
      [
        "CORRUPTION SHROUD",
        "\u2018FUR PLATF)",
        "BopDy ARMOUR",
        "ARM0UR: 110",
        "REQUIRES: 10 STRENGTH",
        "* GRANTS SKIT: SHRAPNEL TRAP",
        "+23 TO ARMOUR",
        "PHYSICAL DAMAGE 1S PINNING",
      ].join("\n"),
    )!;

    expect(draft.rarity).toBe(ItemRarity.Rare);
    expect(draft.text.split("\n")).toEqual([
      "CORRUPTION SHROUD",
      "Fur Plate",
      "BopDy ARMOUR",
      "Armour: 110",
      "Requires: 10 Strength",
      "Grants Skill: SHRAPNEL TRAP",
      "+23 to Armour",
      "Physical Damage is Pinning",
    ]);
  });

  it("finds a magic item whose base type has a mark stuck to it", () => {
    const draft = findItemInOcrText(
      ["HALE \u2018FUR PLATE)", "ARMOUR: 110", "+23 TO MAXIMUM LIFE"].join(
        "\n",
      ),
    )!;

    expect(draft.rarity).toBe(ItemRarity.Magic);
    expect(parseOcr(draft.text).info.refName).toBe("Fur Plate");
  });

  it("parses the item when the requirements are misread", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace("103 Dex", "103 Dex, 40 lnt"),
    );

    expect(item.requires).toBeUndefined();
    expect(statRefs(item)).toEqual(BOW_STATS);
  });

  it("searches a modifier as implicit when it has no explicit trade id", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "20% increased Projectile Range",
      ),
    );
    const mod = item.newMods.find(
      (mod) => mod.stats[0].stat.ref === "#% increased Projectile Range",
    )!;

    expect(mod.info.type).toBe(ModifierType.Implicit);
    expect(mod.stats[0].stat.trade.ids).toHaveProperty(ModifierType.Implicit);
  });

  it("builds a trade request with every recognized modifier enabled", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "20% increased Projectile Range",
      ),
    );
    const { presets } = createPresets(item, createTestCreateOptions());

    expect(presets.length).toBeGreaterThan(0);
    for (const preset of presets) {
      const stats = preset.stats.map((stat) => ({ ...stat, disabled: false }));
      expect(stats.every((stat) => stat.tradeId.length > 0)).toBe(true);
      expect(() =>
        createTradeRequest(preset.filters, stats, item),
      ).not.toThrow();
    }
  });

  it("recognizes a unique item by its name", () => {
    const item = parseOcr(`THE ETERNAL SPARK
CRYSTAL FOCUS
Focus
Energy Shield: 44
Requires: Level 26, 43 Int
56% increased Energy Shield
+26% to Lightning Resistance`);

    expect(item.rarity).toBe(ItemRarity.Unique);
    expect(item.info.refName).toBe("The Eternal Spark");
    expect(statRefs(item)).toEqual([
      "#% increased Energy Shield",
      "#% to Lightning Resistance",
    ]);
  });

  it("recognizes a magic item by the base type inside its name", () => {
    const item = parseOcr(`SCORCHING RIDER BOW OF RADIANCE
Bow
Physical Damage: 36-61
Adds 27 to 36 Fire Damage
+57 to Accuracy Rating`);

    expect(item.rarity).toBe(ItemRarity.Magic);
    expect(item.info.refName).toBe("Rider Bow");
    expect(item.statsByType).toHaveLength(2);
  });

  it("does not take a base type mentioned in other text for an item", () => {
    expect(findItemInOcrText("WTS Rider Bow cheap\nParty")).toBeUndefined();
  });

  it("recognizes stackable items without a rarity", () => {
    const draft = findItemInOcrText("EXALTED ORB\nStack Size: 3/20");
    expect(draft?.rarity).toBeUndefined();

    const item = parseClipboard(
      createClipboardFromOcr(draft!.text, draft!.rarity)!,
    )._unsafeUnwrap();
    expect(item.info.refName).toBe("Exalted Orb");
    expect(item.category).toBe(ItemCategory.Currency);

    const rune = findItemInOcrText("Stash\nLESSER IRON RUNE");
    expect(rune).toEqual({
      text: "Lesser Iron Rune",
      rarity: undefined,
      misread: new Map(),
    });
  });

  it("finds nothing when no known item is on screen", () => {
    expect(findItemInOcrText("Clearfell Encampment\n12,345")).toBeUndefined();
    expect(findItemInOcrText("")).toBeUndefined();
  });

  it("lets the user type the name and base when nothing was found", () => {
    const clipboard = createClipboardFromOcr(
      "Oblivion Strike\nRider Bow\n+57 to Accuracy Rating",
      ItemRarity.Rare,
    );
    const item = parseClipboard(clipboard!)._unsafeUnwrap();

    expect(item.info.refName).toBe("Rider Bow");
    expect(item.statsByType).toHaveLength(1);
    expect(createClipboardFromOcr("", ItemRarity.Rare)).toBeUndefined();
  });

  it("drops the line above a normal item when the rarity is corrected", () => {
    const draft = findItemInOcrText(
      "Inventory\nRIDER BOW\nPhysical Damage: 36-61",
    )!;
    expect(draft.rarity).toBe(ItemRarity.Rare);

    const item = parseClipboard(
      createClipboardFromOcr(draft.text, ItemRarity.Normal)!,
    )._unsafeUnwrap();
    expect(item.rarity).toBe(ItemRarity.Normal);
    expect(item.info.refName).toBe("Rider Bow");
  });
});

// Lines the app's OCR worker read from captures of the game's own tooltips
// (maintainers/ocr-benchmark.md).
describe("tooltips read from the game", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  function read(text: string) {
    const draft = findItemInOcrText(text)!;
    const item = parseClipboard(
      createClipboardFromOcr(draft.text, draft.rarity)!,
    )._unsafeUnwrap();
    const stats = item.newMods.flatMap((mod) =>
      mod.stats.map(({ stat, roll }) => [stat.ref, roll?.value]),
    );
    return { draft, item, stats };
  }

  it.each([
    ["rare", "OBLIVION BAND\nAMETHYST RING", "Amethyst Ring"],
    ["magic", "BURNING SAPPHIRE RING OF THE LYNX", "Sapphire Ring"],
  ])(
    "does not take the class line of a %s ring for the base type Ring",
    (_, name, base) => {
      const { item } = read(`${name}
RING
REQUIRES: LEVEL 45
+143 TO EVASION RATING
+110 TO MAXIMUM LIFE`);

      expect(item.info.refName).toBe(base);
    },
  );

  it("reads a modifier with its roll range", () => {
    const { stats } = read(`KRAKEN EDGE
ORICHALCUM SPEAR
ADDS 4(1-7) TO 113(86-123) LIGHTNING DAMAGE
21(20-22)% INCREASED STUN DURATION
+13(13-16) TO DEXTERITY`);

    expect(stats).toEqual([
      ["Adds # to # Lightning Damage", 58.5],
      ["#% increased Stun Duration", 21],
      ["# to Dexterity", 13],
    ]);
  });

  it("reads a percent sign and the dash of a range that were not read", () => {
    const { stats } = read(`KRAKEN EDGE
ORICHALCUM SPEAR
ADDS 26(24 31) TO 43(27.52) PHYSICAL DAMAGE
21(20-22)°o INCREASED STUN DURATION
+33° TO FIRE RESISTANCE
+8°% TO COLD RESISTANCE
+149e TO LIGHTNING RESISTANCE
+3496 TO CHAOS RESISTANCE
120 INCREASED MANA REGENERATION RATE
+13(13-16) TO DEXTERITY`);

    expect(stats).toEqual([
      ["Adds # to # Physical Damage", 34.5],
      ["#% increased Stun Duration", 21],
      ["#% to Fire Resistance", 33],
      ["#% to Cold Resistance", 8],
      ["#% to Lightning Resistance", 14],
      ["#% to Chaos Resistance", 34],
      ["#% increased Mana Regeneration Rate", 120],
      ["# to Dexterity", 13],
    ]);
  });

  it("reads the plus sign in front of a value when it looks like a hash or a minus", () => {
    const { stats } = read(`HYPNOTIC CIRCLE
SAPPHIRE RING
#17(10-19) TO MAXIMUM LIFE
#146 TO MAXIMUM MANA
-11(11-14)% INCREASED RARITY OF ITEMS FOUND
-5% TO CHAOS RESISTANCE`);

    expect(stats).toEqual([
      ["# to maximum Life", 17],
      ["# to maximum Mana", 146],
      ["#% increased Rarity of Items found", 11],
      ["#% to Chaos Resistance", -5],
    ]);
  });

  it("reads a modifier that the game marks as unscalable", () => {
    const { stats, draft } = read(`FULGENT DEW
SAPPHIRE
57(40-60)% INCREASED EFFECT OF SUFFIXES — UNSCALABLE VALUE
MINIONS HAVE 17(10-20)% INCREASED CRITICAL HIT CHANCE`);

    expect(draft.text).toContain("Suffixes — Unscalable Value");
    expect(stats).toEqual([
      ["#% increased Effect of Suffixes", 57],
      ["Minions have #% increased Critical Hit Chance", 17],
    ]);
  });

  it("reads a modifier that has two lines in the game data", () => {
    const { item } = read(`COSMIC INCITEMENT
OVERSEER TABLET
TABLET: ITEM LEVEL 81
EMPOWERS THE MAP BOSS OF A MAP
10 USES REMAINING
26(25-35)% INCREASED GOLD FOUND IN MAP`);

    expect(item.newMods).toHaveLength(2);
    expect(item.newMods[0].stats[0].roll?.value).toBe(10);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("keeps a modifier that the game data has only for some item types", () => {
    const { stats } = read(`ULTIMATE LIFE FLASK
RECOVERS 920 LIFE OVER 3 SECONDS
REQUIRES: LEVEL 60
25% INCREASED DURATION`);

    expect(stats).toEqual([["#% increased Duration", 25]]);
  });

  it.each([
    ["a curly apostrophe", "ARVIL’S WHEEL\nHARDWOOD TARGE"],
    ["a misread letter", "ARVII'S WHEEL!\nHARDWOOD TARGE"],
    ["no base type line", "ARVIL'S WHEEL\nSHIELD: ITEM LEVEL 47"],
    ["marks around it", "S| i “ARVIL'S: WHEEL: 4 rj URS\nHARDWOOD TARGE"],
  ])("recognizes a unique item by its name with %s", (_, header) => {
    const { item } = read(`${header}
BLOCK CHANCE: 37%
50(40-60)% INCREASED BLOCK CHANCE`);

    expect(item.rarity).toBe(ItemRarity.Unique);
    expect(item.info.refName).toBe("Arvil's Wheel");
  });

  it("needs the base type to take a misread name for a unique", () => {
    const { item } = read(`ARVII'S WHEEL
SAPPHIRE RING
+110 TO MAXIMUM LIFE`);

    expect(item.rarity).toBe(ItemRarity.Rare);
    expect(item.info.refName).toBe("Sapphire Ring");
  });

  it("keeps a unique with an exact name over another base type", () => {
    const { item } = read(`ARVIL'S WHEEL
SAPPHIRE RING
+110 TO MAXIMUM LIFE`);

    expect(item.rarity).toBe(ItemRarity.Unique);
    expect(item.info.refName).toBe("Arvil's Wheel");
  });

  it("takes a misread base type for the longer name, not for the magic item inside it", () => {
    const { item } = read(`OBLIVION TURN
RUBY RNG
+23 TO MAXIMUM LIFE`);

    expect(item.info.refName).toBe("Ruby Ring");
  });

  it("does not take a unique's name out of the name of a magic item", () => {
    const { item, stats } = read(`PERFORATING EMERALD OF THE LEVIATHAN
JEWEL
+1% TO MAXIMUM LIGHTNING RESISTANCE
10% INCREASED DAMAGE WITH BOWS
PLACE INTO AN ALLOCATED JEWEL SOCKET ON THE
PASSIVE SKILL TREE. RIGHT CLICK TO REMOVE
FROM THE SOCKET`);

    expect(item.rarity).toBe(ItemRarity.Magic);
    expect(item.info.refName).toBe("Emerald");
    expect(stats).toEqual([
      ["#% to Maximum Lightning Resistance", 1],
      ["#% increased Damage with Bows", 10],
    ]);
  });

  it("finds a unique whose own base type was read on the line of its name", () => {
    const { item } = read(`CALL OF THE BROTHERHOOD TOPAZ RING
+20 TO INTELLIGENCE`);

    expect(item.rarity).toBe(ItemRarity.Unique);
    expect(item.info.refName).toBe("Call of the Brotherhood");
  });

  it.each(["4x@ DIVINE ORB", "2x 3 CHAOS ORB", "sox & DIVINE ORB"])(
    "does not take the asking price %s for the item",
    (price) => {
      const { item } = read(`PALE SOVEREIGN § DEMAND
DIAMOND
JEWEL
LIMITED TO. 1
GRANTS LESSER LEADERSHIP AFFINITY
GRANTS MODERATE SATIETY AFFINITY
HER ENDEAVOURS TO HALT THE WAKING DECAY DEMANDED BLOOD
PLACE INTO AN ALLOCATED JEWEL SOCKET ON THE PASSIVE SAILL TREE
RIGHT CLICK TO REMOVE FROM THE SOCKET
ASKING PRICE
${price}`);

      expect(item.rarity).toBe(ItemRarity.Unique);
      expect(item.info.refName).toBe("Pale Sovereign's Demand");
    },
  );

  it("does not take chat lines below a name for an item", () => {
    const { item } = read(`SILVER CHARM
REQUIRES: LEVEL 10
$TRADER5: WTB ARVIL'S WHEEL 16 EX
$TRADER6: WTB SAPPHIRE RING 2 EX
$TRADER7: WTB AMETHYST RING 2 EX`);

    expect(item.info.refName).toBe("Silver Charm");
  });

  it("keeps the minus of a modifier that the game writes with one", () => {
    const { stats } = read(`HYPNOTIC CIRCLE
SAPPHIRE RING
-5(4-6)% TO ALL ELEMENTAL RESISTANCES PER SOCKET FILLED`);

    expect(stats).toEqual([
      ["#% to all Elemental Resistances per Socket filled", -5],
    ]);
  });

  it("does not take passive skill names on the screen for modifiers", () => {
    const { draft } = read(`HYPNOTIC CIRCLE
SAPPHIRE RING
+17 TO MAXIMUM LIFE
PRESS ALT FOR DETAILS
OPEN THE PASSIVE TREE
EMERGENCY AID`);

    expect(draft.text).not.toContain("EMERGENCY AID");
    expect(draft.text).not.toContain("Emergency Aid");
  });

  it("reads a property whose colon was read as another mark, and the modifiers below it", () => {
    const { item, stats } = read(`VICTORY RAZOR
STORM DAGGER
PHYSICAL DAMAGE- 53-159
DAMAGE
CRITICAL HIT CHANCE. 15.00%
ATTACKS PER SECOND 1.70
REQUIRES LEVEL 77, 9S DEX, 7S INT
IMPALES INFLICTED WITH THIS WEAPON ARE ELECTRIFIED
67% INCREASED PHYSICAL DAMAGE
ADDS 22 TO 35 PHYSICAL DAMAGE
+166 TO ACCURACY RATING`);

    expect(item.weaponPHYSICAL).toBe(106);
    expect(item.weaponCRIT).toBe(15);
    expect(item.weaponAS).toBe(1.7);
    expect(stats).toEqual([
      ["Impales inflicted with this Weapon are Electrified", undefined],
      ["#% increased Physical Damage", 67],
      ["Adds # to # Physical Damage", 28.5],
      ["# to Accuracy Rating", 166],
    ]);
  });

  it.each([
    ["ATTACKS PER SECOND: 1,20", "Attacks per Second: 1.20"],
    ["ATTACKS PER SECOND. 1,20", "Attacks per Second: 1.20"],
    ["CRITICAL HIT CHANCE: 8,00%", "Critical Hit Chance: 8.00%"],
    // a separator of thousands, and one between two values
    ["PHYSICAL DAMAGE: 1,200-1,350", "Physical Damage: 1,200-1,350"],
    ["ARMOUR: 1,200", "Armour: 1,200"],
    ["ELEMENTAL DAMAGE: 9-12,23-44", "Elemental Damage: 9-12,23-44"],
  ])("reads the decimal point of %s", (line, expected) => {
    const { draft } = read(
      `WRATH LEASH\nMAJI TALISMAN\nTALISMAN\n${line}\n+8 TO MAXIMUM RAGE`,
    );

    expect(draft.text.split("\n")).toContain(expected);
  });

  it("leaves out a stray number after a modifier that has its own value", () => {
    const { stats } = read(`OBLIVION TURN
RUBY RING
+20 TO STRENGTH
FIX 80(71-87)% INCREASED ARMOUR AND EVASION 7`);

    expect(stats).toEqual([
      ["# to Strength", 20],
      ["#% increased Armour and Evasion", 80],
    ]);
  });

  it("does not take a property with a misread value for a modifier", () => {
    const { stats } = read(`VICTORY RAZOR
STORM DAGGER
PHYSICAL DAMAGE. 13S-317
+166 TO ACCURACY RATING`);

    expect(stats).toEqual([["# to Accuracy Rating", 166]]);
  });

  it.each([
    ["+30 10 EVASION RATING", "+30 to Evasion Rating"],
    ["+248 10 STUN THRESHOLD", "+248 to Stun Threshold"],
    ["+27% 1O LIGHTNING RESISTANCE", "+27% to Lightning Resistance"],
    ["+33°6 10 COLD RESISTANCE", "+33% to Cold Resistance"],
    ["+32 19 DEXTERITY", "+32 to Dexterity"],
    ["+44 I0 SPIRIT", "+44 to Spirit"],
    ["ADDS 64 10 107 PHYSICAL DAMAGE", "Adds 64 to 107 Physical Damage"],
    ["ADDS 10 10 23 PHYSICAL DAMAGE", "Adds 10 to 23 Physical Damage"],
    ["ADDS 1T0 70 LIGHTNING DAMAGE", "Adds 1 to 70 Lightning Damage"],
    ["ADDS 1TO 70 LIGHTNING DAMAGE", "Adds 1 to 70 Lightning Damage"],
    ["ADDS 12 T070 LIGHTNING DAMAGE", "Adds 12 to 70 Lightning Damage"],
    // the number 10 stays one
    ["ADDS 10 TO 23 PHYSICAL DAMAGE", "Adds 10 to 23 Physical Damage"],
    ["7 TO 10 PHYSICAL THORNS DAMAGE", "7 to 10 Physical Thorns damage"],
    ["GAIN 10 MANA PFR ENEMY KILLED", "Gain 10 Mana per enemy killed"],
  ])(
    'reads the word "to" when it looks like a number: %s',
    (line, expected) => {
      const { draft } = read(
        `OBLIVION TURN\nRUBY RING\n+20 TO STRENGTH\n${line}`,
      );

      expect(draft.text.split("\n").at(-1)).toBe(expected);
    },
  );

  it.each([
    ["+29°5 TO FIRE RESISTANCE", "+29% to Fire Resistance"],
    ["-17°) TO FIRE RESISTANCE", "-17% to Fire Resistance"],
    [
      "MAP HAS 71°96 INCREASED CHANCE TO CONTAIN A SUMMONING CIRCLE",
      "Map has 71% increased chance to contain a Summoning Circle",
    ],
    ["14°C INCREASED EVASION RATING", "14% increased Evasion Rating"],
    ["+35°O TO LIGHTNING RESISTANCE", "+35% to Lightning Resistance"],
    [
      "MINIONS HAVE 5°%O INCREASED AREA OF EFFECT",
      "Minions have 5% increased Area of Effect",
    ],
  ])(
    "reads a percent sign that starts with a degree sign: %s",
    (line, expected) => {
      const { draft } = read(
        `OBLIVION TURN\nRUBY RING\n+20 TO STRENGTH\n${line}`,
      );

      expect(draft.text.split("\n").at(-1)).toBe(expected);
    },
  );

  it.each([
    // a digit of the value was read as a currency sign
    "+$0°° TO FIRE RESISTANCE",
    "ADDS 22 10 ¥5 PHYSICAL DAMAGE",
    // the percent sign was read as a 9: 37%, not 379%
    "+379 10 LIGHTNING RESISTANCE",
  ])("does not guess the value of %s", (line) => {
    const { stats } = read(
      `VENGEANCE LOCKET\nJADE AMULET\n+23 TO DEXTERITY\n${line}`,
    );

    expect(stats).toEqual([["# to Dexterity", 23]]);
  });

  it.each([
    [
      "wh GRANTS SKILL: LEVEL 17 IDLE HANDS",
      "Grants Skill: Level 17 Idle Hands",
    ],
    ["BP GRANTS SKILL: PARRY", "Grants Skill: Parry"],
  ])("keeps the level of the skill in %s", (line, expected) => {
    const { draft } = read(
      `IDLE HANDS\nSECTIONED BRACERS\nEVASION RATING: 98\n${line}\n+20 TO INTELLIGENCE`,
    );

    expect(draft.text.split("\n")).toContain(expected);
  });

  it.each(["EXCEPTIONAL", "SUPERIOR"])(
    "reads a normal item with the word %s before its base type",
    (word) => {
      const { draft, item } = read(`${word} SPIKED SPEAR
SPEAR: ITEM LEVEL 82
PHYSICAL DAMAGE: 41-76`);

      expect(draft.rarity).toBe(ItemRarity.Normal);
      expect(item.info.refName).toBe("Spiked Spear");
    },
  );
});

// The header of a gem, read as its own area, and the rows below it. The icon
// beside the name is read as marks.
const GEM_TOOLTIP = `j dh ANIMUS SPLINTERS
Meta
LEVEL: 20 (MAX)
Cost: 0 WARD
COOLDOWN TIME: 8.005
REQUIRES: LEVEL 90
Expend a large amount of Runic Ward to instantly create a short-lived
copy of yourself that uses a Socketed Skill once, then vanishes.
THIS SKILLS BASE COST IS EQUAL TO 153% OF THE BASE
COSTS OF SOCKETED SKILLS`;

describe("gems", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const parse = (text: string) => {
    const draft = findItemInOcrText(text)!;
    return parseClipboard(
      createClipboardFromOcr(draft.text, draft.rarity)!,
    )._unsafeUnwrap();
  };

  it("finds a gem by its name beside the icon, with its level", () => {
    const item = parse(GEM_TOOLTIP);

    expect(item.info.refName).toBe("Animus Splinters");
    expect(item.category).toBe(ItemCategory.Gem);
    expect(item.gemLevel).toBe(20);
    expect(item.isCorrupted).toBeFalsy();
  });

  it("keeps the quality and the corruption of a gem", () => {
    const item = parse(`${GEM_TOOLTIP.replace("Cost: 0 WARD", "QUALITY: +12%")}
CORRUPTED`);

    expect(item).toMatchObject({ gemLevel: 20, quality: 12 });
    expect(item.isCorrupted).toBeTruthy();
  });

  it("finds a gem without a level by its requirements", () => {
    const item = parse(`CHAIN III
Support
REQUIRES: LEVEL 65
Supports Projectile Skills and any other Skills that Chain`);

    expect(item.info.refName).toBe("Chain III");
    expect(item.gemLevel).toBeUndefined();
  });

  it("does not take the skill an item grants for a gem when the item's name is misread", () => {
    expect(
      findItemInOcrText(`Dusk Roar
Ashen Staft
Quality: +12%
Requires: Level 9
Grants Skill: Level 11 Fireball
+20 to maximum Mana`)?.text,
    ).toContain("Ashen Staff");
  });

  it("does not take the name of a gem alone for an item, nor for the item that grants it", () => {
    expect(findItemInOcrText("Animus Splinters\nWaypoint")).toBeUndefined();
    expect(
      findItemInOcrText(`ANIMUS SPLINTERS\n${RARE_BOW_TOOLTIP}`)?.text,
    ).toContain("Rider Bow");
  });
});

describe("item names of every app language", () => {
  beforeEach(setupTests);

  it.each([
    ["ko", "아그나", "흡혈 장검"],
    ["cmn-Hant", "神諭", "家徽紋章盾"],
    ["ja", "慈愛", "指揮官の剣"],
    ["de", "HEISSKALT", "SAMTKAPPE"],
  ] as const)(
    "finds a unique item with a short or folded name: %s",
    async (language, name, base) => {
      await init(language);

      const draft = findItemInOcrText(`${name}\n${base}`);

      expect(draft?.rarity).toBe(ItemRarity.Unique);
    },
  );
});

it("does not take the start of a three-line modifier for a shorter one", async () => {
  setupTests();
  await init("ja");
  const modifier = `元素領域効果によってブーストを受けられるウィンドスキルは
7%の確率で発火領域によってブーストされたと見なされ
7%の確率で感電領域によってブーストされたと見なされる`;

  const draft = findItemInOcrText(`アグナ\nサファイアの指輪\n${modifier}`)!;

  expect(draft.text).toContain(modifier);
});

describe("item text copied without the advanced description", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses modifiers that have no modifier header lines", () => {
    const item = parseClipboard(`Item Class: Bows
Rarity: Rare
Oblivion Strike
Rider Bow
--------
Physical Damage: 36-61
Critical Hit Chance: 5.00%
Attacks per Second: 1.20
--------
Requires: Level 51, 103 Dex
--------
Item Level: 80
--------
+25% to Fire Resistance (implicit)
--------
Adds 27 to 36 Fire Damage
+57 to Accuracy Rating
`)._unsafeUnwrap();

    expect(
      item.newMods.map((mod) => [mod.info.type, mod.stats[0].stat.ref]),
    ).toEqual([
      [ModifierType.Implicit, "#% to Fire Resistance"],
      [ModifierType.Explicit, "Adds # to # Fire Damage"],
      [ModifierType.Explicit, "# to Accuracy Rating"],
    ]);
  });

  it("gives every parsed modifier a trade id for its type", () => {
    const item = parseClipboard(`Item Class: Relics
Rarity: Magic
Amphora Relic
--------
Item Level: 80
--------
10 Resolve Aegis
`)._unsafeUnwrap();

    expect(item.newMods).toHaveLength(1);
    for (const mod of item.newMods) {
      expect(mod.info.type).toBe(ModifierType.Sanctum);
      expect(mod.stats[0].stat.trade.ids).toHaveProperty(mod.info.type);
    }
  });

  it("does not read flavour text of an item without modifiers as modifiers", () => {
    const item = parseClipboard(`Item Class: Bows
Rarity: Normal
Rider Bow
--------
Physical Damage: 36-61
--------
Item Level: 80
--------
A bow for those who ride.
`)._unsafeUnwrap();

    expect(item.newMods).toEqual([]);
    expect(item.unknownModifiers).toEqual([]);
  });

  // read from the game through GeForce NOW on 2026-12-17 (1920x1080)
  it("reads a percent sign that came out as a degree sign, and a built-in skill", () => {
    const item = parseOcr(
      [
        "CALGYRA S ARC",
        "ORNATE BUCKLER",
        "BUCKLER",
        "BLOCK CHANCE: 20%",
        "EVASION RATING: 206",
        "REQUIRES LEVEL 54, 77 DEX",
        "BP GRANTS SKILL: PARRY",
        "66\u00b060 INCREASED EVASION RATING",
        "+84 TO MAXIMUM MANA",
        "+13 TO INTELLIGENCE",
        "INFINITE PARRY RANGE",
        "50% INCREASED PARRIED DEBUFE DURATION",
      ].join("\n"),
    );

    expect(item.info.refName).toBe("Calgyra's Arc");
    expect(item.unknownModifiers).toEqual([]);
    expect(statRefs(item)).toEqual([
      "# to Intelligence",
      "# to maximum Mana",
      "#% increased Evasion Rating",
      "#% increased Parried Debuff Duration",
      "Infinite Parry Range",
    ]);
  });

  it.each([
    ["17\u00b0s INCREASED RARITY OF ITEMS FOUND", 17],
    ["17\u00b0o INCREASED RARITY OF ITEMS FOUND", 17],
    ["17\u00b0 INCREASED RARITY OF ITEMS FOUND", 17],
  ])("reads %s as a percent value", (line, value) => {
    const item = parseOcr(["BLOOD BAND", "PRISMATIC RING", line].join("\n"));

    expect(item.unknownModifiers).toEqual([]);
    expect(
      item.statsByType.map((calc) => [
        calc.stat.ref,
        calc.sources[0].contributes?.value,
      ]),
    ).toEqual([["#% increased Rarity of Items found", value]]);
  });

  it("leaves text with modifier headers to the regular parser", () => {
    const item = parseClipboard(
      `${RareItem.rawText}--------\n+10 to Strength\n`,
    )._unsafeUnwrap();

    expect(item.newMods).toHaveLength(4);
    expect(statRefs(item)).not.toContain("# to Strength");
  });
});

describe("text recognized after a language change", () => {
  it("looks up the base types of the language loaded last", async () => {
    setupTests();
    await init("en");
    expect(findItemInOcrText("RIDER BOW")?.text).toBe("Rider Bow");

    await init("fr");
    expect(findItemInOcrText("ARC DE CAVALIER")?.text).toBe("Arc de cavalier");
    expect(findItemInOcrText("RIDER BOW")).toBeUndefined();
  });
});
