import { describe, expect, it } from "vitest";
import { createManualItemTextPayload } from "@/web/overlay/manual-item-text";

describe("manual item text input", () => {
  it("ignores empty or whitespace-only submissions", () => {
    expect(createManualItemTextPayload("", { x: 10, y: 20 })).toBeUndefined();
    expect(
      createManualItemTextPayload(" \n  ", { x: 10, y: 20 }),
    ).toBeUndefined();
  });

  it("preserves pasted item text and routes it to the price check", () => {
    const clipboard = "Rarity: Rare\nTest Item\n--------\n+10 to Life";
    const position = { x: 10, y: 20 };

    expect(createManualItemTextPayload(clipboard, position)).toEqual({
      clipboard,
      position,
      focusOverlay: true,
      target: "price-check",
    });
  });
});
