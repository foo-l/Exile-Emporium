<template>
  <!-- the scroll bar has its place in the right padding, so nothing moves when it shows -->
  <div
    v-if="noUniqueSelection"
    ref="column"
    class="layout-column min-h-0 scroll-pb-16 overflow-y-auto overflow-x-hidden p-4 pr-0.5"
    style="scrollbar-gutter: stable"
    @mousemove="rememberPointer"
    @wheel.passive="rememberPointer"
  >
    <filter-name :filters="itemFilters" :item="item" />
    <loot-filter-rule :item="item" />
    <!-- <price-prediction v-if="showPredictedPrice" class="mb-4" :item="item" /> -->
    <!-- <price-trend v-else :item="item" :filters="itemFilters" /> -->
    <price-trend :item="item" :filters="itemFilters" />
    <worn-item
      :item="item"
      :worn="worn"
      :is-worn="isWorn"
      :can-keep="ownText && slot !== undefined"
      @keep="keepItem"
    />
    <timeless-jewel
      v-if="timelessJewel"
      :jewel="timelessJewel"
      @grown="scrollBackToListings"
    />
    <filters-block
      ref="filtersComponent"
      :filters="itemFilters"
      :stats="itemStats"
      :item="item"
      :presets="presets"
      @preset="selectPreset"
      @submit="doSearch = true"
    />
    <trade-listing
      v-if="tradeAPI === 'trade' && doSearch"
      ref="tradeService"
      :filters="itemFilters"
      :stats="itemStats"
      :item="item"
      :worn="wornItems"
      @broaden="broadenSearch"
    />
    <trade-bulk
      v-if="tradeAPI === 'bulk' && doSearch"
      v-model:picked="bulkCurrency"
      :show-notice="bulkNotice === true"
      ref="tradeService"
      :filters="itemFilters"
      :item="item"
    />
    <!-- stays at the bottom of the window while the column scrolls -->
    <div
      v-if="!doSearch"
      class="sticky -bottom-4 flex items-center justify-between border-t border-gray-700 bg-gray-800 py-2"
    >
      <div class="flex w-40" @mouseenter="handleSearchMouseenter">
        <button
          class="btn btn-primary w-full"
          :title="t('search_title')"
          @click="doSearch = true"
        >
          {{ t("Search") }}
        </button>
      </div>
      <div class="flex flex-row gap-1">
        <save-search-button
          v-if="tradeAPI === 'trade'"
          :filters="itemFilters"
          :stats="itemStats"
          :item="item"
        />
        <trade-links v-if="tradeAPI === 'trade'" :get-link="makeTradeLink" />
      </div>
    </div>
    <stack-value :filters="itemFilters" :item="item" />

    <div class="mt-auto">
      <div v-if="showSupportLinks" class="border border-dashed p-2">
        <!-- <div class="mb-1">
          {{ t("Support development on") }}
          <a
            href="https://patreon.com/awakened_poe_trade"
            class="inline-flex align-middle animate__animated animate__fadeInRight"
            target="_blank"
            ><img class="inline h-5" src="/images/Patreon.svg"
          /></a>
        </div> -->
        <i18n-t keypath="app.thanks_3rd_party" tag="div">
          <a
            href="https://poe.ninja/support"
            target="_blank"
            class="rounded bg-gray-900 px-1"
            >poe.ninja</a
          >
        </i18n-t>
      </div>
      <tip v-else-if="showTip" :selected="showTip" />
      <item-check-links v-if="showItemCheck" :item="item" :native="false" />
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  watch,
  ref,
  nextTick,
  computed,
  ComponentPublicInstance,
  inject,
  Ref,
} from "vue";
import { useI18n } from "vue-i18n";
import { ItemRarity, ItemCategory, ParsedItem, parseClipboard } from "@/parser";
import TradeListing from "./trade/TradeListing.vue";
import TradeBulk from "./trade/TradeBulk.vue";
import type { BulkCurrencyKey } from "./trade/bulk-api";
import TradeLinks from "./trade/TradeLinks.vue";
import SaveSearchButton from "@/web/saved-searches/SaveSearchButton.vue";
import { apiToSatisfySearch, getTradeEndpoint } from "./trade/common";
import PriceTrend from "./trends/PriceTrend.vue";
import FiltersBlock from "./filters/FiltersBlock.vue";
import { createPresets } from "./filters/create-presets";
import { applyRemembered } from "./filters/quick-rolls";
import { broaden } from "./filters/broaden";
import { applyTickRules, tickRuleOf } from "./filters/tick-rules";
import { fitToLimit } from "./filters/fit-limit";
import PricePrediction from "./price-prediction/PricePrediction.vue";
import LootFilterRule from "./loot-filter/LootFilterRule.vue";
import WornItem from "./worn-item/WornItem.vue";
import TimelessJewel from "./timeless-jewel/TimelessJewel.vue";
import { timelessJewelOf } from "./timeless-jewel/timeless";
import { keepWorn, slotOf } from "./worn-item/worn-items";
import StackValue from "./stack-value/StackValue.vue";
import FilterName from "./filters/FilterName.vue";
import Tip from "../help/Tip.vue";
import {
  CATEGORY_TO_TRADE_ID,
  createTradeRequest,
} from "./trade/pathofexile-trade";
import { AppConfig, TipsFrequency } from "@/web/Config";
import { FilterPreset } from "./filters/interfaces";
import { PriceCheckWidget } from "../overlay/interfaces";
import { useLeagues } from "@/web/background/Leagues";
import { randomTip, TIP_FREQUENCY_MAP } from "../help/tips";
import { MainProcess } from "@/web/background/IPC";
import { summarizeFilters, summarizeItem } from "./ocr-log";
import ItemCheckLinks from "../item-check/ItemCheckLinks.vue";

