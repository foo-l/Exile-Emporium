import type { ItemCategory, ParsedItem } from "@/parser";
import { FilterTag, type FilterPreset, type StatFilter } from "./interfaces";

// The player's own rules for which stat rows start ticked. The caller owns
// where the list is stored, oldest rule first.

export interface TickRule {
  /** the English ref of the stat */
  stat: string;
  action: "tick" | "untick";
  /** `null` is every item */
  category: ItemCategory | null;
}

export const MAX_TICK_RULES = 100;

const ACTIONS: readonly unknown[] = ["tick", "untick"];

/** A list edited by hand in config.json: unusable entries go; unknown stats and categories stay and match nothing. */
export function validTickRules(value: unknown): TickRule[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (rule): rule is TickRule =>
        typeof rule?.stat === "string" &&
        ACTIONS.includes(rule.action) &&
        (rule.category === null || typeof rule.category === "string"),
    )
    .slice(-MAX_TICK_RULES);
}

const matches = (
  rule: TickRule,
  statRef: string,
  category: ItemCategory | undefined,
) =>
  rule.stat === statRef &&
  (rule.category === null || rule.category === category);

/** The rule that decides the stat on an item of this category: "untick" wins. */
export function tickRuleOf(
  rules: TickRule[],
  statRef: string,
  category: ItemCategory | undefined,
): TickRule | undefined {
  const found = rules.filter((rule) => matches(rule, statRef, category));
  return found.find((rule) => rule.action === "untick") ?? found[0];
}

/** Without the rules of the stat that hold for this category; those of other categories stay. */
export function forgetTickRules(
  rules: TickRule[],
  statRef: string,
  category: ItemCategory | undefined,
): TickRule[] {
  return rules.filter((rule) => !matches(rule, statRef, category));
}

/** The new rule replaces the ones it could contradict on this item, so it decides the row. */
export function addTickRule(
  rules: TickRule[],
  rule: TickRule,
  itemCategory: ItemCategory | undefined,
): TickRule[] {
  return [...forgetTickRules(rules, rule.stat, itemCategory), rule].slice(
    -MAX_TICK_RULES,
  );
}

/** A "not" row has the ref of the stat it excludes, so a rule for the stat is not meant for it. */
export function takesTickRule(filter: StatFilter): boolean {
  return !filter.hidden && filter.tag !== FilterTag.Not;
}

/** Also for an item searched at once: a rule is the player's standing choice. */
export function applyTickRules(
  presets: FilterPreset[],
  item: ParsedItem,
  rules: TickRule[],
): void {
  for (const filter of presets.flatMap((preset) => preset.stats)) {
    if (!takesTickRule(filter)) continue;
    const rule = tickRuleOf(rules, filter.statRef, item.category);
    if (rule) filter.disabled = rule.action === "untick";
  }
}
