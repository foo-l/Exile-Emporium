import { ItemCategory, ItemRarity, parseClipboard } from "@/parser";
import { openAffixes } from "@/web/price-check/filters/open-affixes";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { beforeEach, describe, expect, it } from "vitest";
import { MAGIC_MAUL, RARE_BOW, WAYSTONE } from "../../../../e2e/items";

const parse = (text: string) => parseClipboard(text)._unsafeUnwrap();

describe("open prefixes and suffixes of a rare item", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("counts what the advanced copy leaves open", () => {
    expect(openAffixes(parse(RARE_BOW))).toEqual({ prefixes: 0, suffixes: 2 });
  });

  it("an unrevealed modifier takes its place", () => {
    const text = `${RARE_BOW}{ Suffix Modifier "Veiled" }\nDesecrated Suffix\n`;

    expect(openAffixes(parse(text))).toEqual({ prefixes: 0, suffixes: 1 });
  });

  it.each([
    ["+1 Suffix Modifier allowed", { prefixes: 0, suffixes: 2 }],
    ["-1 Suffix Modifier allowed", { prefixes: 0, suffixes: 0 }],
  ])("%s changes the maximum", (line, open) => {
    const text = `${RARE_BOW}{ Suffix Modifier "of Test" (Tier: 1) }\n${line}\n`;

    expect(openAffixes(parse(text))).toEqual(open);
  });

  it("a jewel has two of each", () => {
    const item = parse(
      RARE_BOW.replace(/\{ Prefix Modifier "Icy".*\n.*\n/, ""),
    );

    expect(openAffixes({ ...item, category: ItemCategory.Jewel })).toEqual({
      prefixes: 0,
      suffixes: 1,
    });
  });

  it("more modifiers than the known maximum gives nothing", () => {
    const item = { ...parse(RARE_BOW), category: ItemCategory.Jewel };

    expect(openAffixes(item)).toBeUndefined();
  });

  it("a plain copy does not tell", () => {
    const plain = RARE_BOW.replace(/^\{.*\}\n/gm, "").replace(
      /\(\d+-\d+\)/g,
      "",
    );

    expect(openAffixes(parse(plain))).toBeUndefined();
  });

  it("only rare items that can still change, of a kind with a known maximum", () => {
    const bow = parse(RARE_BOW);

    expect(openAffixes(parse(MAGIC_MAUL))).toBeUndefined();
    expect(openAffixes(parse(WAYSTONE))).toBeUndefined();
    expect(openAffixes({ ...bow, rarity: ItemRarity.Unique })).toBeUndefined();
    expect(openAffixes({ ...bow, isCorrupted: {} })).toBeUndefined();
    expect(openAffixes({ ...bow, category: undefined })).toBeUndefined();
  });
});
