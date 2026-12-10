import {
  createClipboardFromOcr,
  findItemInOcrText,
  ItemCategory,
  ItemRarity,
  parseClipboard,
} from "@/parser";
import { ModifierType } from "@/parser/modifiers";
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

const SCREEN_NOISE_BEFORE = `Clearfell Encampment
Inventory
12,345`;

const SCREEN_NOISE_AFTER = `Trade
Local Player: selling stuff
Party
Social`;

function parseOcr(ocrText: string) {
  const draft = findItemInOcrText(ocrText);
  expect(draft).toBeDefined();
  const clipboard = createClipboardFromOcr(draft!.text, draft!.rarity);
  expect(clipboard).toBeDefined();
  return parseClipboard(clipboard!)._unsafeUnwrap();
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
    expect(item.statsByType.map((calc) => calc.stat.ref).sort()).toEqual(
      [
        "#% increased Light Radius",
        "# to Accuracy Rating",
        "Adds # to # Cold Damage",
        "Adds # to # Fire Damage",
        "Adds # to # Lightning Damage",
      ].sort(),
    );
    expect(item.unknownModifiers).toEqual([]);
  });

  it("finds the tooltip inside text read from the whole game window", () => {
    const draft = findItemInOcrText(
      [SCREEN_NOISE_BEFORE, RARE_BOW_TOOLTIP, SCREEN_NOISE_AFTER].join("\n"),
    );

    // the base type is replaced by its spelling in the item database
    expect(draft?.text).toBe(
      RARE_BOW_TOOLTIP.replace("RIDER BOW", "Rider Bow"),
    );
    expect(draft?.rarity).toBe(ItemRarity.Rare);
  });

  it("joins a modifier the tooltip wrapped onto two lines", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "15% increased Light Radius",
        "15% increased\nLight Radius",
      ),
    );

    expect(item.statsByType).toHaveLength(5);
    expect(item.unknownModifiers).toEqual([]);
  });

  it("keeps a misread modifier visible instead of dropping it", () => {
    const item = parseOcr(
      RARE_BOW_TOOLTIP.replace(
        "+57 to Accuracy Rating",
        "+57 to Accuracv Ratinq",
      ),
    );

    expect(item.statsByType).toHaveLength(4);
    expect(item.unknownModifiers.map((mod) => mod.text)).toEqual([
      "+57 to Accuracv Ratinq",
    ]);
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
    expect(item.statsByType.length).toBeGreaterThanOrEqual(2);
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

  it("recognizes a stackable item without a rarity", () => {
    const draft = findItemInOcrText("EXALTED ORB\nStack Size: 3/20");
    expect(draft?.rarity).toBeUndefined();

    const item = parseClipboard(
      createClipboardFromOcr(draft!.text, draft!.rarity)!,
    )._unsafeUnwrap();
    expect(item.info.refName).toBe("Exalted Orb");
    expect(item.category).toBe(ItemCategory.Currency);
  });

  it("finds nothing when no known item is on screen", () => {
    expect(findItemInOcrText(SCREEN_NOISE_BEFORE)).toBeUndefined();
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
});
