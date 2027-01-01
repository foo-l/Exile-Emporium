import { init } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { compareWorn } from "@/web/price-check/worn-item/compare-worn";
import {
  decodeBuildCode,
  equippedItems,
  importBuild,
  toItemText,
} from "@/web/price-check/worn-item/pob-import";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";
import { POB_BUILD, pobCode } from "../../../../e2e/pob";

beforeEach(async () => {
  setupTests();
  await init("en");
});

const errorOf = async (code: string) =>
  (await decodeBuildCode(code))._unsafeUnwrapErr();

describe("decodeBuildCode", () => {
  it("gives the XML back, also with white space around the code", async () => {
    const xml = await decodeBuildCode(`\n  ${pobCode(POB_BUILD)} \n`);
    expect(xml._unsafeUnwrap()).toBe(POB_BUILD);
  });

  it.each([
    ["https://pobb.in/abc123", "worn_item.import_link"],
    ["pobb.in/abc123", "worn_item.import_link"],
    ["pob2://pobb.in/abc123", "worn_item.import_link"],
    ["", "worn_item.import_no_code"],
    ["not a code!", "worn_item.import_no_code"],
    ["abcde", "worn_item.import_no_code"],
    ["bm90IGRlZmxhdGVk", "worn_item.import_no_code"],
    ["A".repeat(2 * 1024 * 1024 + 1), "worn_item.import_too_long"],
  ])("refuses %.30s", async (code, reason) => {
    expect(await errorOf(code)).toBe(reason);
  });

  it("refuses a code cut off at the end", async () => {
    const code = pobCode(POB_BUILD);
    expect(await errorOf(code.slice(0, 400))).toBe("worn_item.import_no_code");
  });

  it("stops at 2 MB of inflated text", async () => {
    expect(await errorOf(pobCode(" ".repeat(2 * 1024 * 1024 + 1)))).toBe(
      "worn_item.import_too_long",
    );
  });
});

describe("equippedItems", () => {
  const items = () => equippedItems(POB_BUILD)._unsafeUnwrap();

  it("takes the active item set, without swap weapons and flasks", () => {
    expect(items().map(({ slot, raw }) => [slot, raw?.split("\n")[1]])).toEqual(
      [
        ["weapon", "Oblivion Strike"],
        ["offhand", undefined],
        ["helmet", "Goldrim"],
        ["body", "Lost Shell"],
        ["gloves", undefined],
        ["boots", undefined],
        ["belt", undefined],
        ["amulet", undefined],
        ["ring", "Dragon's Coil"],
        ["ring", undefined],
      ],
    );
  });

  it("takes the first set when the active one does not exist", () => {
    const xml = POB_BUILD.replace('activeItemSet="2"', 'activeItemSet="9"');
    expect(equippedItems(xml)._unsafeUnwrap()[0].raw).toContain("Other Song");
  });

  it.each([
    ["not XML", "worn_item.import_no_build"],
    ["<PathOfBuilding><Items/></PathOfBuilding>", "worn_item.import_no_build"],
    [
      "<PathOfBuilding2><Items></Items></PathOfBuilding2>",
      "worn_item.import_no_items",
    ],
  ])("refuses %s", (xml, reason) => {
    expect(equippedItems(xml)._unsafeUnwrapErr()).toBe(reason);
  });
});

