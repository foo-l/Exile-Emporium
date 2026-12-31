<template>
  <div v-if="!useBulk" class="flex flex-col items-end gap-2">
    <div
      v-if="showNotice"
      class="w-full rounded border border-gray-600 bg-gray-700 p-2"
    >
      <p>{{ t(":bulk_needs_login") }}</p>
      <p>{{ t(":bulk_needs_login_how") }}</p>
    </div>
    <div v-else class="w-full text-gray-500">
      {{ t(":bulk_needs_login") }}
    </div>
    <trade-links :get-link="makeTradeLink" />
  </div>
  <div v-else-if="!error" class="layout-column min-h-52" style="height: auto">
    <!-- @TODO: fix "Matched" text jumping (min-height: 22px) -->
    <div
      class="mb-2 flex items-baseline justify-between pl-2"
      style="min-height: 1.375rem"
    >
      <div class="flex min-w-0 items-center text-gray-500">
        <span class="mr-1">{{ t(":matched") }}</span>
        <span v-if="!result" class="text-gray-600">...</span>
        <div v-else class="flex items-center">
          <button
            v-for="{ key, icon, name } of CURRENCIES"
            :key="key"
            class="btn mr-1 flex items-center"
            :style="{
              background: selectedCurr !== key ? 'transparent' : undefined,
            }"
            :title="currencyTitle(key)"
            :aria-label="`${t(name)}: ${result[key].listed.value?.total ?? '?'}`"
            :aria-pressed="selectedCurr === key"
            @click="pickCurrency(key)"
          >
            <img :src="icon" class="trade-bulk-currency-icon" />
            <span>{{ result[key].listed.value?.total ?? "?" }}</span>
          </button>
        </div>
        <span class="ml-1 min-w-0"
          ><online-filter :filters="filters" api="bulk" :loading="!result"
        /></span>
      </div>
      <trade-links v-if="result" class="shrink-0" :get-link="makeTradeLink" />
    </div>
    <div
      class="mb-1 flex items-center gap-x-2 pl-2 text-gray-500"
      style="min-height: 1.375rem"
    >
      <span
        v-if="unitPrice"
        class="flex min-w-0 items-center whitespace-nowrap"
        :title="t(':median_title', [unitPrice.count])"
      >
        <!-- a long name is cut, never wrapped: a second row would push the table down -->
        <span class="truncate">{{ "1 \u00d7 " + item.info.name }}</span>
        <span>{{ "\u00a0= " + unitPrice.price }}</span>
        <img
          :src="currencyIcon"
          class="trade-bulk-currency-icon shrink-0"
          style="margin-left: 0.25rem"
        />
        <span v-if="unitPriceElsewhere" class="ml-1 font-sans text-xs">{{
          unitPriceElsewhere
        }}</span>
      </span>
      <price-summary
        v-if="unitPrice"
        :key="priceNote"
        :range="unitRange"
        :sellers="unitPrice.sellers"
        :note="priceNote"
      />
    </div>
    <div class="layout-column overflow-y-auto overflow-x-hidden">
      <table class="table-stripped w-full">
        <thead>
          <tr class="text-left">
            <th class="trade-table-heading">
              <div class="px-2">{{ t(":price") }}</div>
            </th>
            <th class="trade-table-heading">
              <div
                class="flex pl-1 pr-2 text-xs"
                style="line-height: 1.3125rem"
              >
                <span class="-ml-px mr-px inline-block w-8 text-right">{{
                  selectedCurr === "xchgExalted"
                    ? "exalt"
                    : selectedCurr === "xchgChaos"
                      ? "chaos"
                      : "div"
                }}</span><span>{{ "\u2009" }}/{{ "\u2009" }}</span
                ><span class="inline-block w-8">{{ t(":bulk") }}</span>
              </div>
            </th>
            <th class="trade-table-heading">
              <div class="px-1">{{ t(":stock") }}</div>
            </th>
            <th class="trade-table-heading">
              <div class="px-1">{{ t(":fulfill") }}</div>
            </th>
            <th class="trade-table-heading" :class="{ 'w-full': !showSeller }">
              <div class="pl-4 pr-2" :title="statusLegend">
                <span class="ml-1" style="padding-left: 0.375rem">{{
                  t(":listed")
                }}</span>
              </div>
            </th>
            <th v-if="showSeller" class="trade-table-heading w-full">
              <div class="px-2">{{ t(":seller") }}</div>
            </th>
          </tr>
        </thead>
        <tbody style="overflow: scroll">
          <template v-for="(result, idx) in selectedResults">
            <tr v-if="!result" :key="idx">
              <td colspan="100" class="text-transparent">***</td>
            </tr>
            <tr v-else :key="result.id">
              <td class="px-2">
                {{
                  Number((result.exchangeAmount / result.itemAmount).toFixed(4))
                }}
              </td>
              <td class="whitespace-nowrap pl-1">
                <span class="inline-block w-8 text-right">{{
                  result.exchangeAmount
                }}</span><span>{{ "\u2009" }}/{{ "\u2009" }}</span
                ><span class="inline-block w-8">{{ result.itemAmount }}</span>
              </td>
              <td class="px-1 text-right">{{ result.stock }}</td>
              <td class="px-1 text-right">
                <i
                  v-if="result.stock < result.itemAmount"
                  class="fas fa-exclamation-triangle mr-1 text-gray-500"
                ></i
                >{{ Math.floor(result.stock / result.itemAmount) }}
              </td>
              <td class="whitespace-nowrap pl-4 pr-2">
                <div
                  class="inline-flex items-center"
                  :title="t(`:status_${result.accountStatus}`)"
                >
                  <div
                    class="account-status"
                    :class="result.accountStatus"
                  ></div>
                  <div class="ml-1 font-sans text-xs">
                    {{ result.relativeDate }}
                  </div>
                </div>
                <span
                  v-if="!showSeller && result.isMine"
                  class="ml-1 rounded bg-gray-400 px-1 text-gray-800"
                  >{{ t("You") }}</span
                >
              </td>
              <td v-if="showSeller" class="whitespace-nowrap px-2">
                <span
                  v-if="result.isMine"
                  class="rounded bg-gray-400 px-1 text-gray-800"
                  >{{ t("You") }}</span
                >
                <span v-else class="font-sans text-xs">{{
                  showSeller === "ign" ? result.ign : result.accountName
                }}</span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
  <rate-limit-wait-box
    v-else-if="rateLimitWait"
    class="mb-4"
    :wait="rateLimitWait"
    @retry="execSearch"
    @open-browser="openTradeLink"
  />
  <ui-error-box class="mb-4" v-else>
    <template #name>{{ t(":error") }}</template>
    <trade-site-error-text v-if="siteError" :error="siteError" />
    <p v-else>{{ error }}</p>
    <template #actions>
      <button class="btn" @click="execSearch">{{ t("Retry") }}</button>
      <button class="btn" @click="openTradeLink">
        {{ t("Open in browser") }}
      </button>
    </template>
  </ui-error-box>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  computed,
  watch,
  shallowRef,
  inject,
} from "vue";
import { useI18nNs } from "@/web/i18n";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import TradeSiteErrorText from "./TradeSiteErrorText.vue";
import { createTradeRequest } from "./pathofexile-bulk";
import { getTradeEndpoint } from "./common";
import { AppConfig } from "@/web/Config";
import { ItemFilters } from "../filters/interfaces";
import { ParsedItem } from "@/parser";
import { PriceCheckWidget } from "@/web/overlay/interfaces";
import OnlineFilter from "./OnlineFilter.vue";
import TradeLinks from "./TradeLinks.vue";
import RateLimitWaitBox from "./RateLimitWaitBox.vue";
import { Host } from "@/web/background/IPC";
import { bulkCurrencies, useBulkApi, type BulkCurrencyKey } from "./bulk-api";
import PriceSummary from "./PriceSummary.vue";
import { asFraction, medianUnitPrice } from "./bulk-unit-price";
import { priceRange } from "./listing-summary";
import { useOtherPrices } from "./price-units";

