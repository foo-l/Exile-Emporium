import { describe, expect, it } from "vitest";
import { readyKeys } from "@/web/overlay/ready-keys";

describe("the keys named in the ready card", () => {
  it("names the overlay key and the price-check key as the app registers it", () => {
    expect(readyKeys("Shift + Space", "D", "Ctrl")).toEqual([
      { label: "settings.overlay", shortcut: "Shift + Space" },
      { label: "price_check.name", shortcut: "Ctrl + D" },
    ]);
  });

  it("leaves out the price-check half when its key is not set", () => {
    expect(readyKeys("Shift + Space", null, "Ctrl")).toEqual([
      { label: "settings.overlay", shortcut: "Shift + Space" },
    ]);
  });

  it("leaves out the overlay half when its key is empty", () => {
    expect(readyKeys("", "D", "Ctrl")).toEqual([
      { label: "price_check.name", shortcut: "Ctrl + D" },
    ]);
  });
});
