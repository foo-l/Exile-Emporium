<template>
  <div v-if="!error" class="layout-column min-h-52" style="height: auto">
    <div class="mb-2 flex pl-2">
      <div class="mr-2 flex shrink-0 items-baseline text-gray-500">
        <span class="mr-1">{{ t(":matched") }}</span>
        <i v-if="!list" class="fas fa-dna fa-spin self-center text-gray-600" />
        <template v-else>
          <span
            :class="{
              'cursor-help': matchedTitle,
              'text-orange-600': inexact && !list.cheapestFound,
            }"
            :title="matchedTitle"
            >{{ list.total }}{{ inexact ? "+" : "" }}</span
          >
          <button
            class="ml-1 px-1 hover:text-gray-300"
            :title="t(':search_again')"
            :aria-label="t(':search_again')"
            @click="searchAgain"
          >
            <i class="fas fa-redo text-xs" />
          </button>
        </template>
      </div>
      <currency-switch :trade="filters.trade" :loading="!list" />
      <online-filter :filters="filters" api="trade" :loading="!list" />
      <div class="flex-1"></div>
      <save-search-button
        v-if="list"
        class="mr-1 shrink-0"
        :filters="filters"
        :stats="stats"
        :item="item"
        :first-check="firstCheck"
      />
      <trade-links v-if="list" class="shrink-0" :get-link="makeTradeLink" />
    </div>

    <div
      v-if="showSummaryRow"
      class="mb-1 flex items-center justify-between gap-x-2 pl-2 text-gray-500"
      style="min-height: 1.375rem"
    >
      <span
        v-if="summary"
        class="flex shrink-0 items-center whitespace-nowrap"
        :title="t(':asking_title', [summary.sellers])"
      >
        <span>{{
          t(":asking_price", [
            `${summary.typical.priceAmount} ${summary.typical.priceCurrency}`,
          ])
        }}</span>
        <img
          v-if="priceIcon"
          :src="priceIcon"
          class="trade-bulk-currency-icon shrink-0"
          style="margin-left: 0.25rem"
        />
      </span>
      <price-summary
        v-if="summary"
        :key="priceNote"
        :range="
          priceRange(summary.low, summary.high, summary.typical.priceCurrency)
        "
        :sellers="summary.sellers"
        :note="priceNote"
      />
    </div>
    <broaden-search
      v-if="showBroaden"
      :current="broadening"
      :loading="!list"
      @broaden="$emit('broaden', $event)"
    />
    <div class="layout-column overflow-y-auto overflow-x-hidden">
      <table class="table-stripped w-full">
        <thead>
          <tr class="text-left">
            <th class="trade-table-heading">
              <div class="px-2">{{ t(":price") }}</div>
            </th>
            <th v-if="item.stackSize" class="trade-table-heading">
              <div class="px-2">{{ t(":stock") }}</div>
            </th>
            <th v-if="filters.itemLevel" class="trade-table-heading">
              <div class="px-2">{{ t(":item_level") }}</div>
            </th>
            <th
              v-if="isGem || item.category === ItemCategory.UncutGem"
              class="trade-table-heading"
            >
              <div class="px-2">{{ t(":gem_level") }}</div>
            </th>
            <th v-if="isGem || grantsSkill" class="trade-table-heading">
              <div class="px-2">{{ t(":gem_sockets") }}</div>
            </th>
            <th
              v-if="(filters.quality && !filters.quality.disabled) || isGem"
              class="trade-table-heading"
            >
              <div class="px-2">{{ t(":quality") }}</div>
            </th>
            <th v-if="showTally" class="trade-table-heading">
              <div
                class="pl-4"
                :title="
                  t(
                    againstWorn
                      ? ':tally_heading_title_worn'
                      : ':tally_heading_title',
                  )
                "
              >
                {{ t(":tally") }}
                <button
                  v-if="worn.length"
                  class="rounded bg-gray-900 px-1 text-xs hover:text-gray-300"
                  :title="t(':against_switch')"
                  @click="switchAgainst"
                >
                  {{ againstLabel }}
                </button>
              </div>
            </th>
            <th class="trade-table-heading" :class="{ 'w-full': !showSeller }">
              <div class="flex gap-x-2 pl-4 pr-2">
                <span
                  class="ml-1"
                  style="padding-left: 0.375rem"
                  :title="statusLegend"
                  >{{ t(":listed") }}</span
                >
                <!-- takes only the room that is left, its title has the whole text -->
                <span
                  v-if="showShiftHint && !showSeller"
                  class="w-0 grow truncate text-right font-normal text-gray-500"
                  :title="t(':shift_hint')"
                  >{{ t(":shift_hint") }}</span
                >
              </div>
            </th>
            <th v-if="showSeller" class="trade-table-heading w-full">
              <div class="flex gap-x-2 px-2">
                <span>{{ t(":seller") }}</span>
                <span
                  v-if="showShiftHint"
                  class="w-0 grow truncate text-right font-normal text-gray-500"
                  :title="t(':shift_hint')"
                  >{{ t(":shift_hint") }}</span
                >
              </div>
            </th>
          </tr>
        </thead>
        <tbody style="overflow: scroll">
          <template v-for="(result, idx) in groupedResults">
            <tr v-if="!result" :key="idx">
              <td
                v-if="idx === 0 && list?.total === 0"
                colspan="100"
                class="text-center text-gray-500"
              >
                {{ noResults }}
              </td>
              <td v-else colspan="100" class="text-transparent">***</td>
            </tr>
            <trade-item
              v-else
              :key="result.id"
              :result="result"
              :item="item"
              :show-seller="showSeller"
              :item-level="filters.itemLevel"
              :quality="filters.quality"
              :outlier="summary?.outliers.has(result.id)"
              :searched="comparedStats"
              :against-worn="againstWorn != null"
            />
          </template>
        </tbody>
      </table>
      <div v-if="moreCount" class="mt-2 flex items-baseline gap-x-2">
        <button class="btn shrink-0" :disabled="loadingMore" @click="showMore">
          {{ t(":load_more", [moreCount]) }}
          <i v-if="loadingMore" class="fas fa-dna fa-spin" />
        </button>
        <span v-if="moreError" class="text-red-400" role="alert">{{
          moreErrorText
        }}</span>
      </div>
      <!-- LIKELY PRICE FIXED -->
      <div
        v-if="isLikelyPriceFixed"
        class="mt-2 rounded border-2 border-gray-600 p-2"
      >
        <div class="flex leading-none text-gray-400">
          <div class="mt-1">
            {{ t(":likely_price_fixed") }}
          </div>
          <div class="flex-1" />
          <div class="pl-2">
            <button class="btn" @click="execFilterExaltDivine">
              {{ t(":filter_exalt_divine") }}
              <i class="fas fa-history text-xs" />
            </button>
          </div>
        </div>
      </div>

      <!-- Extraction Value -->
      <extraction-value :item="item" :first-result="groupedResults.at(0)" />
    </div>
  </div>
  <rate-limit-wait-box
    v-else-if="rateLimitWait"
    :wait="rateLimitWait"
    @retry="execSearch"
    @open-browser="openTradeLink"
  />
  <ui-error-box v-else>
    <template #name>{{ t(":error") }}</template>
    <trade-site-error-text v-if="siteError" :error="siteError" />
    <p v-else>{{ error }}</p>
    <p v-if="error && errorFix">
      {{ errorFix }}
      <a :href="COMPLEX_QUERY_HELP" class="underline" target="_blank">{{
        t(":more_info")
      }}</a>
    </p>
    <template #actions>
      <button class="btn" @click="execSearch">{{ t("Retry") }}</button>
      <button class="btn" @click="openTradeLink">
        {{ t("Open in browser") }}
      </button>
    </template>
  </ui-error-box>