describe("toItemText", () => {
  const convert = (lines: string, implicits = 0, specs = "") =>
    toItemText(
      `Rarity: RARE\nDoom Loop\nGold Ring\n${specs}Implicits: ${implicits}\n${lines}`,
    )._unsafeUnwrap();
  const mods = (lines: string, implicits = 0, specs = "") =>
    convert(lines, implicits, specs)
      .text.split("\n")
      .slice(4)
      .filter((line) => line !== "--------");

  it.each([
    ["{enchant}{rune}+5 to Strength", "+5 to Strength (rune)"],
    ["{enchant}+5 to Strength", "+5 to Strength (enchant)"],
    ["{fractured}+5 to Strength", "+5 to Strength (fractured)"],
    ["{crafted}{suffix}+5 to Strength", "+5 to Strength (crafted)"],
    ["{desecrated}+5 to Strength", "+5 to Strength (desecrated)"],
    ["{mutated}{tags:attribute}+5 to Strength", "+5 to Strength"],
    ["{range:0.5}+(10-20) to Strength", "+15 to Strength"],
    ["{range:0.26}+(10-20) to Strength", "+13 to Strength"],
    ["{range:0}+(-20-10)% to Fire Resistance", "-20% to Fire Resistance"],
    ["{range:1}(-20--10)% to Fire Resistance", "-10% to Fire Resistance"],
    ["{range:1}-(10-20)% to Fire Resistance", "-20% to Fire Resistance"],
    ["{range:0}(-20-20)% increased Light Radius", "20% reduced Light Radius"],
    [
      "{range:0.5}Adds (1-5) to (62-89) Lightning Damage",
      "Adds 3 to 76 Lightning Damage",
    ],
    [
      "{range:0.46}(1-6) Life Regeneration per second",
      "3.3 Life Regeneration per second",
    ],
  ])("%s", (line, text) => {
    expect(mods(line)).toEqual([text]);
  });

  it("marks the first lines as implicit and puts a granted skill apart", () => {
    const { text, dropped } = convert(
      "{range:0.5}(6-15)% increased Rarity of Items found\nGrants Skill: Level 20 Discipline\n+5 to Strength",
      2,
      "Item Level: 80\n",
    );
    expect(text).toBe(`Item Class: Ring
Rarity: Rare
Doom Loop
Gold Ring
--------
Item Level: 80
--------
Grants Skill: Level 20 Discipline
--------
11% increased Rarity of Items found (implicit)
--------
+5 to Strength`);
    expect(dropped).toBe(0);
  });

  it("gives the second line of a modifier the roll of the first", () => {
    expect(mods("{range:1}(1-2) apples\nand (3-4) pears")).toEqual([
      "2 apples",
      "and 4 pears",
    ]);
  });

  it("drops and counts a roll it does not know, and leaves out a line that is off", () => {
    expect(
      convert("{crafted}+(1-9) to Strength\n{disabled}+7 to Dexterity"),
    ).toMatchObject({ dropped: 1 });
    expect(
      mods("{crafted}+(1-9) to Strength\n{disabled}+7 to Dexterity"),
    ).toEqual([]);
  });

  it("adds the quality of a catalyst, which the code keeps apart", () => {
    const specs = "Catalyst: Flesh\nCatalystQuality: 20\n";
    expect(
      mods(
        "{tags:life}+59 to maximum Life\n{tags:mana}+59 to maximum Mana\n{unscalable}{tags:life}+59 to maximum Life",
        0,
        specs,
      ),
    ).toEqual([
      "+70 to maximum Life",
      "+59 to maximum Mana",
      "+59 to maximum Life",
    ]);
    // which of the two numbers grows is not in the code
    expect(
      convert("{tags:life}+5 to maximum Life per 10 Strength", 0, specs),
    ).toMatchObject({ dropped: 1 });
  });

  it("applies the change of a corrupted roll", () => {
    expect(mods("{corruptedRange:1.2}{range:0.5}+(10-20) to Strength")).toEqual(
      ["+18 to Strength"],
    );
  });

  it("takes the lines of the chosen version and variants", () => {
    expect(
      mods(
        "{version:1}+1 to Strength\n{version:2}+2 to Strength\n{group:1}{variant:1}+3 to Strength\n{group:1}{variant:2}+4 to Strength",
        0,
        "Version: Old\nVersion: Current\nSelected Version: 2\nVariant: A\nVariant: B\nSelected Variant Group: 1=2\n",
      ),
    ).toEqual(["+2 to Strength", "+4 to Strength"]);
    expect(
      mods(
        "{variant:1}+1 to Strength\n{variant:2,3}+2 to Strength\n{variant:4}+4 to Strength",
        0,
        "Selected Variant: 3\nHas Alt Variant: true\nSelected Alt Variant: 4\n",
      ),
    ).toEqual(["+2 to Strength", "+4 to Strength"]);
  });

  it("refuses an item with more than 40 modifier lines", () => {
    const item = (count: number) =>
      `Rarity: RARE\nDoom Loop\nGold Ring\nImplicits: 0\n${"{enchant}ab\n".repeat(count)}`;
    expect(toItemText(item(40)).isOk()).toBe(true);
    expect(toItemText(item(41))._unsafeUnwrapErr()).toBe(
      "worn_item.import_unreadable",
    );
  });

  it("drops a line that already ends in a suffix of the parser", () => {
    const suffixes = [
      "scourge",
      "rune",
      "added rune",
      "enchant",
      "implicit",
      "desecrated",
      "crafted",
      "fractured",
    ];
    const lines = suffixes.map((s) => `+7 to Strength (${s})`).join("\n");
    expect(convert(lines).dropped).toBe(suffixes.length);
    expect(mods(lines)).toEqual([]);
  });

  it("leaves out the notes an author wrote among the modifiers", () => {
    const { text, dropped } = toItemText(
      [
        "Rarity: RARE",
        "Skull Spell",
        "Dueling Wand",
        "Item Level: 80",
        "Implicits: 0",
        "33% increased Cast Speed",
        "===Put something fun in here!===",
        "=== A Sceptre is suggested ===",
      ].join("\n"),
    )._unsafeUnwrap();
    expect(text).toContain("33% increased Cast Speed");
    expect(text).not.toContain("===");
    expect(dropped).toBe(0);
  });

  it("drops a number that is not finite", () => {
    const specs = "Catalyst: Flesh\nCatalystQuality: x\n";
    const lines =
      "{tags:life}+59 to maximum Life\n{corruptedRange:x}+5 to Strength\n{range:1e999}+(10-20) to Strength";
    expect(convert(lines, 0, specs).dropped).toBe(3);
    expect(mods(lines, 0, specs)).toEqual([]);
  });

  it("drops a line that would split the item text", () => {
    const lines = "+5 to Strength\n--------\n+5 to Dexterity";
    expect(convert(lines).dropped).toBe(1);
    expect(convert(lines).text).toContain("+5 to Strength\n+5 to Dexterity");
  });

  it("adds a Carapace catalyst to a modifier tagged defences", () => {
    expect(
      mods(
        "{tags:defences}+50 to Armour",
        0,
        "Catalyst: Carapace\nCatalystQuality: 20\n",
      ),
    ).toEqual(["+60 to Armour"]);
  });

  it("does not count a class requirement among the implicits", () => {
    expect(mods("Requires Class Witch\n+5 to Strength", 1)).toEqual([
      "+5 to Strength (implicit)",
    ]);
  });

  it("keeps the defences, the sockets and the corruption", () => {
    const { text } = toItemText(
      "Rarity: MAGIC\nSturdy Felt Cap of the Fox\nArmour: 10\nEvasion: 45\nEnergy Shield: 7\nQuality: 12\nSockets: S S\nRune: None\nRune: None\nImplicits: 0\n+5 to Strength\nTwice Corrupted",
    )._unsafeUnwrap();
    expect(text).toBe(`Item Class: Helmet
Rarity: Magic
Sturdy Felt Cap of the Fox
--------
Armour: 10
Evasion Rating: 45
Energy Shield: 7
Quality: +12%
--------
Sockets: S S
--------
+5 to Strength
--------
Twice Corrupted`);
  });

  it.each([
    [
      "Rarity: RARE\nLost Shell\nNo Such Plate\nImplicits: 0",
      "worn_item.import_unknown",
    ],
    ["Rarity: RARE\nDoom Loop\nGold Ring", "worn_item.import_unreadable"],
    ["", "worn_item.import_unreadable"],
    [
      `Rarity: RARE\nDoom Loop\nGold Ring\nImplicits: 0\n${"a".repeat(20_001)}`,
      "worn_item.import_unreadable",
    ],
    [
      `Rarity: RARE\nDoom Loop\nGold Ring\nImplicits: 0\n${"{rune}+1 to Strength\n".repeat(30)}`,
      "worn_item.import_unreadable",
    ],
  ])("refuses an item it cannot build", (raw, reason) => {
    expect(toItemText(raw)._unsafeUnwrapErr()).toBe(reason);
  });
});

