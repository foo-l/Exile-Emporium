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
        :title="t('filters.tier_list', [tag.tier])"
        :aria-label="t('filters.tier_list', [tag.tier])"
        @pointerenter="preload"
        @click="open"
      >
        <template #target>{{ t("filters.tier", [tag.tier]) }}</template>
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
import { defineComponent, PropType, computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { ItemCategory, ParsedItem } from "@/parser";
import { FilterTag, StatFilter } from "./interfaces";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import { tierRange } from "./tier-detail";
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
    const tags = computed(() => {
      const { filter, item } = props;
      if (
        item.category === ItemCategory.Map ||
        item.category === ItemCategory.Tablet
      ) {
        return [];
      }
      const out: Array<{ type: string; tier: number }> = [];
      for (const source of filter.sources) {
        const tier = source.modifier.info.tier;
        if (!tier) continue;

        if (
          (filter.tag === FilterTag.Explicit ||
            filter.tag === FilterTag.Desecrated ||
            filter.tag === FilterTag.Fractured ||
            filter.tag === FilterTag.Crafted ||
            filter.tag === FilterTag.Pseudo ||
            filter.tag === FilterTag.Property) &&
          item.category !== ItemCategory.Jewel &&
          item.category !== ItemCategory.ClusterJewel &&
          item.category !== ItemCategory.MemoryLine
        ) {
          if (tier === 1) out.push({ type: "tier-1", tier });
          else if (tier === 2) out.push({ type: "tier-2", tier });
          else if (alwaysShowTier.value)
            out.push({ type: "tier-3-plus", tier });
        } else if (tier >= 2) {
          // fractured, explicit-* filters
          out.push({ type: "not-tier-1", tier });
        }
      }
      out.sort((a, b) => a.tier - b.tier);
      return out;
    });

    const range = computed(() => tierRange(props.filter, props.item));

    const ladder = computed(
      () =>
        tierData.value && tierLadder(tierData.value, props.filter, props.item),
    );
    const asked = ref(false);
    const failed = ref(false);
    // whether the tiers are known shows only once the data is loaded; the row
    // that loaded it stays a button, because its answer is open
    const canOpen = computed(
      () =>
        mayHaveLadder(props.filter, props.item) &&
        (!tierData.value || ladder.value != null || asked.value),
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

    const { t } = useI18n();
    const rangeTitle = computed(() =>
      range.value ? t("filters.tier", [range.value.tier]) : "",
    );
    return {
      t,
      tags,
      range,
      rangeTitle,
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
.tier-3-plus {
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
</style>
