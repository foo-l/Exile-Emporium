<template>
  <div
    v-if="tags.length || range"
    class="flex items-center gap-x-1 text-xs leading-none"
  >
    <template v-for="tag of tags">
      <ui-popover
        v-if="canOpen"
        tag-name="button"
        type="button"
        trigger="click"
        placement="bottom-start"
        boundary="#price-window"
        :class="$style[tag.type]"
        :title="listTitle(tag.tier)"
        :aria-label="listTitle(tag.tier)"
        @pointerenter="preload"
        @click="open"
      >
        <!-- the game's font draws nothing for this sign -->
        <template #target
          ><span v-if="estimate" class="font-sans">≈ </span
          >{{ t("filters.tier", [tag.tier]) }}</template
        >
        <template #content>
          <ul v-if="ladder" class="font-sans leading-tight">
            <li
              v-for="step of ladder"
              :key="step.tier"
              class="flex gap-x-3 px-1"
              :class="{
                'font-bold': step.own,
                'text-gray-600': !step.reachable,
              }"
              :aria-current="step.own ? 'true' : undefined"
            >
              <span class="w-12">{{ t("filters.tier", [step.tier]) }}</span>
              <span class="flex-1">{{ step.text }}</span>
              <span>{{ t("item.item_level", [step.level]) }}</span>
            </li>
          </ul>
          <div v-else-if="tierData || failed" class="px-1">
            {{ t("filters.tier_list_unknown") }}
          </div>
        </template>
      </ui-popover>
      <span v-else :class="$style[tag.type]">{{
        t("filters.tier", [tag.tier])
      }}</span>
    </template>
    <span v-if="range" class="font-sans text-gray-500" :title="rangeTitle">{{
      range.text
    }}</span>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  Ref,
  computed,
  inject,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import { ParsedItem } from "@/parser";
import { StatFilter } from "./interfaces";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import { tierRange, tierTags } from "./tier-detail";
import { estimateTiers, mayEstimateTier } from "./tier-estimate";
import { loadTiers, mayHaveLadder, tierData, tierLadder } from "./tier-ladder";
import UiPopover from "@/web/ui/Popover.vue";

export default defineComponent({
  components: { UiPopover },
  props: {
    filter: {
      type: Object as PropType<StatFilter>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
  },
  setup(props) {
    const alwaysShowTier = computed(
      () => AppConfig<PriceCheckWidget>("price-check")!.alwaysShowTier,
    );

    // the item text has no tier for this row: the one its value fits
    const fromOcr = inject<Ref<boolean>>("item-from-ocr", ref(false));
    const estimated = computed(
      () =>
        tierData.value &&
        estimateTiers(tierData.value, props.filter, props.item, fromOcr.value),
    );
    const estimate = computed(() => {
      const own = estimated.value?.find((step) => step.own);
      return own && (own.tier <= 2 || alwaysShowTier.value) ? own : undefined;
    });

    const tags = computed(() => {
      if (!estimate.value) {
        return tierTags(props.filter, props.item, alwaysShowTier.value);
      }
      const { tier } = estimate.value;
      return [{ type: tier <= 2 ? "estimate-best" : "estimate", tier }];
    });

    const range = computed(() => {
      if (!estimate.value) return tierRange(props.filter, props.item);
      const { tier, text } = estimate.value;
      // as for a certain tier, a single value is no range
      return text.includes("–") ? { tier, text } : undefined;
    });

    const ladder = computed(
      () =>
        estimated.value ??
        (tierData.value &&
          tierLadder(tierData.value, props.filter, props.item)),
    );
    const asked = ref(false);
    const failed = ref(false);
    // whether the tiers are known shows only once the data is loaded; the row
    // that loaded it stays a button, because its answer is open
    const canOpen = computed(
      () =>
        estimate.value != null ||
        (mayHaveLadder(props.filter, props.item) &&
          (!tierData.value || ladder.value != null || asked.value)),
    );
    async function open() {
      asked.value = true;
      failed.value = false;
      try {
        await loadTiers();
      } catch (e) {
        console.error(e);
        failed.value = true;
      }
    }

    // the list is placed when it opens, so it should be there by then; a
    // failed load is reported by the click
    const preload = () => loadTiers().catch(() => undefined);
    // an estimate has no tag to click before the data is there
    watch(
      () => mayEstimateTier(props.filter, props.item, fromOcr.value),
      (needed) => {
        if (needed) preload();
      },
      { immediate: true },
    );

    const { t } = useI18n();
    const listTitle = (tier: number) =>
      t(estimate.value ? "filters.tier_estimate_list" : "filters.tier_list", [
        tier,
      ]);
    const rangeTitle = computed(() =>
      range.value
        ? `${estimate.value ? "≈ " : ""}${t("filters.tier", [range.value.tier])}`
        : "",
    );
    return {
      t,
      estimate,
      tags,
      range,
      rangeTitle,
      listTitle,
      ladder,
      tierData,
      failed,
      canOpen,
      open,
      preload,
    };
  },
});
</script>

<style lang="postcss" module>
.tier-1,
.tier-2,
.not-tier-1,
.tier-3-plus,
.estimate,
.estimate-best {
  @apply rounded px-1;
}

.tier-1 {
  @apply bg-yellow-500 text-black;
}
.tier-2 {
  @apply -my-px border border-yellow-500 text-yellow-500;
}
.tier-3-plus {
  @apply bg-gray-700 text-black;
}
.not-tier-1 {
  @apply -my-px border border-black bg-gray-700 text-black;
}
.estimate,
.estimate-best {
  @apply -my-px border border-dashed;
}
.estimate {
  @apply border-gray-500 text-gray-400;
}
.estimate-best {
  @apply border-yellow-500 text-yellow-500;
}
</style>
