<template>
  <div class="flex items-center gap-x-2">
    <ui-popover
      v-if="canHaveRule"
      tag-name="button"
      type="button"
      trigger="click"
      placement="bottom-start"
      boundary="#price-window"
      :class="[
        $style['action'],
        rule ? 'text-gray-300' : 'stat-quick text-gray-500',
      ]"
      :title="ruleTitle"
      :aria-label="ruleTitle"
    >
      <template #target><i class="fas fa-thumbtack"></i></template>
      <template #content>
        <div class="flex flex-col items-start">
          <button
            v-for="choice of ruleChoices"
            :key="choice.text"
            type="button"
            class="px-1 text-left"
            :class="{ 'font-bold': choice.active }"
            :aria-pressed="choice.active"
            @click="setRule(choice.rule)"
          >
            {{ choice.text }}
          </button>
          <button
            v-if="rule"
            type="button"
            class="px-1 text-left"
            @click="forgetRule"
          >
            {{ t("filters.rule_forget") }}
          </button>
        </div>
      </template>
    </ui-popover>
    <!-- a button of its own: a click on the stat's text still only ticks it -->
    <button
      v-if="canChange"
      type="button"
      class="stat-quick text-gray-500"
      :class="$style['action']"
      :title="t('filters.stat_change')"
      :aria-label="t('filters.stat_change')"
      @click="$emit('change')"
    >
      <i class="fas fa-exchange-alt"></i>
    </button>
    <button
      v-if="filter.picked"
      type="button"
      class="stat-quick text-gray-500"
      :class="$style['action']"
      :title="t('filters.stat_remove')"
      :aria-label="t('filters.stat_remove')"
      @click="$emit('remove')"
    >
      <i class="fas fa-times"></i>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { ParsedItem } from "@/parser";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import UiPopover from "@/web/ui/Popover.vue";
import type { StatFilter } from "./interfaces";
import { canChangeStat } from "./stat-search";
import {
  addTickRule,
  forgetTickRules,
  takesTickRule,
  tickRuleOf,
  type TickRule,
} from "./tick-rules";
import { useTickRuleText } from "./tick-rule-text";

const props = defineProps<{ filter: StatFilter; item: ParsedItem }>();
defineEmits<{ change: []; remove: [] }>();

const { t } = useI18n();
const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
const canChange = computed(() => canChangeStat(props.filter));
const canHaveRule = computed(() => takesTickRule(props.filter));

const ruleText = useTickRuleText();
const rule = computed(() =>
  tickRuleOf(widget.value.tickRules, props.filter.statRef, props.item.category),
);
const ruleTitle = computed(() =>
  rule.value
    ? t("filters.rule_active", [ruleText(rule.value)])
    : t("filters.rule_menu"),
);
const ruleChoices = computed(() => {
  const { category } = props.item;
  const choices: Array<Pick<TickRule, "action" | "category">> = [
    ...(category ? [{ action: "tick" as const, category }] : []),
    { action: "tick", category: null },
    { action: "untick", category: null },
  ];
  return choices.map((choice) => ({
    rule: { ...choice, stat: props.filter.statRef },
    text: ruleText(choice),
    active:
      rule.value?.action === choice.action &&
      rule.value.category === choice.category,
  }));
});

function setRule(picked: TickRule) {
  widget.value.tickRules = addTickRule(
    widget.value.tickRules,
    picked,
    props.item.category,
  );
  props.filter.disabled = picked.action === "untick";
}

function forgetRule() {
  widget.value.tickRules = forgetTickRules(
    widget.value.tickRules,
    props.filter.statRef,
    props.item.category,
  );
}
</script>

<style lang="postcss" module>
/* 24 px to hit; the negative margins keep the line as tall and as tight as the icons */
.action {
  @apply -mx-1 -my-1.5 flex h-6 w-6 items-center justify-center text-xs leading-none;

  &:hover {
    @apply text-gray-300;
  }
}
</style>
