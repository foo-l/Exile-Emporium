<template>
  <div class="flex gap-x-8 bg-gray-800 p-2 text-gray-400">
    <div class="flex flex-col gap-y-1">
      <template v-if="api === 'trade'">
        <ui-radio v-model="filters.listingType" value="available">{{
          t("Instant or Online")
        }}</ui-radio>
        <ui-radio v-model="filters.listingType" value="securable">{{
          t("Instant")
        }}</ui-radio>
        <ui-radio v-model="filters.listingType" value="online">{{
          t("Online")
        }}</ui-radio>
        <ui-radio v-model="filters.listingType" value="any">{{
          t(":offline_toggle")
        }}</ui-radio>
      </template>
      <template v-else>
        <ui-radio v-model="filters.listingType" value="onlineleague">{{
          t(":in_league_toggle")
        }}</ui-radio>
        <ui-radio v-model="filters.listingType" value="online">{{
          t("Online")
        }}</ui-radio>
        <ui-radio v-model="filters.listingType" value="any">{{
          t(":offline_toggle")
        }}</ui-radio>
      </template>
      <template v-if="api === 'trade'">
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          :value="null"
          class="mt-3"
          >{{ t(":listed_any_time") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="1day"
          >{{ t(":listed_1day") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="3days"
          >{{ t(":listed_3days") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="1week"
          >{{ t(":listed_1week") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="2weeks"
          >{{ t(":listed_2weeks") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="1month"
          >{{ t(":listed_1month") }}</ui-radio
        >
        <ui-radio
          v-model="filters.listed"
          :disabled="context === 'settings'"
          value="2months"
          >{{ t(":listed_2months") }}</ui-radio
        >
      </template>
    </div>
    <div class="flex flex-col gap-y-1">
      <ui-radio
        v-for="league of tradeLeagues"
        :key="league.id"
        v-model="filters.league"
        :value="league.id"
        :disabled="context === 'settings'"
        >{{ league.id }}</ui-radio
      >
      <template v-if="api === 'trade'">
        <ui-radio class="mt-3" v-model="currency" :value="null">{{
          t(":currency_any")
        }}</ui-radio>
        <ui-radio v-model="currency" value="exalted">{{
          t(":currency_only_exalted")
        }}</ui-radio>
        <ui-radio v-model="currency" value="chaos">{{
          t(":currency_only_chaos")
        }}</ui-radio>
        <ui-radio v-model="currency" value="divine">{{
          t(":currency_only_div")
        }}</ui-radio>
        <ui-radio v-model="currency" value="exalted_divine">{{
          t(":currency_exalted_div")
        }}</ui-radio>
        <label
          v-if="context !== 'settings'"
          class="mt-3 flex items-center gap-x-2"
          :title="maxPriceTitle"
        >
          <span class="shrink-0">{{ t(":max_price") }}</span>
          <input
            v-model="draft"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="w-16 min-w-0 rounded bg-gray-900 px-1 text-right font-sans text-gray-300"
            @keydown.enter.prevent="commit"
            @keydown.esc="draft = shown"
            @blur="commit"
          />
          <span class="shrink-0 font-sans">{{ t(`:unit_${unit}`) }}</span>
        </label>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import type { ItemFilters } from "../filters/interfaces";
import { useLeagues } from "@/web/background/Leagues";

import UiRadio from "@/web/ui/UiRadio.vue";
import { usePoeninja } from "@/web/background/Prices";
import { maxPriceUnit, setCurrency, setMaxPrice } from "./max-price";

export default defineComponent({
  components: {
    UiRadio,
  },
  props: {
    filters: {
      type: Object as PropType<ItemFilters["trade"]>,
      required: true,
    },
    api: {
      type: String as PropType<"trade" | "bulk">,
      required: true,
    },
    context: {
      type: String as PropType<"price-check" | "settings">,
      default: "price-check",
    },
  },
  setup(props) {
    const { list: tradeLeagues } = useLeagues();
    const { t } = useI18nNs("online_filter");

    // typing only fills the draft: each change of the filters searches again
    const shown = computed(() => String(props.filters.maxPrice ?? ""));
    const draft = ref(shown.value);
    watch(shown, (value) => (draft.value = value));
    const commit = () => {
      // props.filters is the filter object of this item, changed in place like its other fields
      if (draft.value !== shown.value) setMaxPrice(props.filters, draft.value);
      draft.value = shown.value;
    };

    const { divineRates } = usePoeninja();
    const currency = computed({
      get: () => props.filters.currency,
      set: (value) => setCurrency(props.filters, value, divineRates.value),
    });

    const unit = computed(() => maxPriceUnit(props.filters.currency));
    const maxPriceTitle = computed(() =>
      unit.value === "ex" && props.filters.currency !== "exalted"
        ? t(":max_price_title_ex")
        : undefined,
    );

    return {
      tradeLeagues,
      t,
      currency,
      draft,
      shown,
      commit,
      unit,
      maxPriceTitle,
    };
  },
});
</script>
