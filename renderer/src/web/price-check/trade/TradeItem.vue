<template>
  <!-- Render nothing directly, all behavior is applied to the element passed via ref -->
  <tr
    ref="target"
    :class="{ 'text-gray-500': outlier }"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <td class="whitespace-nowrap px-2">
      <span
        :class="{
          'line-through': false,
        }"
        :title="otherPrices"
        >{{ result.priceAmount }} {{ result.priceCurrency
        }}{{
          result.normalizedPriceCurrency &&
          result.priceCurrency !== result.normalizedPriceCurrency.id &&
          result.priceCurrency !== "divine" &&
          result.normalizedPrice
            ? ` (${result.normalizedPrice} ${result.normalizedPriceCurrency.abbrev})`
            : ""
        }}</span
      >
      <span
        v-if="outlier"
        class="mx-1 font-sans text-xs"
        :title="t(':outlier_title')"
        >{{ t(":outlier") }}</span><span
        v-if="result.listedTimes > 2"
        class="-mr-2 rounded bg-gray-400 px-1 text-gray-800"
        :title="t(':seller_listings', [result.listedTimes])"
        ><span class="font-sans">×</span> {{ result.listedTimes }}</span
      ><i
        v-else-if="!result.hasNote"
        class="fas fa-question ml-1"
        :title="t(':no_price_note')"
      />
    </td>
    <td v-if="item.stackSize" class="px-2 text-right">
      {{ result.stackSize }}
    </td>

    <td v-if="itemLevel" class="whitespace-nowrap px-2 text-right">
      {{ result.itemLevel }}
    </td>
    <td
      v-if="isGem || item.category === ItemCategory.UncutGem"
      class="whitespace-nowrap pl-2"
    >
      {{ result.level }}
    </td>
    <td v-if="isGem || grantsSkill" class="whitespace-nowrap pl-2">
      {{ result.gemSockets }}
    </td>
    <td
      v-if="(quality && !quality.disabled) || isGem"
      class="whitespace-nowrap px-2 text-right text-blue-400"
    >
      {{ result.quality }}
    </td>
    <td v-if="showTally" class="whitespace-nowrap pl-4 font-sans text-xs">
      <span
        v-if="tally"
        class="inline-flex items-baseline gap-x-2"
        :title="
          t(againstWorn ? ':tally_title_worn' : ':tally_title', [
            tally.better,
            tally.equal,
            tally.worse,
          ])
        "
      >
        <span v-if="tally.better" class="text-green-400"
          ><i class="fas fa-caret-up" /> {{ tally.better }}</span
        >
        <span v-if="tally.worse" class="text-red-400"
          ><i class="fas fa-caret-down" /> {{ tally.worse }}</span
        >
        <span v-if="!tally.better && !tally.worse" class="text-gray-500"
          >=</span
        >
      </span>
    </td>
    <td class="whitespace-nowrap pl-4 pr-2">
      <div class="inline-flex items-center" :title="statusTitle">
        <div
          class="account-status"
          :class="
            result.isInstantBuyout ? 'instantBuyout' : result.accountStatus
          "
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
      <span
        v-if="!showSeller && result.inDemand"
        class="ml-1 rounded bg-yellow-500 px-1 text-black"
        >{{ t("in demand") }}</span
      >
      <span
        v-if="!showSeller && result.gone"
        class="ml-1 rounded border border-red-500 px-1 text-red-500"
        >{{ t("Gone") }}</span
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
      <span
        v-if="result.inDemand"
        class="ml-1 rounded bg-yellow-500 px-1 text-black"
        >{{ t("in demand") }}</span
      >
      <span
        v-if="result.gone"
        class="ml-1 rounded border border-red-500 px-1 text-red-500"
        >{{ t("Gone") }}</span
      >
    </td>
  </tr>
  <div ref="content">
    <!-- isHovered is mostly used here to prevent tooltip from rendering on initial load, tooltip is kinda expensive to mount -->
    <tooltip-item :result="result" :searched="searched" v-if="isHovered" />
  </div>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  PropType,
  ref,
} from "vue";
import { PricingResult } from "./pathofexile-trade";
import { ParsedItem } from "@/parser/ParsedItem";
import { FilterNumeric } from "../filters/interfaces";
import { useI18n } from "vue-i18n";
import { useI18nNs } from "@/web/i18n";
import {
  formatGold,
  isComparable,
  SearchedStat,
  tallyListing,
} from "./listing-comparison";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import tippy, { Instance } from "tippy.js";
import "tippy.js/dist/tippy.css";
import { AppConfig } from "@/web/Config";
import { ItemCategory } from "@/parser";
import TooltipItem from "./TooltipItem.vue";
import { useOtherPrices } from "./price-units";
import { GEM, GRANTS_REAL_SKILL } from "@/parser/meta";

