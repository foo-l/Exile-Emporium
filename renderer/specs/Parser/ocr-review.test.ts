import { init } from "@/assets/data";
import {
  createClipboardFromOcr,
  findItemInOcrText,
  formatOcrText,
  ItemRarity,
  missingModifiers,
  parseClipboard,
} from "@/parser";
import { setupTests } from "@specs/vitest.setup";
import { beforeEach, describe, expect, it } from "vitest";

const HEADINGS = {
  name: "Name",
  base: "Base type",
  properties: "Properties",
  modifiers: "Modifiers",
  unread: "Not recognized",
};
const format = (text: string, rarity?: ItemRarity) =>
  formatOcrText(text, rarity, HEADINGS);

const parse = (text: string, rarity?: ItemRarity) => {
  const clipboard = createClipboardFromOcr(text, rarity);
  return parseClipboard(clipboard!)._unsafeUnwrap();
};
const statRefs = (text: string, rarity?: ItemRarity) =>
  parse(text, rarity).statsByType.map((calc) => calc.stat.ref);

const RING = `OBLIVION TURN
RUBY RING
RING
REQUIRES: LEVEL 64
+23 TO MAXIMUM LIFE
MAQIC FLND QXZ 12 WKJ
1S% INCREASED. CAST SPEED`;

const FORMATTED_RING = `[Name]
OBLIVION TURN

[Base type]
Ruby Ring

[Properties]
RING
Requires: Level 64

[Modifiers]
+23 to maximum Life
15% increased Cast Speed

[Not recognized]
MAQIC FLND QXZ 12 WKJ`;

beforeEach(async () => {
  setupTests();
  await init("en");
});

describe("formatOcrText", () => {
  it("corrects the lines and puts each one under its heading", () => {
    expect(format(RING, ItemRarity.Rare)).toBe(FORMATTED_RING);
  });

  it("changes nothing in a text it has formatted", () => {
    expect(format(FORMATTED_RING, ItemRarity.Rare)).toBe(FORMATTED_RING);
  });

  it("moves a line that was corrected by hand to the modifiers", () => {
    const text = format(
      FORMATTED_RING.replace(
        "MAQIC FLND QXZ 12 WKJ",
        "12% increased Rarity of ltems found",
      ),
      ItemRarity.Rare,
    );

    expect(text).toContain("Speed\n12% increased Rarity of Items found");
    expect(text).not.toContain("Not recognized");
  });

  it("leaves the headings of the name and the base type empty when there is no item", () => {
    expect(format("some words\n+23 TO MAXIMUM LIFE", ItemRarity.Rare))
      .toBe(`[Name]


[Base type]


[Modifiers]
+23 to maximum Life

[Not recognized]
some words`);
  });

  it("has no heading for the base type of an item whose name is its type", () => {
    expect(format("GREATER JEWELLER'S ORB")).toBe(
      "[Name]\nGreater Jeweller's Orb",
    );
  });

  it("knows the base type of a unique item that was not read", () => {
    const text = format(
      "MORIOR INVICTUS\n+10 TO SPIRIT PER SOCKETED RUNE OR SOUL CORE",
      ItemRarity.Unique,
    );

    expect(text).toContain("[Name]\nMorior Invictus\n\n[Base type]\nGrand ");
  });
});

describe("a formatted text", () => {
  it("is read as the item, with the lines still not recognized left out", () => {
    expect(statRefs(FORMATTED_RING, ItemRarity.Rare)).toEqual(
      statRefs(RING.replace(/MAQIC.*\n/, ""), ItemRarity.Rare),
    );
    expect(parse(FORMATTED_RING, ItemRarity.Rare)).toMatchObject({
      rarity: ItemRarity.Rare,
      unknownModifiers: [],
      info: { refName: "Ruby Ring" },
    });
  });

  it("can have no name", () => {
    const text = FORMATTED_RING.replace("OBLIVION TURN", "");

    expect(parse(text, ItemRarity.Rare).info.refName).toBe("Ruby Ring");
  });

  it("is found again as the same item", () => {
    expect(findItemInOcrText(FORMATTED_RING)).toMatchObject({
      rarity: ItemRarity.Rare,
    });
  });
});

