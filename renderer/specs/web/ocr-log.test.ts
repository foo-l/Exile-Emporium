import { describe, expect, it } from "vitest";
import { summarizeFilters, summarizeItem } from "@/web/price-check/ocr-log";
import type { ParsedItem } from "@/parser";
import type { StatFilter } from "@/web/price-check/filters/interfaces";

describe("record of a screen read", () => {
  it("keeps the item's identity and its modifier references", () => {
    const item = {
      info: { name: "Doom Core", refName: "Doom Core", namespace: "ITEM" },
      category: "Helmet",
      rarity: "Rare",
      itemLevel: 80,
      newMods: [
        {
          stats: [
            { stat: { ref: "+# to maximum Life" } },
            { stat: { ref: "#% increased Rarity" } },
          ],
        },
        { stats: [{ stat: { ref: "+# to Spirit" } }] },
      ],
      unknownModifiers: [{ text: "garbled line", type: "explicit" }],
    } as unknown as ParsedItem;

    expect(summarizeItem(item)).toEqual({
      name: "Doom Core",
      refName: "Doom Core",
      namespace: "ITEM",
      category: "Helmet",
      rarity: "Rare",
      itemLevel: 80,
      modifiers: ["+# to maximum Life", "#% increased Rarity", "+# to Spirit"],
      unknownModifiers: ["garbled line"],
    });
  });

  it("keeps each filter's reference, ids, state and roll", () => {
    const stats = [
      {
        statRef: "+# to maximum Life",
        tradeId: ["explicit.stat_3299347043"],
        text: "+93 to maximum Life",
        disabled: false,
        roll: { value: 93, min: 85, max: "", default: { min: 0, max: 0 } },
      },
      {
        statRef: "Has # Rune Sockets",
        tradeId: ["rune.x"],
        text: "Has 2 Rune Sockets",
        disabled: true,
        option: { value: 2 },
      },
    ] as unknown as StatFilter[];

    expect(summarizeFilters(stats)).toEqual([
      {
        ref: "+# to maximum Life",
        tradeIds: ["explicit.stat_3299347043"],
        text: "+93 to maximum Life",
        disabled: false,
        roll: { value: 93, min: 85, max: "" },
      },
      {
        ref: "Has # Rune Sockets",
        tradeIds: ["rune.x"],
        text: "Has 2 Rune Sockets",
        disabled: true,
        option: 2,
      },
    ]);
  });
});
