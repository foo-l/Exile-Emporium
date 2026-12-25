<template>
  <section
    v-if="enabled && (error || match)"
    class="mb-2 shrink-0"
    :aria-label="t(':label')"
  >
    <div v-if="error" class="text-orange-300">{{ t(`:${error}`) }}</div>
    <div v-else-if="!filter?.blocks.length" class="text-orange-300">
      {{ t(":no_rules") }}
    </div>
    <template v-else-if="match">
      <button
        v-if="match.rule"
        class="text-left underline"
        :aria-expanded="opened === match.rule"
        @click="toggle(match.rule)"
      >
        {{
          t(match.rule.kind === "Hide" ? ":hidden" : ":shown", [
            match.rule.line,
          ])
        }}
      </button>
      <div v-else>{{ t(match.maybe.length ? ":unsure" : ":none") }}</div>
      <div v-if="match.maybe.length" class="text-orange-300">
        {{
          t(match.rule && !match.rule.continues ? ":maybe" : ":maybe_unsure")
        }}
        <template v-for="{ block, unchecked } of listed" :key="block.line">
          <button
            class="mr-2 underline"
            :title="t(':maybe_title', [unchecked.join(', ')])"
            :aria-expanded="opened === block"
            @click="toggle(block)"
          >
            {{ t(":maybe_line", [block.line, unchecked.join(", ")]) }}
          </button>
        </template>
        <span v-if="match.maybe.length > listed.length">{{
          t(":more", [match.maybe.length - listed.length])
        }}</span>
      </div>
      <pre
        v-if="opened"
        class="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-gray-900 px-2 py-1"
        >{{ opened.text }}</pre>
      <div v-if="filter.skipped.length" class="text-gray-500">
        {{ t(":skipped", [filter.skipped.slice(0, LISTED).join(", ")]) }}
        <span v-if="filter.skipped.length > LISTED">{{
          t(":more", [filter.skipped.length - LISTED])
        }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import { AppConfig } from "@/web/Config";
import type { ParsedItem } from "@/parser";
import { useLootFilter } from "./loot-filter";
import { matchFilter, type FilterMatch } from "./match-filter";
import type { FilterBlock } from "./parse-filter";

const LISTED = 5;

const props = defineProps<{ item: ParsedItem }>();

const { t } = useI18nNs("loot_filter");
const { error, filter } = useLootFilter();

const enabled = computed(() => Boolean(AppConfig().lootFilterPath));
const match = shallowRef<FilterMatch | null>(null);
const opened = shallowRef<FilterBlock | null>(null);

// Not a computed: the item editor changes the item in place, and the filter
// is about the item as it was copied.
watch(
  [() => props.item, filter],
  ([item, filter]) => {
    match.value = filter && matchFilter(filter.blocks, item);
    opened.value = null;
  },
  { immediate: true },
);

const listed = computed(() => match.value?.maybe.slice(0, LISTED) ?? []);

function toggle(block: FilterBlock) {
  opened.value = opened.value === block ? null : block;
}
</script>
