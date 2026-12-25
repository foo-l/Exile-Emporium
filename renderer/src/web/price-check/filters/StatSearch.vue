<template>
  <div class="min-w-0 flex-1">
    <input
      ref="inputEl"
      v-model="query"
      type="text"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="query.trim() !== ''"
      :aria-label="label"
      :placeholder="t('filters.stat_search_placeholder')"
      class="w-full rounded border border-gray-600 bg-gray-900 px-1 text-gray-200"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="pick(results[active])"
      @keydown.esc.stop.prevent="$emit('cancel')"
      @blur="$emit('cancel')"
    />
    <!-- in the flow, not floating: the window's scroll area would cut a floating list -->
    <!-- mousedown is prevented so a click or a drag of the scrollbar keeps the focus -->
    <ul
      v-if="query.trim()"
      ref="listEl"
      role="listbox"
      :aria-label="label"
      class="mt-px max-h-40 overflow-y-auto rounded border border-gray-600 bg-gray-900"
      @mousedown.prevent
    >
      <li
        v-for="(choice, idx) of results"
        :key="choice.tradeId[0]"
        role="option"
        :aria-selected="idx === active"
        class="flex cursor-pointer items-baseline gap-x-2 px-1 py-0.5"
        :class="{ 'bg-gray-700': idx === active }"
        @mousemove="active = idx"
        @click="pick(choice)"
      >
        <span class="min-w-0 flex-1 truncate">{{ choice.text }}</span>
        <span class="text-xs text-gray-500">{{
          t(`filters.tag_${choice.type.replace("-", "_")}`)
        }}</span>
      </li>
      <li v-if="!results.length" class="px-1 py-0.5 text-gray-500">
        {{ t("filters.stat_search_none") }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { searchStats, STAT_KINDS, type StatChoice } from "./stat-search";

const props = defineProps<{
  // the trade ids the list already has: they are not offered again
  taken: ReadonlySet<string>;
  label: string;
  // the kind listed first: the kind of the row that changes
  first?: string;
}>();
const emit = defineEmits<{
  pick: [choice: StatChoice];
  cancel: [];
}>();

const { t } = useI18n();
const inputEl = ref<HTMLInputElement | null>(null);
const listEl = ref<HTMLElement | null>(null);
const query = ref("");
const active = ref(0);
const labels = computed(() =>
  Object.fromEntries(
    STAT_KINDS.map((type) => [type, t(`filters.tag_${type}`)]),
  ),
);
const results = computed(() =>
  searchStats(query.value, {
    taken: props.taken,
    first: props.first,
    labels: labels.value,
  }),
);

onMounted(() => inputEl.value?.focus());
watch(query, () => {
  active.value = 0;
});

function move(step: number) {
  if (!results.value.length) return;
  active.value =
    (active.value + step + results.value.length) % results.value.length;
  nextTick(() =>
    listEl.value?.children[active.value]?.scrollIntoView({ block: "nearest" }),
  );
}

function pick(choice: StatChoice | undefined) {
  if (choice) emit("pick", choice);
}
</script>
