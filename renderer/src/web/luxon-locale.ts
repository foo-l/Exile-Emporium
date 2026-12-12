import { Settings } from "luxon";

/** The app names Traditional Chinese `cmn-Hant`; Intl, and so luxon, calls it `zh-Hant`. */
export function luxonLocale(lang: string): string {
  return lang === "cmn-Hant" ? "zh-Hant" : lang;
}

/** Listing times ("4 min. ago") are formatted by luxon, so it follows the app language. */
export function followAppLanguage(lang: string) {
  Settings.defaultLocale = luxonLocale(lang);
}
