import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import {
  createClipboardFromOcr,
  ItemCategory,
  ItemRarity,
  parseClipboard,
} from "@/parser";
import { createVirtualItem, type ParsedItem } from "@/parser/ParsedItem";
import { parseFilter } from "@/web/price-check/loot-filter/parse-filter";
import {
  CLASS_NAMES,
  matchFilter,
} from "@/web/price-check/loot-filter/match-filter";
import * as items from "@specs/Parser/items";

beforeAll(async () => {
  setupTests();
  await init("en");
});
beforeEach(() => {
  setupTests();
});

const parse = (text: string) => parseClipboard(text)._unsafeUnwrap();
const rareBow = (changes: Partial<ParsedItem> = {}): ParsedItem => ({
  ...parse(items.RareItem.rawText),
  ...changes,
});

/** yes, no, or the conditions that cannot be checked */
function check(condition: string, item: ParsedItem) {
  const { rule, maybe } = matchFilter(
    parseFilter(`Hide\n${condition}`).blocks,
    item,
  );
  if (maybe.length) return maybe[0].unchecked;
  return rule ? "yes" : "no";
}

describe("a condition", () => {
  it.each([
    ['BaseType "Rider Bow"', "yes"],
    ['BaseType "Rider"', "yes"],
    ['BaseType "Ring" "Bow"', "yes"],
    ['BaseType == "Rider"', "no"],
    ['BaseType == "Rider Bow"', "yes"],
    ['BaseType ! "Rider"', "no"],
    ['BaseType "Ring"', "no"],
    ['BaseType "rider bow"', ["BaseType"]],
    ['BaseType > "Rider Bow"', ["BaseType"]],
    ["BaseType", ["BaseType"]],
    ['BaseType ".*"', "no"],
    ['Class "Bows"', "yes"],
    ['Class "Bow"', "yes"],
    ['Class == "Bow"', "no"],
    ['Class "Crossbows"', "no"],
    ["Rarity Rare", "yes"],
    ["Rarity Normal Magic", "no"],
    ["Rarity >= Magic", "yes"],
    ["Rarity < Rare", "no"],
    ["Rarity ! Unique", "yes"],
    ["Rarity Legendary", ["Rarity"]],
    ["ItemLevel >= 82", "yes"],
    ["ItemLevel > 82", "no"],
    ["ItemLevel <= 82", "yes"],
    ["ItemLevel < 82", "no"],
    ["ItemLevel 82", "yes"],
    ["ItemLevel == 80 82", "yes"],
    ["ItemLevel ! 82", "no"],
    ["ItemLevel high", ["ItemLevel"]],
    ["Quality 20", "yes"],
    ["Sockets >= 2", "yes"],
    ["Sockets >= 2GG", ["Sockets"]],
    ["StackSize >= 5", ["StackSize"]],
    ["WaystoneTier >= 5", ["WaystoneTier"]],
    ["Corrupted False", "yes"],
    ["Corrupted True", "no"],
    ["Corrupted maybe", ["Corrupted"]],
    ["Mirrored True", "no"],
    ["Identified True", "yes"],
    ["AreaLevel >= 65", ["AreaLevel"]],
    ["NewCondition 1", ["NewCondition"]],
    ["SetTextColor 1 2 3", "yes"],
  ])("%s on a rare bow: %j", (condition, expected) => {
    const item = rareBow({ itemLevel: 82, quality: 20 });
    item.augmentSockets = { ...item.augmentSockets!, current: 2 };
    expect(check(condition, item)).toEqual(expected);
  });

  it("reads the stack size, the waystone tier and the states of an item that has them", () => {
    expect(
      check("StackSize >= 5", rareBow({ stackSize: { value: 5, max: 10 } })),
    ).toBe("yes");
    expect(check("WaystoneTier 14", rareBow({ mapTier: 14 }))).toBe("yes");
    expect(check("Corrupted True", rareBow({ isCorrupted: {} }))).toBe("yes");
    expect(check("Mirrored True", rareBow({ isMirrored: true }))).toBe("yes");
    expect(check("Identified False", rareBow({ isUnidentified: true }))).toBe(
      "yes",
    );
    // the parser marks an item that cannot be modified as corrupted too
    expect(
      check(
        "Corrupted True",
        rareBow({ isCorrupted: {}, isUnmodifiable: true }),
      ),
    ).toEqual(["Corrupted"]);
  });

  it("without a line in the text, quality is 0 for equipment only", () => {
    expect(check("Quality 0", rareBow({ quality: undefined }))).toBe("yes");
    expect(
      check("Quality 0", rareBow({ quality: undefined, rarity: undefined })),
    ).toEqual(["Quality"]);
  });

  it("compares the base type of a unique, not its name", () => {
    const unique = parse(items.UniqueItem.rawText);
    expect(check(`BaseType == "${unique.info.unique!.base}"`, unique)).toBe(
      "yes",
    );
    expect(check(`BaseType == "${unique.info.refName}"`, unique)).toBe("no");
  });

  it("does not take a missing line for a no when the item has no text", () => {
    const item = createVirtualItem({
      info: rareBow().info,
      category: ItemCategory.Bow,
      rarity: ItemRarity.Rare,
    });
    for (const state of ["Corrupted", "Mirrored", "Identified"])
      expect(check(`${state} False`, item)).toEqual([state]);
    expect(check("Quality 0", item)).toEqual(["Quality"]);
    expect(check("Class Bows", item)).toBe("yes");
  });
});

