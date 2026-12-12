import { describe, expect, it } from "vitest";
import {
  HISTORY_SIZE,
  addToHistory,
  entryTimeFormat,
  historyAfterSettingsSave,
  keepsCheck,
  validHistory,
  type PriceCheckEntry,
} from "@/web/price-check/history";

const entry = (text: string, time = 1): PriceCheckEntry => ({
  text,
  name: text,
  time,
});

describe("addToHistory", () => {
  it("off stores nothing", () => {
    expect(addToHistory(null, entry("a"))).toBeNull();
  });

  it("newest first, at most 5", () => {
    let history: PriceCheckEntry[] | null = [];
    for (const text of ["a", "b", "c", "d", "e", "f"]) {
      history = addToHistory(history, entry(text));
    }
    expect(HISTORY_SIZE).toBe(5);
    expect(history?.map((e) => e.text)).toEqual(["f", "e", "d", "c", "b"]);
  });

  it("the same text moves to the top with the new time", () => {
    const before = [entry("a", 1), entry("b", 2)];
    const after = addToHistory(before, entry("b", 9));
    expect(after).toEqual([entry("b", 9), entry("a", 1)]);
    expect(addToHistory(before, entry("a", 9))).toEqual([
      entry("a", 9),
      entry("b", 2),
    ]);
    // the old list is not changed
    expect(before).toEqual([entry("a", 1), entry("b", 2)]);
  });
});

describe("keepsCheck", () => {
  it("a screen read and an Item search item are not kept", () => {
    expect(keepsCheck({ clipboard: "x" })).toBe(true);
    expect(keepsCheck({ clipboard: "x", ocrDraft: true })).toBe(false);
    expect(keepsCheck({ clipboard: "x", item: {} })).toBe(false);
  });
});

describe("entryTimeFormat", () => {
  it("today shows the time, an older day the date", () => {
    const now = new Date(2026, 11, 12, 15, 0).getTime();
    expect(entryTimeFormat(new Date(2026, 11, 12, 0, 1).getTime(), now)).toBe(
      "time",
    );
    expect(entryTimeFormat(new Date(2026, 11, 11, 23, 59).getTime(), now)).toBe(
      "date",
    );
  });
});

describe("historyAfterSettingsSave", () => {
  const live = [entry("live")];
  it("off in the edited copy deletes the list", () => {
    expect(historyAfterSettingsSave(live, null)).toBeNull();
    expect(historyAfterSettingsSave(null, null)).toBeNull();
  });
  it("on keeps the live list, with the checks recorded while Settings was open", () => {
    expect(historyAfterSettingsSave(live, [])).toBe(live);
    expect(historyAfterSettingsSave(live, [entry("old")])).toBe(live);
  });
  it("turned on in Settings starts an empty list", () => {
    expect(historyAfterSettingsSave(null, [])).toEqual([]);
  });
});

describe("validHistory", () => {
  it("a list that is not a list is off", () => {
    expect(validHistory(null)).toBeNull();
    expect(validHistory(undefined)).toBeNull();
    expect(validHistory("oops")).toBeNull();
    expect(validHistory({ text: "a" })).toBeNull();
  });
  it("keeps the entries a check again can use, at most 5", () => {
    const good = entry("a");
    expect(
      validHistory([
        1,
        null,
        { name: "no text", time: 1 },
        { text: "no name", time: 1 },
        { text: "no time", name: "x" },
        good,
      ]),
    ).toEqual([good]);
    const many = Array.from({ length: 50 }, (_, i) => entry(`t${i}`));
    expect(validHistory(many)).toEqual(many.slice(0, HISTORY_SIZE));
  });
});
