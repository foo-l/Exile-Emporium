import type { ParsedItem } from "@/parser";
import { ItemCategory, WEAPON } from "@/parser/meta";

/** The slots with an item to keep, and the translation key of each name. */
export const SLOT_LABEL = {
  weapon: "worn_item.slot_weapon",
  offhand: "worn_item.slot_offhand",
  helmet: "item_category.armour_helmet",
  body: "item_category.armour_chest",
  gloves: "item_category.armour_gloves",
  boots: "item_category.armour_boots",
  belt: "item_category.accessory_belt",
  amulet: "item_category.accessory_amulet",
  ring: "item_category.accessory_ring",
} as const;

export type EquipmentSlot = keyof typeof SLOT_LABEL;

const SLOTS = Object.keys(SLOT_LABEL) as EquipmentSlot[];

const SLOT_OF_CATEGORY: Partial<Record<ItemCategory, EquipmentSlot>> = {
  [ItemCategory.Helmet]: "helmet",
  [ItemCategory.BodyArmour]: "body",
  [ItemCategory.Gloves]: "gloves",
  [ItemCategory.Boots]: "boots",
  [ItemCategory.Belt]: "belt",
  [ItemCategory.Amulet]: "amulet",
  [ItemCategory.Ring]: "ring",
  [ItemCategory.Quiver]: "offhand",
  [ItemCategory.Focus]: "offhand",
  [ItemCategory.Buckler]: "offhand",
  [ItemCategory.TowerShield]: "offhand",
  [ItemCategory.Targe]: "offhand",
  [ItemCategory.CrestShield]: "offhand",
};

/** `text` is the item text as copied or pasted. */
export interface WornItem {
  text: string;
  name: string;
  time: number;
  /** Deleted in the settings, which edit a copy; never in the live list. */
  removed?: true;
  /** Imported in the settings; never in the live list. */
  imported?: true;
}

/** The kept items of each slot, newest first. */
export type WornItems = Partial<Record<EquipmentSlot, WornItem[]>>;

// shortcut: one weapon and one off-hand, so of two wielded weapons only one is
// kept; give "weapon" room for two when players ask for it
const roomOf = (slot: EquipmentSlot) => (slot === "ring" ? 2 : 1);

export function slotOf(
  item: Pick<ParsedItem, "category" | "isUnidentified">,
): EquipmentSlot | undefined {
  if (!item.category || item.isUnidentified) return undefined;
  return WEAPON.has(item.category) ? "weapon" : SLOT_OF_CATEGORY[item.category];
}

export function keepWorn(
  worn: WornItems,
  slot: EquipmentSlot,
  item: WornItem,
): WornItems {
  const others = (worn[slot] ?? []).filter((e) => e.text !== item.text);
  // a price note or new quality changes the text: a full slot gives up the
  // older copy of the same item before it gives up another item
  const rest =
    others.length < roomOf(slot)
      ? others
      : others.filter((e) => e.name !== item.name);
  return { ...worn, [slot]: [item, ...rest].slice(0, roomOf(slot)) };
}

/** For the copy the settings edit: `wornAfterSettingsSave` deletes the item. */
export function removeWorn(
  worn: WornItems,
  slot: EquipmentSlot,
  text: string,
): WornItems {
  return {
    ...worn,
    [slot]: worn[slot]?.map((e) =>
      e.text === text ? { ...e, removed: true as const } : e,
    ),
  };
}

/** For the copy the settings edit: a slot with a found item holds only what was found. */
export function importWorn(
  worn: WornItems,
  found: Array<{ slot: EquipmentSlot; item?: WornItem }>,
): WornItems {
  const items = found.reduce<WornItems>(
    (all, { slot, item }) =>
      item ? keepWorn(all, slot, { ...item, imported: true }) : all,
    {},
  );
  // a code with one ring leaves the newest kept ring in the other place
  if (items.ring?.length === 1) {
    const kept = worn.ring?.filter((e) => !e.removed && !e.imported);
    items.ring = keepWorn({ ring: kept }, "ring", items.ring[0]).ring;
  }
  return { ...worn, ...items };
}

function mapSlots(entriesOf: (slot: EquipmentSlot) => WornItem[]): WornItems {
  return Object.fromEntries(
    SLOTS.map((slot) => [slot, entriesOf(slot)] as const).filter(
      ([, entries]) => entries.length > 0,
    ),
  );
}

/** Settings edit a copy: imported or deleted there wins, otherwise the live items. */
export function wornAfterSettingsSave(
  live: WornItems,
  edited: WornItems,
): WornItems {
  return mapSlots((slot) => {
    if (edited[slot]?.some((e) => e.imported)) {
      return edited[slot]
        .filter((e) => !e.removed)
        .map(({ text, name, time }) => ({ text, name, time }));
    }
    return (live[slot] ?? []).filter(
      ({ text }) => !edited[slot]?.some((e) => e.removed && e.text === text),
    );
  });
}

/** A config edited by hand: only whole entries of known slots, as many as fit. */
export function validWornItems(value: unknown): WornItems {
  const saved = (value ?? {}) as Record<string, unknown>;
  return mapSlots((slot) => {
    const entries = saved[slot];
    if (!Array.isArray(entries)) return [];
    return entries
      .filter(
        (e): e is WornItem =>
          typeof e?.text === "string" &&
          typeof e.name === "string" &&
          typeof e.time === "number",
      )
      .map(({ text, name, time }) => ({ text, name, time }))
      .slice(0, roomOf(slot));
  });
}

/** The entries the settings page lists. */
export function listWorn(
  worn: WornItems,
): Array<WornItem & { slot: EquipmentSlot }> {
  return SLOTS.flatMap((slot) =>
    (worn[slot] ?? []).filter((e) => !e.removed).map((e) => ({ ...e, slot })),
  );
}
