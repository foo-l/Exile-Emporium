<template>
  <ui-popover
    class="min-w-0"
    :delay="[80, null]"
    :trigger="popoverTrigger"
    :disabled="loading"
    placement="bottom-start"
    boundary="#price-window"
  >
    <template #target>
      <button
        class="mr-1 max-w-full truncate rounded px-2"
        :class="showWarning() ? 'text-orange-500' : 'text-gray-500'"
        :disabled="loading"
        :title="all.join(', ')"
      >
        <i class="fas fa-history"></i>
        {{ shown.join(", ") }}
      </button>
    </template>
    <template #content>
      <online-filter-core
        class="bg-gray-800 p-2 text-gray-400"
        :filters="filters.trade"
        :api="api"
      />
    </template>
  </ui-popover>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiRadio from "@/web/ui/UiRadio.vue";
import UiToggle from "@/web/ui/UiToggle.vue";
import UiPopover from "@/web/ui/Popover.vue";
import type { ItemFilters } from "../filters/interfaces";
import { AppConfig } from "@/web/Config";
import { useLeagues } from "@/web/background/Leagues";
import OnlineFilterCore from "./OnlineFilterCore.vue";
import { maxPriceUnit, validMaxPrice } from "./max-price";

const LISTING_TYPE_KEYS: Record<string, string> = {
  available: "Instant or Online",
  securable: "Instant",
  online: "Online",
  any: "Offline",
};

// "chaos_divine" is the default, so it has no entry
const CURRENCY_KEYS: Record<string, string> = {
  exalted: ":currency_only_exalted",
  chaos: ":currency_only_chaos",
  divine: ":currency_only_div",
  exalted_divine: ":currency_exalted_div",
};

export default defineComponent({
  components: { UiRadio, UiToggle, UiPopover, OnlineFilterCore },
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    api: {
      type: String as PropType<"trade" | "bulk">,
      required: true,
    },
    // the search is still running: shown, but a change would start another one
    loading: {
      type: Boolean,
      default: false,
    },
  },
  setup(props) {
    const leagues = useLeagues();
    const { t } = useI18nNs("online_filter");

    const listingTypeKey = (type: string, api: string) =>
      api === "bulk" && type === "onlineleague"
        ? ":in_league_toggle"
        : (LISTING_TYPE_KEYS[type] ?? "Online");

    // the words of the popover for what is chosen; the bulk search has no currency or listed time
    const parts = computed(() => {
      const { listingType, currency, listed, league, maxPrice } =
        props.filters.trade;
      const isTrade = props.api === "trade";
      const currencyKey = isTrade && currency && CURRENCY_KEYS[currency];
      return {
        type: t(listingTypeKey(listingType, props.api)),
        currency: currencyKey ? t(currencyKey) : null,
        maxPrice:
          isTrade && validMaxPrice(maxPrice) != null
            ? `≤ ${maxPrice} ${t(`:unit_${maxPriceUnit(currency)}`)}`
            : null,
        listed: isTrade && listed ? t(`:listed_${listed}`) : null,
        league: leagues.selectedId.value !== league ? league : null,
      };
    });
    const compact = (list: Array<string | null>) =>
      list.filter((part): part is string => part != null);

    return {
      t,
      popoverTrigger: computed(() =>
        AppConfig().largeControls ? "click" : undefined,
      ),
      tradeLeagues: leagues.list,
      // the button says this; the icons beside it show the currency, and the title adds the listed time
      shown: computed(() =>
        compact([parts.value.type, parts.value.maxPrice, parts.value.league]),
      ),
      all: computed(() =>
        compact([
          parts.value.type,
          parts.value.currency,
          parts.value.maxPrice,
          parts.value.listed,
          parts.value.league,
        ]),
      ),
      showWarning: () =>
        Boolean(
          (props.filters.trade.listed &&
            ["1day", "3days", "1week"].includes(props.filters.trade.listed)) ||
          (props.filters.trade.currency &&
            props.filters.trade.currency !== "chaos_divine"),
        ),
    };
  },
});
</script>
