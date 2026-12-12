import { describe, expect, it } from "vitest";
import { withKey } from "@/web/item-check/hotkey-title";
import { toParseError } from "@/web/item-check/parse-error";
import { pasteShortcut } from "@/web/overlay/paste-shortcut";
import { hasMark } from "@/web/map-check/common";

describe("withKey", () => {
  it("adds the key in brackets", () => {
    expect(withKey("Open item on wiki", "Ctrl + W")).toBe(
      "Open item on wiki (Ctrl + W)",
    );
  });

  it("leaves the text alone when no key is set", () => {
    expect(withKey("Open item on wiki", null)).toBe("Open item on wiki");
    expect(withKey("Open item on wiki", "")).toBe("Open item on wiki");
  });
});

describe("toParseError", () => {
  it("names the error and its help text", () => {
    expect(toParseError("item.parse_error", "abc")).toEqual({
      name: "item.parse_error",
      message: "item.parse_error_help",
      rawText: "abc",
    });
  });

  it("splits the languages of a wrong language error", () => {
    expect(toParseError("item.wrong_language|German|English", "abc")).toEqual({
      name: "item.wrong_language",
      message: "item.wrong_language_help",
      rawText: "abc",
      format: ["German", "English"],
    });
  });
});

describe("pasteShortcut", () => {
  it("is Cmd + V on macOS and Ctrl + V elsewhere", () => {
    expect(
      pasteShortcut("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"),
    ).toBe("Cmd + V");
    expect(pasteShortcut("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(
      "Ctrl + V",
    );
    expect(pasteShortcut("Mozilla/5.0 (X11; Linux x86_64)")).toBe("Ctrl + V");
  });
});

describe("hasMark", () => {
  const config = (decision: string) => ({
    profile: 2,
    showNewStats: false,
    selectedStats: [{ matcher: "a", decision }],
  });

  it("looks at the shown profile only", () => {
    expect(hasMark(config("d--"))).toBe(false);
    expect(hasMark(config("-w-"))).toBe(true);
  });

  it("does not count a mod only marked as seen", () => {
    expect(hasMark(config("-s-"))).toBe(false);
  });
});
