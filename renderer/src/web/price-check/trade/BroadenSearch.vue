<template>
  <div class="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 pl-2">
    <div class="flex items-center gap-x-1" role="group" :aria-label="label">
      <span class="mr-1 text-gray-500">{{ label }}</span>
      <button
        v-for="{ percent, text, title } of choices"
        :key="percent"
        class="btn px-2"
        :style="{
          background: percent === current.percent ? undefined : 'transparent',
        }"
        :title="title"
        :aria-pressed="percent === current.percent"
        :disabled="loading"
        @click="emit('broaden', percent)"
      >
        {{ text }}
      </button>
    </div>
    <span v-if="current.percent" class="text-xs text-gray-400" role="status">{{
      loosened
    }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import { BROADEN_PERCENTS, type Broadening } from "../filters/broaden";

const props = defineProps<{ current: Broadening; loading: boolean }>();
const emit = defineEmits<{ broaden: [percent: number] }>();

const { t } = useI18nNs("trade_result");

const LOOSER_TEXT = { 10: "−10 %", 20: "−20 %" } as const;

const label = computed(() => t(":broaden"));
const choices = computed(() => [
  { percent: 0, text: t(":broaden_exact"), title: t(":broaden_exact_title") },
  ...BROADEN_PERCENTS.map((percent) => ({
    percent,
    text: LOOSER_TEXT[percent],
    title: t(":broaden_title", [percent]),
  })),
]);
const loosened = computed(() => {
  const { percent, mins, maxs } = props.current;
  return [
    mins && t(":broadened_min", [percent, mins], mins),
    maxs && t(":broadened_max", [percent, maxs], maxs),
  ]
    .filter(Boolean)
    .join(" · ");
});
</script>
