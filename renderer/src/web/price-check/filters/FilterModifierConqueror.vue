<template>
  <div class="flex gap-x-1" role="group" :aria-label="t('filters.conqueror')">
    <button
      v-for="option of options"
      :key="option.text"
      type="button"
      class="rounded border bg-gray-900 px-2 leading-tight"
      :class="option.selected ? 'border-gray-500' : 'border-transparent'"
      :aria-pressed="option.selected"
      :title="option.title"
      @click="search(option.tradeId)"
    >
      {{ option.text }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { StatFilter } from "./interfaces";
import { anyConqueror, conquerorOf } from "../timeless-jewel/timeless";

const props = defineProps<{ filter: StatFilter }>();
const { t } = useI18n();

// the number of a Timeless Jewel, under any name or only under its own
const options = computed(() => {
  const own = conquerorOf(props.filter.statRef)!;
  const any = anyConqueror(props.filter.tradeId[0], props.filter.statRef);
  const only = any.filter((id) => id.endsWith(`|${own.option}`));
  const isAny = props.filter.tradeId.length > 1;
  return [
    {
      text: t("filters.conqueror_any"),
      title: t("filters.conqueror_any_title"),
      tradeId: any,
      selected: isAny,
    },
    {
      text: own.name,
      title: t("filters.conqueror_own_title", [own.keystone]),
      tradeId: only,
      selected: !isAny,
    },
  ];
});

function search(tradeId: string[]) {
  props.filter.tradeId = tradeId;
  props.filter.disabled = false;
}
</script>