describe("importBuild", () => {
  it("gives an item or the reason for every slot", async () => {
    const found = (await importBuild(pobCode(POB_BUILD), 7))._unsafeUnwrap();
    expect(
      found.map(({ slot, item, reason }) => [slot, item?.name ?? reason]),
    ).toEqual([
      ["weapon", "Rider Bow"],
      ["offhand", "worn_item.import_empty"],
      ["helmet", "Goldrim"],
      ["body", "worn_item.import_unknown"],
      ["gloves", "worn_item.import_empty"],
      ["boots", "worn_item.import_empty"],
      ["belt", "worn_item.import_empty"],
      ["amulet", "worn_item.import_empty"],
      ["ring", "Amethyst Ring"],
      ["ring", "worn_item.import_empty"],
    ]);
    expect(found.every(({ unread }) => !unread)).toBe(true);
    expect(found[0].item?.time).toBe(7);
  });

  it("does not take a second weapon as an off-hand", async () => {
    const xml = POB_BUILD.replace(
      'itemId="0" itemPbURL="" name="Weapon 2"',
      'itemId="4" itemPbURL="" name="Weapon 2"',
    );
    const found = (await importBuild(pobCode(xml), 7))._unsafeUnwrap();
    expect(found[1].reason).toBe("worn_item.import_other_slot");
  });

  it("counts the lines the app does not know", async () => {
    const xml = POB_BUILD.replace(
      "{fractured}",
      "Makes the wearer hum\n{crafted}+(1-9) to Strength\n{fractured}",
    );
    const found = (await importBuild(pobCode(xml), 7))._unsafeUnwrap();
    expect(found[8]).toMatchObject({ slot: "ring", unread: 2 });
  });

  it("reads a range with very many decimals", async () => {
    const xml = POB_BUILD.replace(
      "{fractured}",
      `{range:0.5}+(1.${"0".repeat(120)}-2) to Strength\n{fractured}`,
    );
    const found = (await importBuild(pobCode(xml), 7))._unsafeUnwrap();
    expect(found[2].item?.name).toBe("Goldrim");
    expect(found[8].item?.text).toContain("+1.5 to Strength");
  });

  it("needs the English game data", async () => {
    setupTests({ language: "de" });
    expect((await importBuild(pobCode(POB_BUILD), 7))._unsafeUnwrapErr()).toBe(
      "worn_item.import_language",
    );
  });

  it("feeds the comparison with a checked item", async () => {
    const found = (await importBuild(pobCode(POB_BUILD), 7))._unsafeUnwrap();
    const checked = parseClipboard(`Item Class: Rings
Rarity: Rare
Storm Loop
Amethyst Ring
--------
Item Level: 80
--------
+12% to Chaos Resistance (implicit)
--------
+65 to maximum Life
+20 to Strength`)._unsafeUnwrap();
    const worn = parseClipboard(found[8].item!.text)._unsafeUnwrap();
    expect(compareWorn(checked, worn)).toEqual([
      { text: "#% to Chaos Resistance", delta: 2, better: true },
      { text: "# to maximum Life", delta: 15, better: true },
      { text: "# to Strength", delta: 20, better: true, only: "checked" },
    ]);
  });
});