</template>

<script lang="ts">
import { defineComponent, computed, PropType, inject, shallowRef } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import TradeSiteErrorText from "./TradeSiteErrorText.vue";
import { createTradeRequest } from "./pathofexile-trade";
import {
  CONVERT_CURRENCY_REV,
  getTradeEndpoint,
  MAX_COMPLEXITY_SEEN,
} from "./common";
import { priceIn, useCurrencyWorth } from "./price-units";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/interfaces";
import { ItemFilters, StatFilter } from "../filters/interfaces";
import { ItemCategory, ParsedItem } from "@/parser";
import CurrencySwitch from "./CurrencySwitch.vue";
import OnlineFilter from "./OnlineFilter.vue";
import { maxPriceUnit, setCurrency, validMaxPrice } from "./max-price";
import TradeLinks from "./TradeLinks.vue";
import SaveSearchButton from "@/web/saved-searches/SaveSearchButton.vue";
import { checkFrom } from "@/web/saved-searches/saved-search";
import RateLimitWaitBox from "./RateLimitWaitBox.vue";
import TradeItem from "./TradeItem.vue";
import { useTradeApi } from "./trade-api";
import { isInexact } from "./cheapest-first";
import { isComparable, searchedAgainst } from "./listing-comparison";
import { RateLimitWaitError } from "./RateLimitWaitError";
import { TradeSiteError, isTooComplex } from "./TradeSiteError";
import { GEM, GRANTS_REAL_SKILL } from "@/parser/meta";
import ExtractionValue from "./ExtractionValue.vue";
import { usePoeninja } from "@/web/background/Prices";
import PriceSummary from "./PriceSummary.vue";
import { FEW_SELLERS, priceRange, summarizeListings } from "./listing-summary";
import BroadenSearch from "./BroadenSearch.vue";
import { broadeningOf, canBroaden } from "../filters/broaden";