export default defineComponent({
  name: "TradeItem",
  components: { TooltipItem },
  props: {
    result: {
      type: Object as PropType<
        PricingResult & {
          listedTimes: number;
        }
      >,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    showSeller: {
      type: [Boolean, String] as PropType<PriceCheckWidget["showSeller"]>,
      default: undefined,
    },
    itemLevel: {
      type: Object as PropType<FilterNumeric>,
      default: undefined,
    },
    quality: {
      type: Object as PropType<FilterNumeric>,
      default: undefined,
    },
    outlier: {
      type: Boolean,
      default: false,
    },
    searched: {
      type: Array as PropType<SearchedStat[]>,
      default: () => [],
    },
    againstWorn: {
      type: Boolean,
      default: false,
    },
  },

  setup(props) {
    const inOtherCurrencies = useOtherPrices();
    const tooltipOption = computed(
      () => AppConfig<PriceCheckWidget>("price-check")!.itemHoverTooltip,
    );
    const target = ref<HTMLElement>(null!);
    const content = ref<HTMLElement>(null!);
    const { t } = useI18nNs("trade_result");
    const { locale } = useI18n();
    const statusTitle = computed(() => {
      const { fee, isInstantBuyout, accountStatus } = props.result;
      if (fee != null) {
        return t(":instant_buyout_fee", [formatGold(fee, locale.value)]);
      }
      return t(
        isInstantBuyout ? ":instant_buyout" : `:status_${accountStatus}`,
      );
    });
    let instance: Instance;

    // Shift Key Detection
    const isShiftPressed = ref(false);
    const isHovered = ref(false); // Track hover state

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        instance.enable();
        if (isHovered.value) {
          instance.show();
        }
        isShiftPressed.value = true;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        instance.hide();
        instance.disable();
        isShiftPressed.value = false;
      }
    };

    onMounted(() => {
      if (tooltipOption.value === "off") return;
      if (tooltipOption.value === "keybind") {
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
      }

      // tippy stuff
      instance = tippy(target.value, {
        content: content.value,
        interactive: true,
        theme: "item-tooltip",
        trigger: "mouseenter",
        placement: "left",
        arrow: true,
        delay: [0, 0],
        animation: false,
        maxWidth: "none",
      });
      if (tooltipOption.value === "keybind") {
        instance.disable();
      }
    });

    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);

      instance?.destroy();
    });
    return {
      t,
      otherPrices: computed(() =>
        inOtherCurrencies(props.result.priceAmount, props.result.priceCurrency),
      ),
      showTally: computed(() => props.searched.some(isComparable)),
      tally: computed(() =>
        props.result.displayItem
          ? tallyListing(props.searched, props.result.displayItem)
          : null,
      ),
      statusTitle,
      target,
      content,
      isHovered,
      isShiftPressed,
      ItemCategory,
      isGem: computed(
        () => props.item.category && GEM.has(props.item.category),
      ),
      grantsSkill: computed(
        () => props.item.category && GRANTS_REAL_SKILL.has(props.item.category),
      ),
    };
  },
});
</script>

<style lang="postcss">
.tippy-box[data-theme~="item-tooltip"] {
  @apply h-fit w-fit;
  /* hiding box more */
  @apply bg-transparent shadow-none;
}

div[data-tippy-root] .tippy-box[data-theme~="item-tooltip"] {
  @apply bg-transparent;
}

.tippy-box[data-theme~="item-tooltip"] .tippy-content {
  @apply h-fit w-fit p-0;
}

.tippy-box[data-theme~="item-tooltip"] > .tippy-arrow::before {
  @apply text-white;
}
</style>
