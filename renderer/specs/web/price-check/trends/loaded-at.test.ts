import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { loadedAtText } from "@/web/price-check/trends/loaded-at";

const ms = (d: DateTime) => d.toMillis();

describe("loadedAtText", () => {
  it("a load on the same day shows the time only", () => {
    const loaded = DateTime.local(2026, 12, 12, 14, 5);
    const now = DateTime.local(2026, 12, 12, 16, 30);
    expect(loadedAtText(ms(loaded), ms(now), "en")).toBe(
      loaded.setLocale("en").toLocaleString(DateTime.TIME_SIMPLE),
    );
  });

  it("a load on an earlier day shows the date and time", () => {
    const loaded = DateTime.local(2026, 12, 11, 9, 12);
    const now = DateTime.local(2026, 12, 12, 14, 5);
    expect(loadedAtText(ms(loaded), ms(now), "en")).toBe(
      loaded.setLocale("en").toLocaleString(DateTime.DATETIME_SHORT),
    );
  });

  it("a load at 23:59, read at 00:01, shows the date", () => {
    const loaded = DateTime.local(2026, 12, 11, 23, 59);
    const now = DateTime.local(2026, 12, 12, 0, 1);
    expect(loadedAtText(ms(loaded), ms(now), "de")).toBe(
      loaded.setLocale("de").toLocaleString(DateTime.DATETIME_SHORT),
    );
  });

  it("cmn-Hant is formatted as zh-Hant", () => {
    const loaded = DateTime.local(2026, 12, 12, 14, 5);
    const now = DateTime.local(2026, 12, 12, 15, 0);
    const text = loadedAtText(ms(loaded), ms(now), "cmn-Hant");
    expect(text).toBe(
      loaded.setLocale("zh-Hant").toLocaleString(DateTime.TIME_SIMPLE),
    );
    expect(text).not.toBe(
      loaded.setLocale("en").toLocaleString(DateTime.TIME_SIMPLE),
    );
  });
});
