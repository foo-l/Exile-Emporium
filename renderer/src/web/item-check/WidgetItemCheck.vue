<template>
  <Widget
    :config="{ ...config, anchor }"
    move-handles="none"
    :removable="false"
    :inline-edit="false"
  >
    <template v-if="item">
      <MapCheck v-if="isMapLike" :item="item" :config="config.maps" />
      <ItemInfo v-else :item="item" />
    </template>
    <div
      v-else-if="parseError"
      class="border-4 border-gray-900 bg-gray-800 text-gray-200"
      style="min-width: 20rem; max-width: min(100vw - var(--game-panel), 30rem)"
    >
      <ui-error-box class="m-4">
        <template #name>{{ t(parseError.name) }}</template>
        <p>
          {{
            parseError.format
              ? t(parseError.message, parseError.format)
              : t(parseError.message)
          }}
        </p>
      </ui-error-box>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "../overlay/interfaces";
import type { ItemCheckWidget } from "./widget.js";

export default {
  widget: {
    type: "item-check",
    instances: "single",
    initInstance: (): ItemCheckWidget => {
      return {
        wmId: 0,
        wmType: "item-check",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["hide-on-blur", "menu::skip"],
        hotkey: null,
        wikiKey: null,
        poedbKey: null,
        craftOfExileKey: null,
        filterBladeKey: null,
        stashSearchKey: null,
        samePricedKey: null,
        samePricedType: "both",
        maps: {
          profile: 1,
          showNewStats: false,
          selectedStats: [
            { matcher: "#% maximum Player Resistances", decision: "w--" },
          ],
        },
      };
    },
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed, inject, ref } from "vue";
import { useI18n } from "vue-i18n";
import { MainProcess } from "@/web/background/IPC";
import { ItemCategory, ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import { registerActions } from "./hotkeyable-actions";
import type { WidgetManager } from "../overlay/interfaces";

import Widget from "../overlay/Widget.vue";
import MapCheck from "../map-check/MapCheck.vue";
import ItemInfo from "./ItemInfo.vue";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import { toParseError, type ParseError } from "./parse-error";

const props = defineProps<{
  config: ItemCheckWidget;
}>();

const wm = inject<WidgetManager>("wm")!;

const checkPosition = ref({ x: 1, y: 1 });
const item = ref<ParsedItem | null>(null);
const parseError = ref<ParseError | null>(null);
const { t } = useI18n();

registerActions();

MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
  if (e.target !== "item-check") return;

  checkPosition.value = e.position;
  const parsed = parseClipboard(e.clipboard);
  item.value = parsed.isOk() ? parsed.value : null;
  parseError.value = parsed.isErr()
    ? toParseError(parsed.error, e.clipboard)
    : null;
  wm.show(props.config.wmId);
});

props.config.wmWants = "hide";

const anchor = computed(() => {
  const width = wm.size.value.width;
  const poePanelWidth = wm.poePanelWidth.value;

  const side =
    checkPosition.value.x > window.screenX + width / 2 ? "inventory" : "stash";

  return {
    pos: side === "stash" ? "cl" : "cr",
    y: 50,
    x:
      side === "stash"
        ? (poePanelWidth / width) * 100
        : ((width - poePanelWidth) / width) * 100,
  };
});

const isMapLike = computed(() => {
  if (!item.value) return false;
  const {
    category,
    rarity,
    info: { refName },
  } = item.value;
  return (
    (category === ItemCategory.Map && rarity !== ItemRarity.Unique) ||
    category === ItemCategory.HeistContract ||
    category === ItemCategory.HeistBlueprint ||
    category === ItemCategory.Invitation ||
    refName === "Expedition Logbook"
  );
});
</script>
