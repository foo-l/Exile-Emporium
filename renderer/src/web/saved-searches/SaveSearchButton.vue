<template>
  <div class="flex items-center gap-1">
    <span v-if="full" class="font-sans text-sm text-gray-400">{{
      t(":full", [SAVED_SEARCHES_MAX])
    }}</span>
    <button
      class="rounded bg-gray-700 px-2 hover:bg-gray-600 active:bg-gray-800"
      :class="saved ? 'text-gray-100' : 'text-gray-400 hover:text-gray-100'"
      :title="t(saved ? ':unsave' : ':save')"
      :aria-label="t(saved ? ':unsave' : ':save')"
      :aria-pressed="saved"
      @click="toggle"
    >
      <i :class="saved ? 'fas fa-star' : 'far fa-star'" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import { AppConfig } from "@/web/Config";
import type { ParsedItem } from "@/parser";
import type {
  ItemFilters,
  StatFilter,
} from "@/web/price-check/filters/interfaces";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import { maxPriceUnit, validMaxPrice } from "@/web/price-check/trade/max-price";
import type { SavedSearchesWidget } from "./widget";
import {
  SAVED_SEARCHES_MAX,
  isSaved,
  shortStats,
  toggleSaved,
  type SearchCheck,
} from "./saved-search";

const props = defineProps<{
  filters: ItemFilters;
  stats: StatFilter[];
  item: ParsedItem;
  /** what the listings on screen say, when there are any */
  firstCheck?: () => SearchCheck | null;
}>();

const { t } = useI18nNs("saved_searches");
const widget = () => AppConfig<SavedSearchesWidget>("saved-searches")!;

const request = computed(() =>
  createTradeRequest(props.filters, props.stats, props.item),
);
const saved = computed(() =>
  isSaved(widget().searches, request.value, props.filters.trade.league),
);

// "full" is about the search it was said for
const full = shallowRef(false);
watch(request, () => (full.value = false));

function toggle() {
  const check = props.firstCheck?.();
  const { maxPrice, currency, league } = props.filters.trade;
  const limit = validMaxPrice(maxPrice);
  const result = toggleSaved(widget().searches, {
    time: Date.now(),
    league,
    request: request.value,
    name: props.item.info.name,
    rarity: props.item.rarity,
    stats: [
      ...shortStats(props.stats),
      ...(limit === null
        ? []
        : [`≤ ${limit} ${t(`online_filter.unit_${maxPriceUnit(currency)}`)}`]),
    ],
    checks: check ? [check] : [],
  });
  full.value = result === "full";
  if (result !== "full") widget().searches = result;
}
</script>
