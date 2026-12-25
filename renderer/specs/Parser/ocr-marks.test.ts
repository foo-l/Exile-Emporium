import { init } from "@/assets/data";
import {
  findItemInOcrText,
  formatOcrText,
  ItemRarity,
  markLines,
  misreadLines,
  nearestModifiers,
  replaceLines,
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

const RING = "OBLIVION TURN\nRUBY RING";

/** The mark of each line of a text, as the review shows it. */
const marksOf = (
  text: string,
  rarity?: ItemRarity,
  misread?: ReadonlyMap<string, string>,
) => {
  const marks = markLines(text, rarity, misread);
  return text
    .split("\n")
    .map((_, i) => marks.find(({ at }) => at.includes(i))?.mark);
};
const markOf = (line: string) =>
  marksOf(`${RING}\n${line}`, ItemRarity.Rare).at(-1);

beforeEach(async () => {
  setupTests();
  await init("en");
});

describe("markLines", () => {
  it.each([
    "+23 to maximum Life",
    // the game draws capitals, and OCR adds marks and spaces
    "| +23 TO MAXIMUM LIFE »",
    "+ 23 TO MAXIMUM. LIFE",
    "15(12-18)% INCREASED CAST SPEED",
    "REQUIRES: LEVEL 64",
    "ARMOUR: 110",
    "CORRUPTED",
  ])("is sure of %s", (line) => {
    expect(markOf(line)).toBe("sure");
  });

  it.each([
    ["a digit read as a letter", "1S% INCREASED CAST SPEED"],
    ["a letter read as a digit", "+23 T0 MAXIMUM LIFE"],
    ["a misread word", "+23 TO MAXIMUM LIEE"],
    ["a misread percent sign", "+3196 TO FIRE RESISTANCE"],
    ["the word to read as a number", "+248 10 STUN THRESHOLD"],
    ["a plus sign read as a hash", "#17 TO MAXIMUM LIFE"],
    ["a plus sign read as a minus", "-25(20-30)% TO FIRE RESISTANCE"],
    ["a dash lost from a range", "26(24 31)% TO FIRE RESISTANCE"],
    ["a number left out", "7 +23 TO MAXIMUM LIFE"],
    ["a misread property", "ARM0UR: 110"],
    ["a property the game does not have", "QXZWKJ: 110"],
    ["no known text", "MAQIC FLND QXZ 12 WKJ"],
  ])("asks to check %s", (_, line) => {
    expect(markOf(line)).toBe("check");
  });

  it("has no mark for headings and blank lines", () => {
    expect(
      marksOf(
        "[Name]\nOBLIVION TURN\n\n[Base type]\nRuby Ring\n\n[Modifiers]\n+23 to maximum Life",
        ItemRarity.Rare,
      ),
    ).toEqual([
      undefined,
      "check", // the name of a rare item is in no data
      undefined,
      undefined,
      "sure",
      undefined,
      undefined,
      "sure",
    ]);
  });

  it("knows the name of a unique and the base type in a magic name", () => {
    expect(marksOf("MORIOR INVICTUS", ItemRarity.Unique)).toEqual(["sure"]);
    expect(marksOf("Shining Ruby Ring of the Whale", ItemRarity.Magic)).toEqual(
      ["sure"],
    );
  });

  it("marks every line of a modifier the tooltip wrapped", () => {
    const [, , wrapped] = markLines(
      `${RING}\n+23 TO MAXIMUM\nLIEE`,
      ItemRarity.Rare,
    );

    expect(wrapped).toMatchObject({
      mark: "check",
      at: [2, 3],
      text: "+23 to maximum Life",
    });
  });
});

describe("a corrected text", () => {
  const read = `Clearfell\nOBLIVION TURN\nRUBY RNG\n1S% INCREASED CAST SPEED\n+23 TO MAXIMUM LIFE\n+3196 TO FIRE RESISTANCE`;

  it("keeps the marks of the lines the app corrected", () => {
    const found = findItemInOcrText(read)!;
    const misread = misreadLines(found.text, found.rarity, found.misread);
    const text = formatOcrText(found.text, found.rarity, HEADINGS);
    const checked = markLines(text, found.rarity, misread)
      .filter(({ mark }) => mark === "check")
      .map((line) => line.text);

    expect(checked).toEqual([
      "OBLIVION TURN",
      "Ruby Ring",
      "15% increased Cast Speed",
      "+31% to Fire Resistance",
    ]);
  });

  it("keeps those of a text the user typed", () => {
    const typed = `OBLIVION TURN\nRUBY RNG\n1S% INCREASED CAST SPEED`;

    expect([...misreadLines(typed, ItemRarity.Rare)]).toEqual([
      ["Ruby Ring", "RUBY RNG"],
      ["15% increased Cast Speed", "1S% INCREASED CAST SPEED"],
    ]);
  });
});

describe("nearestModifiers", () => {
  it("offers known modifiers with the numbers of the line", () => {
    const near = nearestModifiers("Adds 9 to 13 Cqld Domoge Qxz");

    expect(near.length).toBeGreaterThan(1);
    expect(near[0]).toBe("Adds 9 to 13 Cold Damage");
  });

  it("offers the modifier a line was corrected to first", () => {
    expect(nearestModifiers("15% increased Cast Speed")[0]).toBe(
      "15% increased Cast Speed",
    );
  });

  it("offers nothing for a line that is like no modifier", () => {
    expect(nearestModifiers("QXZ")).toEqual([]);
  });
});

describe("replaceLines", () => {
  it("puts one text in the place of the lines", () => {
    expect(replaceLines("a\nb\n\nc\nd", [1, 3], "x")).toBe("a\nx\n\nd");
  });
});
