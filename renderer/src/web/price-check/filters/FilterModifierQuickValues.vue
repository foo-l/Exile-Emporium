<template>
  <div class="flex items-center gap-x-1">
    <button
      v-for="choice of choices"
      :key="choice.kind"
      type="button"
      class="stat-quick -my-px rounded border px-0.5 font-sans text-xs leading-none hover:text-gray-300"
      :class="
        choice.lit
          ? 'stat-quick-lit border-gray-500 text-gray-300'
          : 'border-transparent text-gray-500'
      "
      :title="
        t(choice.lit ? 'filters.quick_lit' : `filters.quick_${choice.kind}`)
      "
      :aria-pressed="choice.lit ? 'true' : undefined"
      @click="$emit('pick', choice)"
    >
      {{ choice.value }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { QuickChoice } from "./quick-rolls";

defineProps<{ choices: QuickChoice[] }>();
defineEmits<{ pick: [choice: QuickChoice] }>();

const { t } = useI18n();
</script>