const CURRENCIES: Array<{
  key: BulkCurrencyKey;
  tag: string;
  icon: string;
  name: string;
}> = [
  {
    key: "xchgExalted",
    tag: "exalted",
    icon: "/images/exa.png",
    name: "online_filter.currency_only_exalted",
  },
  {
    key: "xchgChaos",
    tag: "chaos",
    icon: "/images/chaos.png",
    name: "online_filter.currency_only_chaos",
  },
  {
    key: "xchgStable",
    tag: "divine",
    icon: "/images/divine.png",
    name: "online_filter.currency_only_div",
  },
];

const currencyOf = (key: BulkCurrencyKey) =>
  CURRENCIES.find((currency) => currency.key === key)!;

export default defineComponent({
  components: {
    OnlineFilter,
    PriceSummary,
    RateLimitWaitBox,
    TradeLinks,
    TradeSiteErrorText,
    UiErrorBox,
  },
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    // how to turn the listings on; the parent counts these, once per item
    showNotice: {
      type: Boolean,
      default: false,
    },
    // the player's choice; the parent holds it, because a new search mounts this again
    picked: {
      type: String as PropType<BulkCurrencyKey | null>,
      default: null,
    },
  },
  emits: ["update:picked"],
  setup(props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const { error, rateLimitWait, siteError, result, search } = useBulkApi();

    const showBrowser = inject<(url: string) => void>("builtin-browser")!;

    const useExalts = computed(() => widget.value.coreCurrency === "exalted");

    const selectedCurr = shallowRef<BulkCurrencyKey>(
      // only does this check on first load, otherwise will use last used currency
      widget.value.coreCurrency === "exalted" ? "xchgExalted" : "xchgChaos",
    );

    const useBulk = computed(() => widget.value.bulkApi);

    const selectedResults = computed(() => {
      const arr = Array(8);
      if (!result.value) return arr;

      const listed = result.value[selectedCurr.value].listedLazy.value;
      arr.splice(0, listed.length, ...listed);
      return arr;
    });

    function pickCurrency(key: BulkCurrencyKey) {
      ctx.emit("update:picked", key);
      selectedCurr.value = key;
    }

    watch(result, () => {
      if (props.picked) {
        selectedCurr.value = props.picked;
        return;
      }
      // TODO: If we start having more than just ex & c, this is not scalable
      const stableTotal = result.value?.xchgStable.listed.value?.total;
      const exaltedTotal = result.value?.xchgExalted.listed.value?.total;
      const chaosTotal = result.value?.xchgChaos.listed.value?.total;

      if (stableTotal == null) {
        selectedCurr.value = useExalts.value ? "xchgExalted" : "xchgChaos";
      } else if (exaltedTotal == null) {
        selectedCurr.value = "xchgStable";
      } else if (chaosTotal == null) {
        selectedCurr.value = "xchgStable";
      } else {
        if (useExalts.value) {
          selectedCurr.value =
            stableTotal > exaltedTotal ? "xchgStable" : "xchgExalted";
        } else {
          selectedCurr.value =
            stableTotal > chaosTotal ? "xchgStable" : "xchgChaos";
        }
      }
    });

    const unitPrice = computed(() => medianUnitPrice(selectedResults.value));
    const unitRange = computed(() => {
      if (!unitPrice.value) return "";
      const priceCurrency = currencyOf(selectedCurr.value).tag;
      const { low, high } = unitPrice.value;
      return priceRange(
        { priceAmount: low, priceCurrency },
        { priceAmount: high, priceCurrency },
        priceCurrency,
      );
    });
    const priceNote = computed(() => {
      const amount = unitPrice.value && asFraction(unitPrice.value.exact);
      return amount
        ? `~b/o ${amount} ${currencyOf(selectedCurr.value).tag}`
        : undefined;
    });
    const currencyIcon = computed(() => currencyOf(selectedCurr.value).icon);
    const inOtherCurrencies = useOtherPrices();
    const unitPriceElsewhere = computed(
      () =>
        unitPrice.value &&
        inOtherCurrencies(
          unitPrice.value.price,
          currencyOf(selectedCurr.value).tag,
        ),
    );

    // what one unit costs when it is paid in this currency, to compare the three
    function currencyTitle(key: BulkCurrencyKey) {
      const { name, tag } = currencyOf(key);
      // `listed` and not `listedLazy`: reading that one sends a request
      const unit = medianUnitPrice(
        result.value?.[key].listed.value?.listed ?? [],
      );
      if (!unit) return t(name);
      return [`${t(name)}: ${unit.price}`, inOtherCurrencies(unit.price, tag)]
        .filter(Boolean)
        .join(" ");
    }

    function makeTradeLink(_have?: string[]) {
      const have =
        _have ??
        // no currency is picked while there are no listings
        (useBulk.value
          ? [currencyOf(selectedCurr.value).tag]
          : bulkCurrencies(props.item));
      const httpPostBody = createTradeRequest(props.filters, props.item, have);
      const httpGetQuery = { exchange: httpPostBody.query };
      return `https://${getTradeEndpoint()}/trade2/exchange/poe2/${props.filters.trade.league}?q=${JSON.stringify(httpGetQuery)}`;
    }

    const { t } = useI18nNs("trade_result");

    const statusLegend = computed(() =>
      ["status_online", "status_afk", "status_offline"]
        .map((key) => t(`:${key}`))
        .join(", "),
    );

    return {
      t,
      statusLegend,
      error,
      rateLimitWait,
      siteError,
      result,
      selectedResults,
      selectedCurr,
      CURRENCIES,
      currencyTitle,
      pickCurrency,
      unitPrice,
      unitPriceElsewhere,
      unitRange,
      priceNote,
      currencyIcon,
      useBulk,
      execSearch: () => {
        search(props.item, props.filters);
      },
      showSeller: computed(() => widget.value.showSeller),
      makeTradeLink,
      openTradeLink() {
        // a check of the trade site counts for the app only in its own browser
        if (
          siteError.value ||
          (widget.value.builtinBrowser && Host.isElectron)
        ) {
          showBrowser(makeTradeLink(["mirror"]));
        } else {
          window.open(makeTradeLink(["mirror"]));
        }
      },
    };
  },
});
</script>

<style lang="postcss">
.trade-bulk-currency-icon {
  width: 1.75rem;
  height: 1.75rem;
  margin: -0.4375rem;
  margin-right: 0.125rem;
  filter: grayscale(1);
}

.trade-table-heading {
  @apply whitespace-nowrap;
}
</style>