let _showSupportLinksCounter = 0;
let _showTipCounter = 15;

// outside the component: the review of a read takes its place and brings a new one back
let logged: { id: string; search: string } | null = null;

export default defineComponent({
  name: "CheckedItem",
  emits: ["item-editor-selection"],
  components: {
    PricePrediction,
    TradeListing,
    TradeBulk,
    TradeLinks,
    SaveSearchButton,
    PriceTrend,
    FiltersBlock,
    FilterName,
    StackValue,
    LootFilterRule,
    WornItem,
    TimelessJewel,
    Tip,
    ItemCheckLinks,
  },
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    advancedCheck: {
      type: Boolean,
      required: true,
    },
    /** The item was copied or pasted: its text can be kept. */
    ownText: {
      type: Boolean,
      required: true,
    },
  },
  setup(props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const leagues = useLeagues();

    const presets = ref<{ active: string; presets: FilterPreset[] }>(null!);
    const itemFilters = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.filters,
    );
    const itemStats = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.stats,
    );
    const doSearch = ref(false);
    const fromOcr = inject<Ref<boolean>>("item-from-ocr", ref(false));
    const ocrLogId = inject<Ref<string | null>>("ocr-log-id", ref(null));
    /**
     * The record of a screen read gets the item once, not on every edit, and
     * later each search made with something else: what the player corrected.
     */
    function logOcr(
      name: "CLIENT->MAIN::ocr-log-result" | "CLIENT->MAIN::ocr-log-correction",
    ) {
      const id = ocrLogId.value;
      if (id === null || !itemFilters.value || !itemStats.value) return;
      const first = logged?.id !== id;
      if (first !== (name === "CLIENT->MAIN::ocr-log-result")) return;
      const search = {
        item: summarizeItem(props.item),
        filters: summarizeFilters(itemStats.value),
        request: tradeRequestOf(props.item),
      };
      const text = JSON.stringify(search);
      if (logged?.search === text) return;
      logged = { id, search: text };
      MainProcess.sendEvent({ name, payload: { id, ...search } });
    }

    /** Filters the trade site would refuse give no request: the record says why. */
    function tradeRequestOf(item: ParsedItem) {
      try {
        return createTradeRequest(itemFilters.value, itemStats.value, item);
      } catch (error) {
        return { error: String(error) };
      }
    }
    const tradeAPI = ref<"trade" | "bulk">("bulk");

    const bulkCurrency = ref<BulkCurrencyKey | null>(null);
    // null: not decided for this item yet
    const bulkNotice = ref<boolean | null>(null);

    // TradeListing.vue OR TradeBulk.vue
    const tradeService = ref<{ execSearch(): void; $el: HTMLElement } | null>(
      null,
    );
    const column = ref<HTMLElement | null>(null);
    // FiltersBlock.vue
    const filtersComponent = ref<ComponentPublicInstance>(null!);

    watch(
      () => props.item,
      (item, prevItem) => {
        performance.mark("checked-item-item-changed");
        const prevCurrency =
          presets.value != null ? itemFilters.value.trade.currency : null;

        const sameItem =
          prevItem &&
          item.info.namespace === prevItem.info.namespace &&
          item.info.refName === prevItem.info.refName;
        if (!sameItem) {
          bulkCurrency.value = null;
          bulkNotice.value = null;
        }

        presets.value = createPresets(item, {
          league: leagues.selectedId.value!,
          collapseListings: widget.value.collapseListings,
          activateStockFilter: widget.value.activateStockFilter,
          searchStatRange: widget.value.searchStatRange,
          useEn:
            (AppConfig().language === "cmn-Hant" &&
              AppConfig().realm === "pc-ggg") ||
            AppConfig().preferredTradeSite === "www",
          currency: sameItem ? prevCurrency : widget.value.defaultCurrency,
          listingType: widget.value.listingType,
          defaultAllSelected: widget.value.defaultAllSelected,
          defaultBaseItemOnMagic: widget.value.defaultBaseItemOnMagic,
          // only attaching to disable more complex filters when not possible to be logged in
          builtinBrowser: widget.value.builtinBrowser,
        });

        if (
          (!props.advancedCheck && !widget.value.smartInitialSearch) ||
          (props.advancedCheck && !widget.value.lockedInitialSearch)
        ) {
          doSearch.value = false;
        } else {
          doSearch.value = Boolean(
            // a screen read ends after the hotkey is released, so it searches at once
            fromOcr.value ||
            item.rarity === ItemRarity.Unique ||
            item.category === ItemCategory.HeistBlueprint ||
            item.category === ItemCategory.SanctumRelic ||
            item.category === ItemCategory.Charm ||
            !CATEGORY_TO_TRADE_ID.has(item.category!) ||
            item.isUnidentified ||
            item.isVeiled,
          );
        }

        applyRemembered(
          presets.value.presets,
          item,
          widget.value.statRollChoices,
          doSearch.value,
        );
        applyTickRules(presets.value.presets, item, widget.value.tickRules);
        // with the built-in browser the player may be logged in, and the limit higher
        if (!widget.value.builtinBrowser) {
          fitToLimit(
            presets.value.presets,
            item,
            (row) =>
              tickRuleOf(widget.value.tickRules, row.statRef, item.category)
                ?.action === "tick",
          );
        }

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        if (tradeAPI.value === "bulk") {
          itemFilters.value.trade.listingType = "online";
        }
        logOcr("CLIENT->MAIN::ocr-log-result");
        performance.mark("checked-item-switch-item-end");
      },
      { immediate: true, deep: true },
    );

    watch(
      () => [props.item, doSearch.value] as const,
      ([item], prev) => {
        // a new item starts at its top
        if (item !== prev?.[0] && column.value) column.value.scrollTop = 0;
        if (doSearch.value === false) return;

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        if (
          tradeAPI.value === "bulk" &&
          !widget.value.bulkApi &&
          bulkNotice.value === null
        ) {
          bulkNotice.value = widget.value.bulkApiHintShow > 0;
          if (bulkNotice.value) widget.value.bulkApiHintShow -= 1;
        }

        logOcr("CLIENT->MAIN::ocr-log-correction");

        // NOTE: child `trade-xxx` component renders/receives props on nextTick
        nextTick(() => {
          if (tradeService.value) {
            if (tradeAPI.value === "trade" || widget.value.bulkApi) {
              tradeService.value.execSearch();
            }
            scrollToListings(tradeService.value.$el);
          }
        });
      },
      { deep: false, immediate: true },
    );

    watch(
      () => [props.item, doSearch.value, itemStats.value, itemFilters.value],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cIntaracted = curr[1];
        const pIntaracted = prev[1];

        if (cItem === pItem && cIntaracted === true && pIntaracted === true) {
          // force user to press Search button on change
          doSearch.value = false;
        }
      },
      { deep: true },
    );

    watch(
      () => [props.item, JSON.stringify(itemFilters.value.trade)],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cTrade = curr[1];
        const pTrade = prev[1];

        if (cItem === pItem && cTrade !== pTrade) {
          nextTick(() => {
            doSearch.value = true;
          });
        }
      },
      { deep: false },
    );

    // the listings can start below the window when the item has many stats
    function scrollToListings(listings: HTMLElement) {
      if (!column.value) return;
      column.value.scrollTop +=
        listings.getBoundingClientRect().top -
        column.value.getBoundingClientRect().top;
    }

    const noUniqueSelection = computed(() => {
      return !(
        props.item.rarity === ItemRarity.Unique &&
        props.item.isUnidentified &&
        props.item.info.unique == null
      );
    });

    let pointer: { x: number; y: number } | null = null;
    function rememberPointer({ clientX: x, clientY: y }: MouseEvent) {
      pointer = { x, y };
    }

    function handleSearchMouseenter(e: MouseEvent) {
      // scrolling moved the button under a pointer at rest: not the player's search
      if (pointer?.x === e.clientX && pointer.y === e.clientY) return;
      if (
        (filtersComponent.value.$el as HTMLElement).contains(
          e.relatedTarget as HTMLElement,
        )
      ) {
        doSearch.value = true;

        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    }

    const showSupportLinks = ref(false);
    const showTip = ref(0);
    watch(
      () => [props.item, doSearch.value],
      ([cItem, cInteracted], [pItem]) => {
        if (
          _showSupportLinksCounter >= 13 &&
          (!cInteracted || tradeAPI.value === "bulk")
        ) {
          showSupportLinks.value = true;
          _showSupportLinksCounter = 0;
        } else {
          showSupportLinks.value = false;
          if (
            AppConfig().tipsFrequency !== TipsFrequency.Never &&
            (AppConfig().tipsFrequency === TipsFrequency.Always ||
              _showTipCounter >=
                TIP_FREQUENCY_MAP[AppConfig().tipsFrequency]) &&
            !cInteracted
          ) {
            _showTipCounter = 0;
            showTip.value = randomTip();
          } else {
            showTip.value = 0;
            if (cItem !== pItem) {
              _showTipCounter += 1;
            }
          }

          if (cItem !== pItem) {
            _showSupportLinksCounter += 1;
          }
        }
      },
    );

    watch(
      () => itemFilters.value.itemEditorSelection,
      (val) => {
        ctx.emit("item-editor-selection", val);
      },
      { deep: true },
    );

    const slot = computed(() => slotOf(props.item));
    const kept = computed(() =>
      slot.value ? (AppConfig().wornItems[slot.value] ?? []) : [],
    );
    const isWorn = computed(() =>
      kept.value.some(({ text }) => text === props.item.rawText),
    );
    const worn = computed(() =>
      // an item of the Item search has no stats to compare
      isWorn.value || !(props.ownText || fromOcr.value)
        ? []
        : kept.value.map(({ name, text }) => ({
            name,
            item: parseClipboard(text).unwrapOr(null),
          })),
    );

    const { t } = useI18n();

    return {
      t,
      itemFilters,
      itemStats,
      doSearch,
      tradeAPI,
      bulkCurrency,
      bulkNotice,
      tradeService,
      column,
      rememberPointer,
      filtersComponent,
      showTip,
      noUniqueSelection,
      handleSearchMouseenter,
      showSupportLinks,
      presets: computed(() =>
        presets.value.presets.map((preset) => ({
          id: preset.id,
          active: preset.id === presets.value.active,
        })),
      ),
      selectPreset(id: string) {
        presets.value.active = id;
      },
      async broadenSearch(percent: number) {
        broaden(itemStats.value, percent);
        // the changed values end the search first, as an edit by hand does
        await nextTick();
        doSearch.value = true;
      },
      makeTradeLink() {
        return `https://${getTradeEndpoint()}/trade2/search/poe2/${itemFilters.value.trade.league}?q=${JSON.stringify(createTradeRequest(itemFilters.value, itemStats.value, props.item))}`;
      },
      showItemCheck: computed(() => widget.value.showItemCheck),
      slot,
      isWorn,
      scrollBackToListings() {
        if (doSearch.value && tradeService.value) {
          scrollToListings(tradeService.value.$el);
        }
      },
      timelessJewel: computed(() => timelessJewelOf(props.item)),
      worn,
      wornItems: computed(() =>
        worn.value.flatMap(({ item }) => (item ? [item] : [])),
      ),
      keepItem() {
        const { rawText: text, info } = props.item;
        AppConfig().wornItems = keepWorn(AppConfig().wornItems, slot.value!, {
          text,
          name: info.name,
          time: Date.now(),
        });
      },
    };
  },
});
</script>
