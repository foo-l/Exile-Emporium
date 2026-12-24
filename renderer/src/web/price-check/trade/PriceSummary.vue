<template>
  <span class="flex min-w-0 items-center gap-x-2 whitespace-nowrap text-xs">
    <span class="truncate" :title="`${text}. ${t(':range_title')}`">{{
      text
    }}</span>
    <span
      v-if="sellers < FEW_SELLERS"
      class="shrink-0 rounded bg-gray-700 px-1 text-gray-300"
      :title="t(':few_listings_title', [FEW_SELLERS])"
      >{{ t(":few_listings") }}</span
    >
    <button
      v-if="note"
      class="shrink-0 px-1 hover:text-gray-300"
      :title="copyTitle"
      :aria-label="copyTitle"
      @click="copy(note)"
    >
      <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" />
    </button>
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import { useCopyFeedback } from "@/web/settings/copy-feedback";
import { FEW_SELLERS } from "./listing-summary";

const props = defineProps<{
  range: string;
  sellers: number;
  /** the text for the stash note; none when the price cannot be written */
  note?: string;
}>();

const { t } = useI18nNs("trade_result");
const { copied, copy } = useCopyFeedback();

const text = computed(
  () => `${props.range} · ${t(":seller_count", [props.sellers])}`,
);
const copyTitle = computed(() =>
  copied.value ? t(":copied") : t(":copy_note", [props.note]),
);
</script>
