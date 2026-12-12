import { ItemRarity } from "@/parser/ParsedItem";

export const HISTORY_SIZE = 5;

/** `text` is the item text as copied or pasted: all a check again needs. */
export interface PriceCheckEntry {
  text: string;
  name: string;
  rarity?: ItemRarity;
  time: number;
}

/** Only copied or pasted items: Item search's virtual items and screen reads are not. */
export function keepsCheck(e: {
  clipboard: string;
  item?: unknown;
  ocrDraft?: boolean;
}): boolean {
  return e.item === undefined && !e.ocrDraft;
}

/** `null` is off and stays off; the same text moves to the top. */
export function addToHistory(
  history: PriceCheckEntry[] | null,
  entry: PriceCheckEntry,
): PriceCheckEntry[] | null {
  if (history === null) return null;
  return [entry, ...history.filter((e) => e.text !== entry.text)].slice(
    0,
    HISTORY_SIZE,
  );
}

/** A list edited by hand in config.json: not a list is off; unusable entries go; at most HISTORY_SIZE. */
export function validHistory(value: unknown): PriceCheckEntry[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .filter(
      (e): e is PriceCheckEntry =>
        typeof e?.text === "string" &&
        typeof e.name === "string" &&
        typeof e.time === "number",
    )
    .slice(0, HISTORY_SIZE);
}

/** Settings edit a copy: off deletes the list, otherwise the live list wins. */
export function historyAfterSettingsSave(
  live: PriceCheckEntry[] | null,
  edited: PriceCheckEntry[] | null,
): PriceCheckEntry[] | null {
  if (edited === null) return null;
  return live ?? [];
}

export function entryTimeFormat(time: number, now: number): "time" | "date" {
  return new Date(time).toDateString() === new Date(now).toDateString()
    ? "time"
    : "date";
}

/** Literal class names, so Tailwind keeps them. */
export const RARITY_CLASS: Record<ItemRarity, string> = {
  [ItemRarity.Normal]: "text-normal",
  [ItemRarity.Magic]: "text-magic",
  [ItemRarity.Rare]: "text-rare",
  [ItemRarity.Unique]: "text-unique",
};