describe("an item read from the screen", () => {
  const read = (...lines: string[]) =>
    parse(
      createClipboardFromOcr(
        ["Dragon Core", "Siege Crossbow", ...lines].join("\n"),
        ItemRarity.Rare,
      )!,
    );
  const readUnread = () =>
    read("Item Level: 82", "36% increased Physical Damage");

  it.each([
    "Corrupted False",
    "Corrupted True",
    "Mirrored False",
    "Identified True",
    "Quality 0",
    // the parser is given a rarity guessed from the lines around the base type
    "Rarity Rare",
    "Rarity Normal",
  ])("cannot tell %s from a line that was not read", (condition) => {
    const unread = readUnread();
    expect(check(condition, unread)).toEqual([condition.split(" ")[0]]);
    // in every language the game writes
    const german = {
      ...unread,
      rawText: unread.rawText.replace("Item Class: ", "Gegenstandsklasse: "),
    };
    expect(check(condition, german)).toEqual([condition.split(" ")[0]]);
  });

  it("is certain about the lines that were read", () => {
    const unread = readUnread();
    const item = read(
      "Quality: +20%",
      "Item Level: 82",
      "36% increased Physical Damage",
      "Corrupted",
    );
    expect(check("Corrupted True", item)).toBe("yes");
    expect(check("Corrupted False", item)).toBe("no");
    expect(check("Quality 20", item)).toBe("yes");
    expect(check("ItemLevel 82", item)).toBe("yes");
    expect(check('BaseType "Siege Crossbow"', item)).toBe("yes");
    expect(check("Mirrored True", { ...unread, isMirrored: true })).toBe("yes");
    expect(check("Identified True", { ...unread, isUnidentified: true })).toBe(
      "no",
    );
  });
});

describe("the class", () => {
  it("is taken from an English item text, also for a category without a known class", () => {
    const gem = parse(items.UncutSkillGem.rawText);
    expect(check('Class == "Uncut Skill Gems"', gem)).toBe("yes");
  });

  it("cannot be checked for such a category in another language", () => {
    const gem = {
      ...parse(items.UncutSkillGem.rawText),
      rawText: "Gegenstandsklasse: Gemmen",
    };
    expect(check("Class Gems", gem)).toEqual(["Class"]);
    expect(
      check("Class Bows", rareBow({ rawText: "Gegenstandsklasse: Bögen" })),
    ).toBe("yes");
  });

  it("names are those the game writes in the item texts of the parser tests", () => {
    const seen = new Map<ItemCategory, Set<string>>();
    for (const item of Object.values(items)) {
      if (!(item instanceof items.TestItem)) continue;
      const name = /^Item Class: (.+)/.exec(item.rawText)?.[1];
      const parsed = parseClipboard(item.rawText);
      if (!name || !parsed.isOk() || !parsed.value.category) continue;
      const { category } = parsed.value;
      seen.set(category, (seen.get(category) ?? new Set()).add(name));
    }
    for (const [category, name] of CLASS_NAMES)
      expect([category, [...(seen.get(category) ?? [])]]).toEqual([
        category,
        [name],
      ]);
  });
});

describe("matchFilter", () => {
  const match = (text: string, item = rareBow()) => {
    const { rule, maybe } = matchFilter(parseFilter(text).blocks, item);
    return {
      rule: rule && [rule.kind, rule.line],
      maybe: maybe.map(({ block, unchecked }) => [block.line, ...unchecked]),
    };
  };

  it("finds the first block that matches", () => {
    expect(match("Show\nClass Rings\nShow\nClass Bows\nHide")).toEqual({
      rule: ["Show", 3],
      maybe: [],
    });
    expect(match("Hide\nShow")).toEqual({ rule: ["Hide", 1], maybe: [] });
  });

  it("goes on after Continue, and falls back to that block when no later one matches", () => {
    expect(match("Hide\nContinue\nShow\nClass Bows").rule).toEqual(["Show", 3]);
    expect(match("Hide\nContinue\nShow\nClass Rings").rule).toEqual([
      "Hide",
      1,
    ]);
  });

  it("lists the earlier blocks it cannot check, never as certain", () => {
    expect(
      match(
        "Hide\nAreaLevel > 65\nDropLevel < 5\nHide\nAreaLevel > 1\nClass Rings\nHide\nHeight 1\nContinue\nShow\nClass Bows\nHide\nAreaLevel 1",
      ),
    ).toEqual({ rule: ["Show", 10], maybe: [[1, "AreaLevel", "DropLevel"]] });
    expect(match("Hide\nAreaLevel > 65")).toEqual({
      rule: undefined,
      maybe: [[1, "AreaLevel"]],
    });
  });

  it("keeps an unchecked Continue block that could still set the answer", () => {
    expect(match("Hide\nWidth 1\nContinue\nShow\nClass Rings").maybe).toEqual([
      [1, "Width"],
    ]);
  });

  it("says when no block matches", () => {
    expect(match("Hide\nClass Rings")).toEqual({ rule: undefined, maybe: [] });
  });
});
