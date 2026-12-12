<template>
  <Widget
    :config="config"
    :removable="false"
    :inline-edit="false"
    move-handles="top-bottom"
  >
    <div class="widget-default-style flex min-w-48 flex-col gap-1 p-2">
      <div class="text-center leading-4 text-gray-500">
        {{ t("currency_rates.name") }}
      </div>
      <template v-if="rows.length">
        <div
          v-for="row in rows"
          :key="`${row.from}-${row.to}`"
          class="flex items-center justify-center gap-2 whitespace-nowrap tabular-nums text-gray-100"
        >
          <img
            :src="currency(row.from).icon"
            :alt="currency(row.from).text"
            :title="currency(row.from).text"
            class="h-6 w-6 object-contain"
          />
          <span class="min-w-16 text-center">1 : {{ row.amount }}</span>
          <img
            :src="currency(row.to).icon"
            :alt="currency(row.to).text"
            :title="currency(row.to).text"
            class="h-6 w-6 object-contain"
          />
        </div>
        <div class="text-center text-sm leading-4 text-gray-500">
          <div class="truncate">{{ league }}</div>
          <div>{{ t("currency_rates.updated", [updatedAt]) }}</div>
        </div>
      </template>
      <div v-else class="text-center text-sm leading-4 text-gray-500">
        {{ stateText }}
      </div>
    </div>
  </Widget>
</template>

<script lang="ts">
import { computed, defineComponent, PropType } from "vue";
import { useI18n } from "vue-i18n";
import { DateTime } from "luxon";
import Widget from "../overlay/Widget.vue";
import { WidgetSpec } from "../overlay/interfaces";
import { CurrencyRatesWidget } from "./widget";
import { rateRows, RateCurrency } from "./rows";
import {
  DivCurrency,
  getAvailableCoreCurrencies,
  usePoeninja,
} from "../background/Prices";
import { useLeagues } from "../background/Leagues";
import { ITEM_BY_REF } from "@/assets/data";
import { luxonLocale } from "../luxon-locale";

const CURRENCIES = [DivCurrency, ...getAvailableCoreCurrencies()];

export default defineComponent({
  widget: {
    type: "currency-rates",
    instances: "single",
    trNameKey: "currency_rates.name",
    initInstance: (): CurrencyRatesWidget => {
      return {
        wmId: 0,
        wmType: "currency-rates",
        wmTitle: "{icon=fa-exchange-alt}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: [],
        anchor: {
          pos: "tl",
          x: 1,
          y: 50,
        },
      };
    },
  } satisfies WidgetSpec,
  components: { Widget },
  props: {
    config: {
      type: Object as PropType<CurrencyRatesWidget>,
      required: true,
    },
  },
  setup() {
    const { t, locale } = useI18n();
    // only reads: this widget never loads prices or starts a timer
    const { divineRates, lastUpdateTime, initialLoading } = usePoeninja();
    const leagues = useLeagues();

    const rows = computed(() => rateRows(divineRates.value));
    // a league without prices is no error, so the state is only said
    const stateText = computed(() =>
      initialLoading() || !leagues.selectedId.value
        ? t("currency_rates.loading")
        : t("no_price_data"),
    );

    return {
      t,
      rows,
      stateText,
      league: computed(() => leagues.selectedId.value),
      updatedAt: computed(() =>
        // in the app's language, as the listing times are
        DateTime.fromMillis(lastUpdateTime.value)
          .setLocale(luxonLocale(locale.value))
          .toLocaleString(DateTime.TIME_SIMPLE),
      ),
      // the name is the game's, in the language of the app
      currency(id: RateCurrency) {
        const { ref, text, icon } = CURRENCIES.find((c) => c.id === id)!;
        return { icon, text: ITEM_BY_REF("ITEM", ref)?.[0].name ?? text };
      },
    };
  },
});
</script>
