<template>
  <div class="mr-1 flex shrink-0 items-center gap-x-0.5" role="group">
    <!-- the padding is set here: .btn's own wins over a utility class -->
    <button
      v-for="{ id, icon, name } of CURRENCIES"
      :key="id"
      class="btn flex w-7 items-center justify-center"
      :style="{
        padding: 0,
        // the height of the buttons at the other end of the row
        height: '1.375rem',
        background: isOn(id) ? undefined : 'transparent',
      }"
      :title="t(name)"
      :aria-label="t(name)"
      :aria-pressed="isOn(id)"
      :disabled="loading"
      @click="toggle(id)"
    >
      <!-- max-w-none: the base style would squeeze the picture into a narrower button -->
      <img :src="icon" class="h-5 w-5 max-w-none shrink-0 grayscale" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18nNs } from "@/web/i18n";
import { usePoeninja } from "@/web/background/Prices";
import type { ItemFilters } from "../filters/interfaces";
import { setCurrency } from "./max-price";

type Currency = "exalted" | "chaos" | "divine";

const CURRENCIES: Array<{ id: Currency; icon: string; name: string }> = [
  { id: "exalted", icon: "/images/exa.png", name: ":currency_only_exalted" },
  { id: "chaos", icon: "/images/chaos.png", name: ":currency_only_chaos" },
  { id: "divine", icon: "/images/divine.png", name: ":currency_only_div" },
];

const props = defineProps<{ trade: ItemFilters["trade"]; loading: boolean }>();

const { t } = useI18nNs("online_filter");
const { divineRates } = usePoeninja();

// "exalted_divine" lights both
const isOn = (id: Currency) =>
  props.trade.currency?.split("_").includes(id) ?? false;

/** Only this currency; the one that is alone already goes back to any. */
function toggle(id: Currency) {
  // the filter object of this item, changed in place like its other fields
  setCurrency(
    props.trade,
    props.trade.currency === id ? null : id,
    divineRates.value,
  );
}
</script>
