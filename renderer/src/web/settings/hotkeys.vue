<template>
  <div class="max-w-md p-2">
    <div class="mb-2 rounded bg-gray-700 px-2 py-1 leading-none">
      <i class="fas fa-info-circle"></i> {{ t("settings.clear_hotkey") }}
    </div>
    <div class="mb-4 italic text-gray-500">
      {{ t("settings.required_hotkey_legend") }}
    </div>
    <div class="mb-8 flex flex-col gap-4">
      <HotkeysGeneric :hotkeys="hotkeys.slice(0, 1)" />
      <GamepadButton v-model="gamepadPriceCheck" />
      <HotkeysGeneric :hotkeys="hotkeys.slice(1)" />
    </div>
    <div class="mb-8 flex">
      <label class="flex-1">{{ t("settings.stash_scroll") }}</label>
      <div class="flex gap-x-4">
        <ui-radio v-model="stashScroll" :value="true" class="font-poe"
          >Ctrl + MouseWheel</ui-radio
        >
        <ui-radio v-model="stashScroll" :value="false">{{
          t("Disabled")
        }}</ui-radio>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "settings.hotkeys",
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  configProp,
  configModelValue,
  _configModelValue,
  findWidget,
} from "./utils";
import { PriceCheckWidget, DelveGridWidget } from "@/web/overlay/interfaces";
import { ItemCheckWidget } from "../item-check/widget.js";
import type { XpWidget } from "../leveling/widget.js";

import UiRadio from "@/web/ui/UiRadio.vue";
import GamepadButton from "./GamepadButton.vue";
import HotkeysGeneric, { HotkeySchema } from "../settings/HotkeysGeneric.vue";

const props = defineProps(configProp());
const { t } = useI18n();

const hotkeys = computed<HotkeySchema[]>(() => {
  const priceCheckWidget = findWidget<PriceCheckWidget>(
    "price-check",
    props.config,
  )!;
  const itemCheckWidget = findWidget<ItemCheckWidget>(
    "item-check",
    props.config,
  )!;
  const delveGridWidget = findWidget<DelveGridWidget>(
    "delve-grid",
    props.config,
  )!;
  const xpWidget = findWidget<XpWidget>("experience-tracker", props.config)!;
  return [
    {
      translationKey: "price_check.name",
      help: t("settings.price_check_hotkey_help", [
        priceCheckWidget.hotkeyHold,
      ]),
      items: [
        {
          translationKey: "price_check.hotkey",
          config: {
            modKey: _configModelValue(priceCheckWidget, "hotkeyHold"),
            nonModKey: _configModelValue(priceCheckWidget, "hotkey"),
          },
        },
        {
          translationKey: "price_check.hotkey_locked",
          config: _configModelValue(priceCheckWidget, "hotkeyLocked"),
        },
      ],
    },
    {
      translationKey: "settings.overlay",
      config: _configModelValue(props.config, "overlayKey"),
      required: true,
    },
    {
      translationKey: ["map_check.name", "item.info"],
      config: _configModelValue(itemCheckWidget, "hotkey"),
      help: t("settings.item_check_hotkey_help"),
    },
    {
      translationKey: "settings.delve_grid",
      config: _configModelValue(delveGridWidget, "toggleKey"),
    },
    {
      translationKey: "leveling.exp_tracking",
      // a config saved before this key has no such field
      config: {
        get value() {
          return xpWidget.toggleKey ?? null;
        },
        set value(key: string | null) {
          xpWidget.toggleKey = key;
        },
      },
    },
  ];
});

const gamepadPriceCheck = configModelValue(
  () => props.config,
  "gamepadPriceCheck",
);
const stashScroll = configModelValue(() => props.config, "stashScroll");
</script>