describe("numbers", () => {
  it.each([
    ["+lO4 TO MAXIMUM LIFE", "+104 to maximum Life"],
    ["ADDS 9 TO 1S COLD DAMAGE", "Adds 9 to 15 Cold Damage"],
    ["+ 23 TO MAXIMUM LIFE", "+23 to maximum Life"],
    ["15 % INCREASED CAST SPEED", "15% increased Cast Speed"],
    ["1S(l2-1B)% INCREASED CAST SPEED", "15(12-18)% increased Cast Speed"],
  ])("corrects the number in %s", (line, expected) => {
    expect(format(`OBLIVION TURN\nRUBY RING\n${line}`, ItemRarity.Rare)).toBe(
      `[Name]\nOBLIVION TURN\n\n[Base type]\nRuby Ring\n\n[Modifiers]\n${expected}`,
    );
  });
});

describe("a text the user typed or pasted", () => {
  it("keeps the name of a magic item, also when its base type is misspelt", () => {
    const text = "Shining Ruby Rnig of the Whale\nRing\n+23 to maximum Life";

    expect(format(text, ItemRarity.Magic)).toContain(
      "[Name]\nShining Ruby Rnig of the Whale\n",
    );
  });

  it("keeps the line above a normal item", () => {
    expect(format("Some other text\nRuby Ring", ItemRarity.Normal)).toBe(
      "[Name]\nRuby Ring\n\n[Not recognized]\nSome other text",
    );
  });

  it("reads an item copied from the game", () => {
    const copied =
      "Item Class: Rings\nRarity: Rare\nRune Loop\nPrismatic Ring\n--------\nItem Level: 80\n--------\n+23 to maximum Life";

    expect(format(copied, ItemRarity.Rare)).toBe(
      "[Name]\nRune Loop\n\n[Base type]\nPrismatic Ring\n\n[Properties]\nItem Level: 80\n\n[Modifiers]\n+23 to maximum Life",
    );
  });

  it("keeps every line below the name", () => {
    const junk = ["FIRST XQ 1", "SECOND XQ 2", "THIRD XQ 3", "Q 4", "FIFTH 5"];
    const found = findItemInOcrText([RING, ...junk].join("\n"), {
      whole: true,
    })!;

    expect(found.text.split("\n")).toEqual(expect.arrayContaining(junk));
  });
});

describe("missingModifiers", () => {
  it("counts the lines between and below the modifiers that were not read", () => {
    expect(missingModifiers(RING, ItemRarity.Rare)).toBe(1);
    expect(missingModifiers(`${RING}\nQXZ 7 WKJ`, ItemRarity.Rare)).toBe(2);
  });

  it("does not count the text below the modifiers, where the first line has no number", () => {
    const text = `${RING.replace(/MAQIC.*\n/, "")}\nPlace into an allocated socket\nTrade: WTS Orb 5 ex`;

    expect(missingModifiers(text, ItemRarity.Rare)).toBe(0);
  });

  it("finds that no modifier was read", () => {
    const ring = "OBLIVION TURN\nRUBY RING\nRING";

    expect(missingModifiers(ring, ItemRarity.Rare)).toBe("all");
  });

  it.each([
    ["a normal item that was read", "ARMOUR: 30\nREQUIRES: LEVEL 5", 0],
    ["one with help text", "ARMOUR: 30\nYou cannot use this item", 0],
    ["one with nothing below its name", "", "all"],
    ["one with lines like modifiers", "REQUIRES: LEVEL 5\nQXZ 7 WKJ", "all"],
  ])("tells %s from one whose modifiers were lost", (_, body, missing) => {
    expect(
      missingModifiers(`SOLDIER CUIRASS\n${body}`, ItemRarity.Normal),
    ).toBe(missing);
  });
});
