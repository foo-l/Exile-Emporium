import { DateTime } from "luxon";
import { luxonLocale } from "@/web/luxon-locale";

/** When the app loaded the prices: the time today, the date and time on an earlier day. */
export function loadedAtText(
  loadedAt: number,
  now: number,
  lang: string,
): string {
  const loaded = DateTime.fromMillis(loadedAt).setLocale(luxonLocale(lang));
  const sameDay = loaded.hasSame(DateTime.fromMillis(now), "day");
  return loaded.toLocaleString(
    sameDay ? DateTime.TIME_SIMPLE : DateTime.DATETIME_SHORT,
  );
}
