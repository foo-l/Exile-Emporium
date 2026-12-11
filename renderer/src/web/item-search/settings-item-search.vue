<template>
  <div class="flex max-w-md flex-col gap-4 p-2">
    <HotkeysGeneric :hotkeys="hotkeys" />
    <div v-if="!config.screenOcrEnabled" class="italic text-gray-500">
      {{ t(":ocr_gems_needs_ocr") }}
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "item_search.name",
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  configProp,
  _configModelValue,
  findWidget,
} from "../settings/utils.js";
import { ItemSearchWidget } from "./widget.js";
import { useI18nNs } from "@/web/i18n";

import HotkeysGeneric, { HotkeySchema } from "../settings/HotkeysGeneric.vue";

const props = defineProps(configProp());
const { t } = useI18nNs("item_search");

const hotkeys = computed<HotkeySchema[]>(() => {
  const widget = findWidget<ItemSearchWidget>("item-search", props.config)!;
  return [
    {
      translationKey: "item_search.ocr_gems_key",
      config: _configModelValue(widget, "ocrGemsKey"),
    },
  ];
});
</script>
