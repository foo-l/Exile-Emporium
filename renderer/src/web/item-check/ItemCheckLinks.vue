<template>
  <div
    class="flex items-center gap-1 py-1"
    :class="{
      'bg-gray-900': native,
    }"
  >
    <button class="btn flex-1" :title="titles.wiki" @click="openWiki">
      wiki
    </button>
    <button class="btn flex-1" :title="titles.poedb" @click="openPoedb">
      poedb
    </button>
    <button class="btn flex-1" :title="titles.filter" @click="openFilterBlade">
      FilterBlade
    </button>
    <button
      v-if="showCoE"
      class="btn flex-1"
      :title="titles.coe"
      @click="openCoE"
    >
      CoE
    </button>
    <template v-if="native">
      <i class="fa-solid fa-ellipsis-vertical text-gray-600"></i>
      <button
        class="btn flex-1 whitespace-nowrap"
        :title="titles.stash"
        @click="stashSearch"
      >
        {{ t("item.find_in_stash") }}
      </button>
      <button
        v-if="showPrice"
        class="btn flex-1 whitespace-nowrap"
        :title="titles.price"
        :aria-label="titles.price"
        @click="findByPrice"
      >
        <i class="fas fa-dollar text-xs" />
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import type { ParsedItem } from "@/parser";
import { itemIsModifiable } from "@/parser";
import { AppConfig } from "@/web/Config";
import * as actions from "./hotkeyable-actions";
import { withKey } from "./hotkey-title";
import type { ItemCheckWidget } from "./widget";

const props = defineProps<{
  item: ParsedItem;
  native: boolean;
}>();

const { t } = useI18n();

const titles = computed(() => {
  const keys = AppConfig<ItemCheckWidget>("item-check")!;
  return {
    wiki: withKey(t("item.open_on_wiki"), keys.wikiKey),
    poedb: withKey(t("item.open_on_poedb"), keys.poedbKey),
    filter: withKey(t("item.open_on_filterblade"), keys.filterBladeKey),
    coe: withKey(t("item.open_on_craftofexile"), keys.craftOfExileKey),
    // the button has a text; the title only adds the key
    stash: keys.stashSearchKey
      ? withKey(t("item.find_in_stash"), keys.stashSearchKey)
      : undefined,
    price: withKey(t("item.find_same_priced"), keys.samePricedKey),
  };
});

function stashSearch() {
  actions.findSimilarItems(props.item);
}
function openWiki() {
  actions.openWiki(props.item);
}
function openPoedb() {
  actions.openPoedb(props.item);
}
function openCoE() {
  actions.openCoE(props.item);
}
function openFilterBlade() {
  actions.openFilterBlade(props.item);
}

function findByPrice() {
  actions.findSamePricedItems(props.item);
}

const showCoE = computed(() => {
  const { item } = props;
  return item.info.craftable && itemIsModifiable(item);
});

const showPrice = computed(() => props.item.note);
</script>