const PRICE_ICONS: Record<string, string> = {
  exalted: "/images/exa.png",
  chaos: "/images/chaos.png",
  divine: "/images/divine.png",
};

const SHOW_RESULTS = 20;

const COMPLEX_QUERY_HELP =
  "https://foo-l.github.io/Exile-Emporium/troubleshooting/complex-query";

// 0 is the checked item, 1 and 2 the worn ones; stays while the filters change
const against = shallowRef(0);

export default defineComponent({
  emits: { broaden: (percent: number) => typeof percent === "number" },
  components: {
    BroadenSearch,
    CurrencySwitch,
    ExtractionValue,
    OnlineFilter,
    PriceSummary,
    RateLimitWaitBox,
    TradeLinks,
    SaveSearchButton,
    TradeItem,
    UiErrorBox,
    TradeSiteErrorText,
  },
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    stats: {
      type: Array as PropType<StatFilter[]>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    /** The kept items of the item's slot. */
    worn: {
      type: Array as PropType<ParsedItem[]>,
      default: () => [],
    },
  },
  setup(props) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const { divineRates } = usePoeninja();
    const worthOf = useCurrencyWorth();
    const {
      error,
      rateLimitWait,
      siteError,
      searchResult,
      groupedResults,
      moreCount,
      loadingMore,
      moreError,
      searchedStats,
      firstPage,
      search,
      showMore,
    } = useTradeApi((unit, amount, currency) =>
      priceIn(unit, amount, currency, divineRates.value, worthOf),
    );

    const showBrowser = inject<(url: string) => void>("builtin-browser")!;

    const { t } = useI18nNs("trade_result");
    const noResults = computed(() => {
      const { maxPrice, currency } = props.filters.trade;
      return validMaxPrice(maxPrice) != null
        ? t(":no_results_price", [
            `${maxPrice} ${t(`online_filter.unit_${maxPriceUnit(currency)}`)}`,
          ])
        : t(":no_results");
    });
    // reads the rates too, so the line fills in when the price data arrives
    const summary = computed(() =>
      summarizeListings(groupedResults.value, divineRates.value, worthOf),
    );

    function makeTradeLink() {
      return searchResult.value
        ? `https://${getTradeEndpoint()}/trade2/search/poe2/${props.filters.trade.league}/${searchResult.value.id}`
        : `https://${getTradeEndpoint()}/trade2/search/poe2/${props.filters.trade.league}?q=${JSON.stringify(createTradeRequest(props.filters, props.stats, props.item))}`;
    }

    const statusLegend = computed(() =>
      ["status_online", "status_afk", "status_offline", "instant_buyout"]
        .map((key) => t(`:${key}`))
        .join(", "),
    );

    const againstWorn = computed<ParsedItem | undefined>(
      () => props.worn[against.value - 1],
    );

    const inexact = computed(
      () => searchResult.value != null && isInexact(searchResult.value),
    );

    const broadening = computed(() => broadeningOf(props.stats));

    return {
      t,
      noResults,
      COMPLEX_QUERY_HELP,
      inexact,
      matchedTitle: computed(() => {
        const complexity = searchResult.value?.complexity;
        return [
          inexact.value &&
            t(
              searchResult.value?.cheapestFound
                ? ":inexact_fixed"
                : ":inexact_warn",
            ),
          searchResult.value?.ungrouped && t(":ungrouped"),
          complexity != null &&
            t(":complexity", [complexity, MAX_COMPLEXITY_SEEN.value]),
        ]
          .filter(Boolean)
          .join("\n");
      }),
      broadening,
      // stays after a broadening that found many, to go back
      showBroaden: computed(
        () =>
          broadening.value.percent > 0 ||
          (searchResult.value != null &&
            searchResult.value.total < FEW_SELLERS &&
            canBroaden(props.stats)),
      ),
      summary,
      // kept free until the first listings are here, so a price does not push the table down
      showSummaryRow: computed(
        () =>
          summary.value != null ||
          (groupedResults.value.length === 0 &&
            searchResult.value?.total !== 0),
      ),
      priceRange,
      priceNote: computed(() => {
        const typical = summary.value?.typical;
        if (!typical) return undefined;
        // a ranked currency is shown under a short name that is not its trade id
        const { priceAmount, priceCurrency } = typical;
        return `~b/o ${priceAmount} ${CONVERT_CURRENCY_REV[priceCurrency] ?? priceCurrency}`;
      }),
      priceIcon: computed(
        () => PRICE_ICONS[summary.value?.typical.priceCurrency ?? ""],
      ),
      statusLegend,
      againstWorn,
      comparedStats: computed(() =>
        againstWorn.value
          ? searchedAgainst(searchedStats.value, againstWorn.value)
          : searchedStats.value,
      ),
      againstLabel: computed(() =>
        againstWorn.value
          ? t(":against_worn", [props.worn.length > 1 ? against.value : ""])
          : t(":against_checked"),
      ),
      switchAgainst() {
        const now = againstWorn.value ? against.value : 0;
        against.value = (now + 1) % (props.worn.length + 1);
      },
      showTally: computed(() => searchedStats.value.some(isComparable)),
      list: searchResult,
      groupedResults: computed(() => [
        ...groupedResults.value,
        ...(groupedResults.value.length < SHOW_RESULTS
          ? Array<undefined>(SHOW_RESULTS - groupedResults.value.length)
          : []),
      ]),
      moreCount,
      loadingMore,
      moreError,
      showMore,
      moreErrorText: computed(() => {
        const err = moreError.value;
        if (err instanceof RateLimitWaitError) {
          return t(":wait_countdown", [err.seconds]);
        }
        return err instanceof TradeSiteError
          ? t(`:site_${err.kind}`, [err.status])
          : err?.message;
      }),
      showShiftHint: computed(
        () =>
          widget.value.itemHoverTooltip === "keybind" &&
          groupedResults.value.length > 0,
      ),
      execSearch: () => {
        search(props.filters, props.stats, props.item);
      },
      searchAgain: () => {
        search(props.filters, props.stats, props.item, true);
      },
      firstCheck: () => {
        const page = firstPage();
        return (
          page &&
          checkFrom(
            page.search,
            page.results,
            divineRates.value,
            Date.now(),
            worthOf,
          )
        );
      },
      execFilterExaltDivine: () => {
        setCurrency(props.filters.trade, "exalted_divine", divineRates.value);
      },
      error,
      rateLimitWait,
      siteError,
      errorFix: computed(() => {
        if (error.value && isTooComplex(error.value)) {
          return t(":fix_complex_query");
        }

        return undefined;
      }),
      showSeller: computed(() => widget.value.showSeller),
      makeTradeLink,
      openTradeLink() {
        // a check of the trade site counts for the app only in its own browser;
        // a wait or a refused search is no reason to open that one unasked
        if (
          siteError.value ||
          (widget.value.builtinBrowser && Host.isElectron)
        ) {
          showBrowser(makeTradeLink());
        } else {
          window.open(makeTradeLink());
        }
      },
      ItemCategory,
      isGem: computed(
        () => props.item.category && GEM.has(props.item.category),
      ),
      grantsSkill: computed(
        () => props.item.category && GRANTS_REAL_SKILL.has(props.item.category),
      ),
      isLikelyPriceFixed: computed(() => {
        // if it isn't filling listings it probably is fine
        if (groupedResults.value.length <= 15) {
          return false;
        }
        const commonCurrencyPrices = groupedResults.value.filter((res) => {
          return (
            // is a common currency
            /chaos|exalted|divine/i.test(res.priceCurrency) ||
            // is a common very low value currency (but not enhanced versions)
            // NOTE: BECAUSE WE CANT HAVE NICE THINGS HERE
            ((res.priceCurrency === "aug" ||
              res.priceCurrency === "regal" ||
              res.priceCurrency === "transmute") &&
              res.priceAmount < 30)
          );
        });
        if (commonCurrencyPrices.length < 5) {
          return true;
        }

        return false;
      }),
    };
  },
});
</script>

<style lang="postcss">
.trade-table-heading {
  @apply sticky top-0;
  @apply bg-gray-800;
  @apply m-0 p-0;
  @apply whitespace-nowrap;

  & > div {
    @apply border-b border-gray-700;
  }
}

.account-status {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 100%;

  &.instantBuyout {
    /* */
  }

  &.online {
    @apply bg-pink-400;
  }

  &.offline {
    @apply border border-red-600;
  }

  &.afk {
    @apply bg-orange-500;
  }

  &.rank-2 {
    @apply bg-blue-600;
  }

  &.rank-3 {
    @apply bg-yellow-600;
  }
}
</style>
