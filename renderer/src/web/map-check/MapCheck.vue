<template>
  <div
    class="border-4 border-gray-900 bg-gray-800 text-gray-200"
    style="min-width: 20rem; max-width: min(100vw - var(--game-panel), 30rem)"
  >
    <div class="flex items-baseline gap-2 bg-gray-900 px-8 py-1">
      <div class="flex-1 text-center">{{ mapName }}</div>
      <div class="ml-8 text-gray-400">{{ t("map_check.profile") }}</div>
      <div class="flex gap-0.5">
        <button
          v-for="profile in profiles"
          :key="profile.text"
          @click="profile.select"
          :class="{ 'border border-gray-600': profile.active }"
          class="w-6 bg-gray-800"
        >
          {{ profile.text }}
        </button>
      </div>
    </div>
    <div v-if="mapStats.length || totals.length" class="px-8 pt-2">
      <template v-if="mapStats.length">
        <div class="flex h-1 bg-gray-700">
          <div
            v-for="mark in summary"
            :key="mark.id"
            :class="mark.bar"
            :style="{ flexGrow: mark.count }"
          />
        </div>
        <div class="flex w-0 min-w-full flex-wrap gap-x-4 pt-1">
          <div
            v-for="mark in summary"
            :key="mark.id"
            class="flex items-center gap-1"
          >
            <span class="h-2 w-2" :class="mark.bar" />
            {{ t(mark.name) }}: {{ mark.count }}
          </div>
        </div>
      </template>
      <div
        v-if="totals.length"
        class="flex w-0 min-w-full flex-wrap gap-x-4 pt-1 text-gray-400"
      >
        <span v-for="total in totals" :key="total.key">{{
          t(total.key, [total.value])
        }}</span>
      </div>
    </div>
    <FullscreenImage v-if="image" :src="image" style="height: auto" />
    <div v-if="!mapStats.length" class="px-8 py-2">
      {{ t("map_check.no_mods") }}
    </div>
    <div v-else class="flex flex-col py-2">
      <div class="px-8 pb-1 text-gray-400">
        {{ t("map_check.mod_count", [mapStats.length]) }}
      </div>
      <div
        v-if="!hasMark(config)"
        class="w-0 min-w-full px-8 pb-1 text-gray-500"
      >
        {{ t("map_check.mark_hint") }}
      </div>
      <MapStatButton
        v-for="stat in mapStats"
        :key="stat.matcher + stat.type"
        :stat="stat"
        :config="config"
      />
      <div
        v-for="stat of item.unknownModifiers"
        :key="stat.type + '/' + stat.text"
        class="px-8 py-1"
      >
        <span class="text-orange-400"
          >{{ t("Not recognized modifier") }} &mdash;</span
        >
        {{ stat.text }}
      </div>
    </div>
    <div v-if="hasOutdatedTranslation" class="bg-gray-700 px-8 py-2">
      {{ t("map_check.has_outdated") }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { ItemRarity, ParsedItem } from "@/parser";
import { prepareMapStats, type PreparedStat } from "./prepare-map-stats";
import { countMarks, mapTotals, sortByMark, MARKS, type Mark } from "./summary";
import { type MapCheckConfig, hasMark, isOutdated } from "./common.js";

import MapStatButton from "./MapStatButton.vue";
import FullscreenImage from "@/web/ui/FullscreenImage.vue";

const props = defineProps<{
  item: ParsedItem;
  config: MapCheckConfig;
}>();

const { t } = useI18n();

const hasOutdatedTranslation = computed<boolean>(() => {
  const { profile } = props.config;
  return props.config.selectedStats.some((entry) => isOutdated(profile, entry));
});

const mapName = computed(() => props.item.info.name);

const image = computed(() =>
  props.item.rarity === ItemRarity.Unique && props.item.isUnidentified
    ? undefined
    : props.item.info.map?.screenshot,
);

// ordered once per item and profile: a click must not move the line under the pointer
const mapStats = shallowRef<PreparedStat[]>([]);
watch(
  [() => props.item, () => props.config.profile],
  () => {
    mapStats.value = sortByMark(prepareMapStats(props.item), props.config);
  },
  { immediate: true },
);

const MARK_STYLES: Record<Mark, { name: string; bar: string }> = {
  d: { name: "map_check.decision_d", bar: "bg-red-700" },
  w: { name: "map_check.decision_w", bar: "bg-orange-600" },
  g: { name: "map_check.decision_g", bar: "bg-green-700" },
  none: { name: "map_check.unmarked", bar: "bg-gray-600" },
};

const summary = computed(() => {
  const counts = countMarks(mapStats.value, props.config);
  return MARKS.map((id) => ({ id, count: counts[id], ...MARK_STYLES[id] }));
});

const totals = computed(() => mapTotals(props.item));

const profiles = computed(() => {
  const ROMAN_NUMERALS = ["I", "II", "III"];
  return ROMAN_NUMERALS.map((text, i) => ({
    text,
    active: props.config.profile === i + 1,
    select: () => {
      props.config.profile = i + 1;
    },
  }));
});
</script>
