import { getItemCopyMode } from "@ipc/itemCopyMode";
import { describe, expect, it } from "vitest";

describe("item copy mode config migration", () => {
  it("gives configs from before the setting plain copying, whatever they hold", () => {
    expect(getItemCopyMode(35, undefined)).toBe("plain");
    expect(getItemCopyMode(35, "advanced")).toBe("plain");
  });

  it("preserves a supported mode from the current config version", () => {
    expect(getItemCopyMode(36, "plain")).toBe("plain");
    expect(getItemCopyMode(36, "advanced")).toBe("advanced");
  });

  it("falls back to plain mode for missing or unknown values", () => {
    expect(getItemCopyMode(36, undefined)).toBe("plain");
    expect(getItemCopyMode(36, "unsupported")).toBe("plain");
  });
});
