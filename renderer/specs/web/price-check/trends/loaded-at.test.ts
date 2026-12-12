import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { loadedAtText } from "@/web/price-check/trends/loaded-at";
import { luxonLocale } from "@/web/luxon-locale";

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

  it("a load at 23:59, read at 23:59:59 the same day, shows the time only", () => {
    const loaded = DateTime.local(2026, 12, 11, 23, 59);
    const now = DateTime.local(2026, 12, 11, 23, 59, 59);
    expect(loadedAtText(ms(loaded), ms(now), "en")).toBe("11:59 PM");
  });

  it("a load at 00:01 shows the time only right after midnight", () => {
    const loaded = DateTime.local(2026, 12, 12, 0, 1);
    const now = DateTime.local(2026, 12, 12, 0, 2);
    expect(loadedAtText(ms(loaded), ms(now), "de")).toBe("00:01");
  });

  it("a load from yesterday shows the date in a 12-hour and a 24-hour language", () => {
    const loaded = DateTime.local(2026, 12, 11, 21, 7);
    const now = DateTime.local(2026, 12, 12, 8, 0);
    expect(loadedAtText(ms(loaded), ms(now), "en")).toMatch(
      /^12\/11\/2026, 9:07\sPM$/,
    );
    expect(loadedAtText(ms(loaded), ms(now), "de")).toBe("11.12.2026, 21:07");
  });

  it("a load from last month on the same day number shows the date", () => {
    const loaded = DateTime.local(2026, 11, 12, 14, 5);
    const now = DateTime.local(2026, 12, 12, 14, 6);
    expect(loadedAtText(ms(loaded), ms(now), "de")).toBe("12.11.2026, 14:05");
  });

  it("a same-day load reads as the rates widget's Updated time", () => {
    const loaded = DateTime.local(2026, 12, 12, 9, 14).toMillis();
    const now = DateTime.local(2026, 12, 12, 10, 0).toMillis();
    for (const lang of ["en", "de", "ru", "th", "cmn-Hant"]) {
      // the expression of WidgetCurrencyRates.vue
      const widget = DateTime.fromMillis(loaded)
        .setLocale(luxonLocale(lang))
        .toLocaleString(DateTime.TIME_SIMPLE);
      expect(loadedAtText(loaded, now, lang)).toBe(widget);
    }
  });
});
