<template>
  <div v-if="worn.length || canKeep || isWorn" class="mb-2 shrink-0">
    <div class="flex justify-end">
      <button
        v-if="canKeep || isWorn"
        class="btn"
        :disabled="isWorn"
        :title="t(':keep_title')"
        @click="$emit('keep')"
      >
        <i v-if="isWorn" class="fas fa-check" />
        {{ t(isWorn ? ":kept" : ":keep") }}
      </button>
    </div>
    <div
      v-if="comparisons.length"
      class="mt-1 max-h-40 overflow-y-auto rounded bg-gray-900 px-2 py-1"
    >
      <section
        v-for="(comparison, idx) of comparisons"
        :key="idx"
        :aria-label="t(':against', [comparison.name])"
      >
        <div class="text-gray-500">
          {{ t(":against", [comparison.name]) }}
        </div>
        <div v-if="!comparison.rows">{{ t(":unreadable") }}</div>
        <div v-else-if="!comparison.rows.length">{{ t(":same") }}</div>
        <div
          v-for="(row, rowIdx) of comparison.rows"
          :key="rowIdx"
          class="flex items-baseline justify-between gap-x-2"
        >
          <span
            :class="{
              'text-green-400': row.better === true,
              'text-red-400': row.better === false,
            }"
            >{{ row.text }}</span
          >
          <span v-if="row.only" class="shrink-0 text-xs text-gray-500">{{
            t(row.only === "checked" ? ":gained" : ":lost")
          }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import type { ParsedItem } from "@/parser";
import { compareWorn, differenceText } from "./compare-worn";

const props = defineProps<{
  item: ParsedItem;
  /** The kept items of the item's slot; `item` is null when the text cannot be read. */
  worn: Array<{ name: string; item: ParsedItem | null }>;
  isWorn: boolean;
  canKeep: boolean;
}>();

defineEmits<{ keep: [] }>();

const { t } = useI18nNs("worn_item");

const comparisons = computed(() =>
  props.worn.map(({ name, item }) => ({
    name,
    rows:
      item &&
      compareWorn(props.item, item).map((diff) => ({
        ...diff,
        text: differenceText(
          diff.property ? t(diff.text, ["#"]) : diff.text,
          diff.delta,
        ),
      })),
  })),
);
</script>
