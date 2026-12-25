<template>
  <div class="min-w-0 flex-1">
    <input
      ref="inputEl"
      v-model="query"
      type="text"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="results.length > 0"
      :aria-controls="listId"
      :aria-activedescendant="
        results.length ? `${listId}-${active}` : undefined
      "
      :aria-label="label"
      :placeholder="t('filters.stat_search_placeholder')"
      class="w-full rounded border border-gray-600 bg-gray-900 px-1 text-gray-200"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter.prevent="pickActive"
      @keydown.esc.stop.prevent="$emit('cancel', true)"
      @blur="$emit('cancel', false)"
    />
    <!-- in the flow, not floating: the window's scroll area would cut a floating list -->
    <!-- mousedown is prevented so a click or a drag of the scrollbar keeps the focus -->
    <ul
      v-if="results.length"
      :id="listId"
      ref="listEl"
      role="listbox"
      :aria-label="label"
      class="mt-px max-h-40 overflow-y-auto rounded border border-gray-600 bg-gray-900"
      @mousedown.prevent
    >
      <li
        v-for="(choice, idx) of results"
        :id="`${listId}-${idx}`"
        :key="choice.tradeId[0]"
        role="option"
        :aria-selected="idx === active"
        class="flex cursor-pointer items-baseline gap-x-2 px-1 py-0.5"
        :class="{ 'bg-gray-700': idx === active }"
        @mousemove="active = idx"
        @click="$emit('pick', choice)"
      >
        <span class="min-w-0 flex-1 truncate">{{ choice.text }}</span>
        <span class="text-xs text-gray-500"
          >{{ choice.local ? `${t("filters.stat_local")} ` : ""
          }}{{ t(`filters.tag_${choice.type.replace("-", "_")}`) }}</span
        >
      </li>
    </ul>
    <div
      v-else-if="query.trim()"
      role="status"
      class="mt-px px-1 py-0.5 text-gray-500"
    >
      {{ t("filters.stat_search_none") }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from "vue";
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
  // byKey: Escape, so the focus goes back to the button that opened the search
  cancel: [byKey: boolean];
}>();

const { t } = useI18n();
const listId = useId();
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
  // the list opens below the field: bring it out from behind the pinned Search row
  nextTick(() => listEl.value?.scrollIntoView({ block: "nearest" }));
});

function move(step: number) {
  if (!results.value.length) return;
  active.value =
    (active.value + step + results.value.length) % results.value.length;
  nextTick(() =>
    listEl.value?.children[active.value]?.scrollIntoView({ block: "nearest" }),
  );
}

function pickActive(e: KeyboardEvent) {
  // this Enter ends the composition of Chinese, Japanese or Korean text: the list is not of that text yet
  if (e.isComposing) return;
  const choice = results.value[active.value];
  if (choice) emit("pick", choice);
}
</script>
