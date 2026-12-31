<template>
  <Widget
    :config="config"
    :move-handles="['tl', 'bl']"
    :removable="false"
    :inline-edit="false"
  >
    <div
      class="widget-default-style flex flex-col gap-1 p-1"
      style="min-width: 24rem"
    >
      <div v-if="ocrError" class="px-1 text-xs text-red-300">
        {{ ocrError }}
      </div>
      <transition-group
        v-if="starred.length"
        tag="div"
        :enter-active-class="$style.starredItemEnter"
        class="flex gap-x-1 rounded bg-gray-800"
      >
        <button
          v-for="item in starred"
          :key="item.info.refName + item.discr"
          :class="$style.starredItem"
          @click="starredItemClick($event, item)"
        >
          <ItemQuickPrice
            :item-img="
              item.info.icon === '%NOT_FOUND%' || item.info.icon === ''
                ? '/images/404.png'
                : item.info.icon
            "
            :price="item.price"
            currency-text
          ></ItemQuickPrice>
          <div class="ml-1 truncate" style="max-width: 7rem">
            {{ item.info.name }}
          </div>
          <div v-if="item.discr" class="ml-1 truncate" style="max-width: 7rem">
            {{ t(item.discr) }}
          </div>
        </button>
      </transition-group>
      <UiTimeout
        v-if="!showSearch && !config.wmFlags.includes('invisible-on-blur')"
        ref="showTimeout"
        @timeout="makeInvisible"
        class="self-center"
        :ms="4000"
      />
      <item-search-core
        v-else
        @select-item="addItem"
        @clear-selected-items="clearSelectedItems"
        show-clear
      />
    </div>
  </Widget>
</template>

<script lang="ts">
import { ref } from "vue";
import { distance } from "fastest-levenshtein";
import {
  ITEM_BY_TRANSLATED,
  CLIENT_STRINGS as _$,
  GEM_NS_NAMES,
} from "@/assets/data";
import type { WidgetSpec } from "../overlay/interfaces";
import { ItemSearchWidget } from "./widget.js";
import { SelectedItem, withPrice } from "./search";

export default {
  widget: {
    type: "item-search",
    instances: "single",
    initInstance: (): ItemSearchWidget => {
      return {
        wmId: 0,
        wmType: "item-search",
        wmTitle: "{icon=fa-search}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["invisible-on-blur"],
        anchor: {
          pos: "tl",
          x: 10,
          y: 20,
        },
        ocrGemsKey: null,
      };
    },
  } satisfies WidgetSpec,
};

function useSelectedItems() {
  const items = ref<SelectedItem[]>([]);

  function addItem(newItem: SelectedItem) {
    if (
      items.value.some(
        (item) =>
          item.info.name === newItem.info.name && item.discr === newItem.discr,
      )
    )
      return false;

    if (items.value.length < 5) {
      items.value.push(newItem);
      items.value.sort((a, b) => {
        return (b.chaos ?? 0) - (a.chaos ?? 0);
      });
    } else {
      items.value = [newItem];
    }
    return true;
  }

  function clearItems() {
    items.value = [];
  }

  return { items, addItem, clearItems };
}

function fuzzyFindHeistGem(badStr: string) {
  badStr = badStr.toLowerCase();

  const qualities = [
    ["Anomalous", _$.QUALITY_ANOMALOUS.toString().slice(2, -2)],
    ["Divergent", _$.QUALITY_DIVERGENT.toString().slice(2, -2)],
    ["Phantasmal", _$.QUALITY_PHANTASMAL.toString().slice(2, -2)],
  ];

  let bestMatch: { name: string; altQuality: string } | undefined;
  let minDist = Infinity;
  for (const name of GEM_NS_NAMES()) {
    for (const [altQuality, reStr] of qualities) {
      const exactStr = reStr.replace("(.*)", name).toLowerCase();
      if (Math.abs(exactStr.length - badStr.length) > 5) {
        continue;
      }

      const dist = distance(badStr, exactStr);
      if (dist < minDist) {
        bestMatch = { name, altQuality };
        if (dist === 0) return bestMatch;
        minDist = dist;
      }
    }
  }
  return bestMatch;
}
</script>

<script setup lang="ts">
import { shallowRef, nextTick, inject } from "vue";
import { useI18nNs } from "@/web/i18n";
import { WidgetManager } from "../overlay/interfaces";
import { Host } from "@/web/background/IPC";
import { createVirtualItem, ItemRarity } from "@/parser/ParsedItem";
import { ItemCategory } from "@/parser";

import ItemQuickPrice from "@/web/ui/ItemQuickPrice.vue";
import Widget from "../overlay/Widget.vue";
import UiTimeout from "@/web/ui/UiTimeout.vue";
import ItemSearchCore from "@/web/item-search/ItemSearchCore.vue";

const props = defineProps<{
  config: ItemSearchWidget;
}>();

const wm = inject<WidgetManager>("wm")!;
const { t } = useI18nNs("item_search");

const showTimeout = shallowRef<{ reset: () => void } | null>(null);

nextTick(() => {
  props.config.wmFlags = ["invisible-on-blur"];
});

const { items: starred, addItem, clearItems } = useSelectedItems();

const ocrError = shallowRef("");

Host.onEvent("MAIN->CLIENT::ocr-text", (e) => {
  if (e.target !== "heist-gems") return;
  ocrError.value = e.error ? t(`:ocr_${e.error.replace("-", "_")}`) : "";
  if (e.error) return;

  for (const para of e.paragraphs) {
    const res = fuzzyFindHeistGem(para);
    const gem = res && ITEM_BY_TRANSLATED("GEM", res.name)?.[0];
    if (!gem) continue;
    if (addItem(withPrice(gem))) {
      showTimeout.value?.reset();
      props.config.wmFlags = [];
    }
  }
});

function clearSelectedItems() {
  clearItems();
  props.config.wmFlags = ["invisible-on-blur"];
}

const showSearch = wm.active;

function makeInvisible() {
  props.config.wmFlags = ["invisible-on-blur"];
}

function starredItemClick(e: MouseEvent, item: SelectedItem) {
  const parsed =
    item.info.namespace === "GEM"
      ? createVirtualItem({
          category: ItemCategory.Gem,
          info: item.info,
          gemLevel: 1,
        })
      : item.info.namespace === "UNIQUE"
        ? createVirtualItem({
            rarity: ItemRarity.Unique,
            info: item.info,
          })
        : createVirtualItem({
            rarity: ItemRarity.Normal,
            info: item.info,
          });

  Host.selfDispatch({
    name: "MAIN->CLIENT::item-text",
    payload: {
      clipboard: parsed.rawText,
      item: parsed,
      position: { x: e.clientX, y: e.clientY },
      focusOverlay: true,
      target: "price-check",
    },
  });
}
</script>

<style lang="postcss" module>
.starredItem {
  display: flex;
  flex-direction: column;
  @apply rounded px-1 pb-1 pt-0.5;

  &:hover {
    @apply bg-gray-700;
  }
}

@keyframes starredItemEnter {
  0% {
    @apply bg-transparent;
  }
  50% {
    @apply bg-gray-700;
  }
  100% {
    @apply bg-transparent;
  }
}
.starredItemEnter {
  animation: starredItemEnter 0.8s linear;
}
</style>
