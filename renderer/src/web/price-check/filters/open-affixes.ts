import {
  ItemCategory,
  itemIsModifiable,
  ItemRarity,
  type ParsedItem,
} from "@/parser";
import { ACCESSORY, ARMOUR, WEAPON } from "@/parser/meta";
import { EXPLICIT_MOD_TYPES, statSourcesTotal } from "@/parser/modifiers";
import { explicitModifierCount } from "./common";
import { itemMaxModifiersBySlot } from "./create-stat-filters";
import { ItemHasEmptyModifier } from "./interfaces";

// itemMaxModifiersBySlot answers 3 for every kind it does not name, which is
// only known to be right for equipment.
const KNOWN_MAXIMUM = new Set<ItemCategory | undefined>([
  ...WEAPON,
  ...ARMOUR,
  ...ACCESSORY,
  ItemCategory.Quiver,
  ItemCategory.Jewel,
  ItemCategory.Tablet,
  ItemCategory.Relic,
  ItemCategory.SanctumRelic,
]);

// How many prefixes and suffixes a rare item can still get. Nothing when the
// text does not say which of its modifiers are which (a plain copy).
export function openAffixes(
  item: ParsedItem,
): { prefixes: number; suffixes: number } | undefined {
  if (
    item.rarity !== ItemRarity.Rare ||
    !itemIsModifiable(item) ||
    !KNOWN_MAXIMUM.has(item.category)
  ) {
    return;
  }
  const { prefixes, suffixes, total } = explicitModifierCount(item);
  const explicits = item.newMods.filter((mod) =>
    EXPLICIT_MOD_TYPES.has(mod.info.type),
  );
  if (!total || total !== explicits.length) return;

  const max = itemMaxModifiersBySlot(
    item,
    item.statsByType.map((calc) => ({
      statRef: calc.stat.ref,
      roll: statSourcesTotal(calc.sources),
    })),
  );
  const open = {
    prefixes: max[ItemHasEmptyModifier.Prefix] - prefixes,
    suffixes: max[ItemHasEmptyModifier.Suffix] - suffixes,
  };
  return open.prefixes < 0 || open.suffixes < 0 ? undefined : open;
}
