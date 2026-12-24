import fs from "fs";
import path from "path";
import { expect, it } from "vitest";
import type { BaseType } from "@/assets/data";

// RelatedItems.vue shows an error for a whole entry when one of its names
// matches no item.

const DATA = path.resolve(__dirname, "../../public/data");

// Listed exactly, so a new one fails and a fixed one has to be removed.
const UNKNOWN_NAMES = [
  // not in the item data: unknown
  "ITEM::Legacy of A Worthy Foe",
  // not in the item data: unknown
  "ITEM::Zarokh's Reliquary Key: Sandstorm Visage",
  // not in the item data: unknown
  "ITEM::Zarokh's Reliquary Key: Sekhema's Resolve",
  // not in the item data: probably a nameless unique (base Rusted Greathelm)
  "UNIQUE::Horns of Bynden",
  // not in the item data: probably a nameless unique (base Full Plate)
  "UNIQUE::Kingsguard",
  // not in the item data: probably a nameless unique (base Ring)
  "UNIQUE::Sekhema's Resolve",
];

it("item-drop.json names only items of the English item data", () => {
  const known = new Set(
    fs
      .readFileSync(path.join(DATA, "en/items.ndjson"), "utf8")
      .trimEnd()
      .split("\n")
      .map((line) => JSON.parse(line) as BaseType)
      .map((item) => `${item.namespace}::${item.refName}`),
  );
  const drops = JSON.parse(
    fs.readFileSync(path.join(DATA, "item-drop.json"), "utf8"),
  ) as Array<{ query: string[]; items: string[] }>;
  const unknown = drops
    .flatMap((entry) => [...entry.query, ...entry.items])
    .map((id) => id.split(" // ")[0])
    .filter((id) => !known.has(id));

  expect([...new Set(unknown)].sort()).toEqual(UNKNOWN_NAMES);
});
