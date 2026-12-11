<template>
  <transition
    enter-active-class="animate__animated animate__fadeIn"
    leave-active-class="animate__animated animate__backOutDown"
  >
    <div :class="$style.widget" v-if="show">
      <div :class="$style.box">
        <div v-if="poe1" class="max-w-md px-4 py-2" role="alert">
          <div class="text-base text-orange-300">{{ t("poe1_window") }}</div>
          <p>{{ t("poe1_window_hint") }}</p>
        </div>
        <div v-else class="px-4 py-2">
          <div class="text-base">Exile Emporium</div>
          <p>{{ t("app_is_ready") }}</p>
          <p v-if="keys.length" class="mt-1 flex gap-4 text-sm">
            <span v-for="key in keys" :key="key.label">
              <kbd :class="$style.keycap">{{ key.shortcut }}</kbd>
              {{ t(key.label) }}
            </span>
          </p>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { shallowRef } from "vue";
import { readyKeys, type ReadyKey } from "./ready-keys";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import type { PriceCheckWidget } from "./widgets";

const READY_CARD_MS = 4000;
const POE1_CARD_MS = 12000;

const { t } = useI18n();

const show = shallowRef(false);
const keys = shallowRef<ReadyKey[]>([]);
const poe1 = shallowRef(false);
let poe1Warned = false;

Host.onEvent("MAIN->OVERLAY::overlay-attached", ({ gameVersion }) => {
  // shown once per run, also when the ready notice is turned off: prices would be wrong without a word
  if (gameVersion === "poe1" && !poe1Warned && !show.value) {
    poe1Warned = true;
    poe1.value = true;
    show.value = true;
    setTimeout(() => {
      show.value = false;
    }, POE1_CARD_MS);
    return;
  }
  if (!show.value && AppConfig().showAttachNotification) {
    poe1.value = false;
    const priceCheck = AppConfig<PriceCheckWidget>("price-check");
    keys.value = readyKeys(
      AppConfig().overlayKey,
      priceCheck?.hotkey ?? null,
      priceCheck?.hotkeyHold ?? "",
    );
    show.value = true;
    setTimeout(() => {
      show.value = false;
    }, READY_CARD_MS);
  }
});
</script>

<style lang="postcss" module>
.widget {
  position: absolute;
  display: flex;
  width: 100%;
  justify-content: center;
  bottom: 20%;
}

.box {
  position: relative;
  display: flex;
  @apply bg-gray-800;
  @apply text-gray-100;
  @apply rounded;
  box-shadow: 0px 0px 1px 2px rgb(255 255 255 / 20%);
}

.keycap {
  @apply rounded border border-gray-500 bg-gray-700 px-1 font-sans;
}

.box::before {
  position: absolute;
  content: "";
  background: url("/images/divine.png") no-repeat top right/contain;
  right: 100%;
  width: 100%;
  height: 100%;
  max-width: 78px;
  @apply mr-2;
  pointer-events: none;
  filter: drop-shadow(2px 4px 6px #000);
}
</style>
