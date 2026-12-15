import type { ParsedItem } from "@/parser";
import type { StatFilter } from "./filters/interfaces";

/** What the record of a screen read keeps of the item the text was parsed to. */
export function summarizeItem(item: ParsedItem) {
  return {
    name: item.info.name,
    refName: item.info.refName,
    namespace: item.info.namespace,
    category: item.category,
    rarity: item.rarity,
    itemLevel: item.itemLevel,
    modifiers: item.newMods.flatMap((mod) =>
      mod.stats.map((parsed) => parsed.stat.ref),
    ),
    unknownModifiers: item.unknownModifiers.map((mod) => mod.text),
  };
}

/** What the record keeps of the filters the price check made. */
export function summarizeFilters(stats: readonly StatFilter[]) {
  return stats.map((stat) => ({
    ref: stat.statRef,
    tradeIds: stat.tradeId,
    text: stat.text,
    disabled: stat.disabled,
    ...(stat.roll
      ? {
          roll: {
            value: stat.roll.value,
            min: stat.roll.min,
            max: stat.roll.max,
          },
        }
      : {}),
    ...(stat.option ? { option: stat.option.value } : {}),
  }));
}
