<template>
  <div class="flex max-w-md flex-col gap-4 p-2">
    <HotkeysGeneric :hotkeys="hotkeys" />
    <div>
      <UiCheckbox v-model="recordSplits">{{
        t("stopwatch.record_splits")
      }}</UiCheckbox>
      <UiCheckbox v-model="showMapSession">{{
        t("stopwatch.show_map_session")
      }}</UiCheckbox>
      <div v-if="!config.readClientLog" class="italic text-gray-500">
        {{ t("stopwatch.needs_log") }}
      </div>
    </div>
    <button
      class="btn self-start"
      :disabled="!Object.keys(configWidget.splitBests ?? {}).length"
      @click="clearBests"
    >
      {{ t("stopwatch.clear_bests") }}
    </button>
  </div>
</template>

<script lang="ts">
export default {
  name: "stopwatch.name",
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  configModelValue,
  configProp,
  _configModelValue,
} from "../settings/utils.js";
import type { StopwatchWidget } from "@/web/overlay/interfaces";

import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import HotkeysGeneric, { HotkeySchema } from "../settings/HotkeysGeneric.vue";

const props = defineProps(configProp<StopwatchWidget>());
const { t } = useI18n();
const recordSplits = configModelValue(() => props.configWidget, "recordSplits");
const showMapSession = configModelValue(
  () => props.configWidget,
  "showMapSession",
);

// null on this copy says "cleared" to the save, which else keeps the live times
function clearBests() {
  (props.configWidget as { splitBests: unknown }).splitBests = null;
}

const hotkeys = computed<HotkeySchema[]>(() => [
  {
    translationKey: "stopwatch.toggle_key",
    config: _configModelValue(props.configWidget, "toggleKey"),
  },
  {
    translationKey: "stopwatch.reset_key",
    config: _configModelValue(props.configWidget, "resetKey"),
  },
]);
</script>
