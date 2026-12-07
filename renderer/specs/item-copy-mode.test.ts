import { getItemCopyMode } from "@ipc/itemCopyMode";
import { describe, expect, it } from "vitest";

describe("item copy mode config migration", () => {
  it("defaults older configs to advanced copying", () => {
    expect(getItemCopyMode(35, undefined)).toBe("advanced");
  });

  it("preserves a supported mode from the current config version", () => {
    expect(getItemCopyMode(36, "plain")).toBe("plain");
  });

  it("falls back to advanced mode for missing or unknown values", () => {
    expect(getItemCopyMode(36, undefined)).toBe("advanced");
    expect(getItemCopyMode(36, "unsupported")).toBe("advanced");
  });
});
