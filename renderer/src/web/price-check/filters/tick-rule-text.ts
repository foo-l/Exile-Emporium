import { useI18n } from "vue-i18n";
import type { ItemCategory } from "@/parser";
import { CATEGORY_TO_TRADE_ID } from "../trade/pathofexile-trade";
import type { TickRule } from "./tick-rules";

/** What a rule does, in the app language: "Always tick for Wand". */
export function useTickRuleText() {
  const { t, te } = useI18n();

  function categoryText(category: ItemCategory): string {
    const key = `item_category.${CATEGORY_TO_TRADE_ID.get(category)?.replace(".", "_")}`;
    return te(key) ? t(key) : category;
  }

  return ({ action, category }: Pick<TickRule, "action" | "category">) =>
    category === null
      ? t(`filters.rule_${action}`)
      : t(`filters.rule_${action}_for`, [categoryText(category)]);
}
