import { describe, expect, it } from "vitest";
import {
  MAX_BLOCKS,
  MAX_LINE_LENGTH,
  parseFilter,
} from "@/web/price-check/loot-filter/parse-filter";

const conditions = (text: string) =>
  parseFilter(text).blocks.map((block) =>
    block.conditions.map(({ keyword, operator, values }) => [
      keyword,
      operator,
      values,
    ]),
  );

describe("parseFilter", () => {
  it("reads blocks with their line, kind and own lines", () => {
    const { blocks, skipped } = parseFilter(
      [
        "\uFEFF# my filter",
        "",
        "Show # good bows",
        '\tBaseType == "Rider Bow" # comment "with a quote',
        "\tSetFontSize 45",
        "",
        "# next",
        "Hide",
        "  Continue",
        "Minimal",
      ].join("\r\n"),
    );
    expect(skipped).toEqual([]);
    expect(blocks.map((b) => [b.line, b.kind, b.continues])).toEqual([
      [3, "Show", false],
      [8, "Hide", true],
      [10, "Minimal", false],
    ]);
    expect(blocks[0].text).toBe(
      'Show # good bows\n\tBaseType == "Rider Bow" # comment "with a quote\n\tSetFontSize 45',
    );
    expect(blocks[1].conditions).toEqual([]);
  });

  it("reads quoted and several values and every operator", () => {
    expect(
      conditions(
        'Show\nClass "Body Armours" Rings\nBaseType =="A #1"\nItemLevel >=65\nQuality < 5\nQuality <= 5\nQuality > 5\nRarity ! Unique\nRarity != Rare\nSockets = 2',
      ),
    ).toEqual([
      [
        ["Class", "=", ["Body Armours", "Rings"]],
        ["BaseType", "==", ["A #1"]],
        ["ItemLevel", ">=", ["65"]],
        ["Quality", "<", ["5"]],
        ["Quality", "<=", ["5"]],
        ["Quality", ">", ["5"]],
        ["Rarity", "!", ["Unique"]],
        ["Rarity", "!", ["Rare"]],
        ["Sockets", "=", ["2"]],
      ],
    ]);
  });

  it("skips bad lines with their number; inside a block they stay as what cannot be checked", () => {
    const { blocks, skipped } = parseFilter(
      'ItemLevel 5\n???\nShow\nClass "Rings\nHide Rings',
    );
    expect(skipped).toEqual([1, 2]);
    expect(blocks.map((b) => b.conditions.map((c) => c.keyword))).toEqual([
      ['Class "Rings'],
      ["Hide Rings"],
    ]);
  });

  it("keeps an imported file as a block of its own that cannot be checked", () => {
    const { blocks } = parseFilter('Show\nImport "other.filter" Optional\n');
    expect(blocks.map((b) => [b.line, b.kind, b.conditions.length])).toEqual([
      [1, "Show", 0],
      [2, "Import", 1],
    ]);
  });

  it("does not read a line over the limit", () => {
    const { blocks } = parseFilter(
      `Show\nBaseType "${"a".repeat(MAX_LINE_LENGTH)}"`,
    );
    expect(blocks[0].conditions).toHaveLength(1);
    expect(blocks[0].conditions[0].keyword.length).toBeLessThan(100);
  });

  it("stops at the block limit with a block that cannot be checked", () => {
    const { blocks } = parseFilter("Hide\n".repeat(MAX_BLOCKS + 10));
    expect(blocks).toHaveLength(MAX_BLOCKS + 1);
    expect(blocks[MAX_BLOCKS].line).toBe(MAX_BLOCKS + 1);
    expect(blocks[MAX_BLOCKS].conditions).toHaveLength(1);
  });

  it("reads 2 MB of quotes, or of one block, in reasonable time", () => {
    const start = performance.now();
    parseFilter(`Show\n${'" '.repeat(9000)}\n`.repeat(100));
    parseFilter(`Show\n${"a\n".repeat(1_000_000)}`);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
