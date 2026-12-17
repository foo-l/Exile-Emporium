<template>
  <div class="mr-1 flex shrink-0 items-center" role="group">
    <button
      v-for="{ id, icon, name } of CURRENCIES"
      :key="id"
      class="btn flex items-center px-1.5"
      :style="{ background: isOn(id) ? undefined : 'transparent' }"
      :title="t(name)"
      :aria-label="t(name)"
      :aria-pressed="isOn(id)"
      :disabled="loading"
      @click="toggle(id)"
    >
      <img
        :src="icon"
        class="trade-bulk-currency-icon"
        style="margin-right: -0.4375rem"
      />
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
