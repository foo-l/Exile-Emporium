import { describe, it, expect } from "vitest";
import { DateTime, Settings } from "luxon";
import { luxonLocale, followAppLanguage } from "@/web/luxon-locale";

const APP_LANGUAGES = [
  "en",
  "cmn-Hant",
  "de",
  "es",
  "fr",
  "ja",
  "ko",
  "pt",
  "ru",
  "th",
];

describe("luxonLocale", () => {
  it("maps Traditional Chinese to the tag Intl knows", () => {
    expect(luxonLocale("cmn-Hant")).toBe("zh-Hant");
  });

  it.each(APP_LANGUAGES)("%s becomes a locale tag Intl supports", (lang) => {
    const tag = luxonLocale(lang);
    expect(Intl.getCanonicalLocales(tag)).toEqual([tag]);
    expect(Intl.RelativeTimeFormat.supportedLocalesOf([tag])).toEqual([tag]);
  });
});

describe("followAppLanguage", () => {
  it("makes relative times follow the app language", () => {
    const before = Settings.defaultLocale;
    const past = DateTime.now().minus({ minutes: 4 });
    followAppLanguage("de");
    expect(past.toRelative({ style: "short" })).toMatch(/Min/);
    Settings.defaultLocale = before;
  });
});
