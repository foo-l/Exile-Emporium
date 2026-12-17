<template>
  <div class="flex flex-col gap-0.5 py-1" :aria-label="entry.name">
    <div class="flex items-center gap-1">
      <span
        class="min-w-0 flex-1 truncate"
        :class="entry.rarity ? RARITY_CLASS[entry.rarity] : 'text-gray-100'"
        :title="entry.name"
        >{{ entry.name }}</span
      >
      <button class="btn" :disabled="checking" @click="check">
        {{ t(":check") }}
      </button>
      <trade-links :get-link="link" />
      <button
        class="rounded bg-gray-700 px-2 text-gray-400 hover:bg-gray-600 hover:text-gray-100"
        :title="t(':remove')"
        :aria-label="t(':remove')"
        @click="$emit('remove')"
      >
        <i class="fas fa-times" />
      </button>
    </div>
    <div
      v-if="details"
      class="truncate font-sans text-sm text-gray-500"
      :title="details"
    >
      {{ details }}
    </div>
    <div class="font-sans text-sm text-gray-400">
      <template v-if="checking">{{ t(":checking") }}</template>
      <template v-else>
        <div>{{ lastText }}</div>
        <div v-if="change">{{ change }}</div>
      </template>
    </div>
    <rate-limit-wait-box
      v-if="rateLimitWait"
      class="text-sm"
      :wait="rateLimitWait"
      @retry="check"
      @open-browser="openLink"
    />
    <div v-else-if="error" class="rounded bg-gray-900 px-2 py-1 text-sm">
      <trade-site-error-text v-if="siteError" :error="siteError" />
      <p v-else>{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { DateTime } from "luxon";
import { useI18nNs } from "@/web/i18n";
import { luxonLocale } from "@/web/luxon-locale";
import { useLeagues } from "@/web/background/Leagues";
import { RARITY_CLASS, entryTimeFormat } from "@/web/price-check/history";
import { getTradeEndpoint } from "@/web/price-check/trade/common";
import TradeLinks from "@/web/price-check/trade/TradeLinks.vue";
import RateLimitWaitBox from "@/web/price-check/trade/RateLimitWaitBox.vue";
import TradeSiteErrorText from "@/web/price-check/trade/TradeSiteErrorText.vue";
import { RateLimitWaitError } from "@/web/price-check/trade/RateLimitWaitError";
import { TradeSiteError } from "@/web/price-check/trade/TradeSiteError";
import {
  priceChange,
  type SavedSearch,
  type SearchCheck,
} from "./saved-search";
import { checkSavedSearch } from "./check";

const props = defineProps<{ entry: SavedSearch }>();
const emit = defineEmits<{ checked: [check: SearchCheck]; remove: [] }>();

const { t } = useI18nNs("saved_searches");
const { locale } = useI18n();
const leagues = useLeagues();

// each row has its own state: one failing row leaves the others alone
const checking = shallowRef(false);
const error = shallowRef<string | null>(null);
const rateLimitWait = shallowRef<RateLimitWaitError | null>(null);
const siteError = shallowRef<TradeSiteError | null>(null);

const details = computed(() =>
  [
    ...props.entry.stats,
    props.entry.league !== leagues.selectedId.value ? props.entry.league : null,
  ]
    .filter(Boolean)
    .join(", "),
);

function when(time: number) {
  return DateTime.fromMillis(time)
    .setLocale(luxonLocale(locale.value))
    .toLocaleString(
      entryTimeFormat(time, Date.now()) === "time"
        ? DateTime.TIME_SIMPLE
        : DateTime.DATE_SHORT,
    );
}

const lastText = computed(() => {
  const last = props.entry.checks[0];
  if (!last) return t(":not_checked");
  const price = last.price
    ? t(last.typical ? ":typical" : ":cheapest", [
        `${last.price.amount} ${last.price.currency}`,
      ])
    : t(":no_listings");
  const total = `${last.total}${last.inexact ? "+" : ""}`;
  return `${price} · ${t(":matched", [total, when(last.time)])}`;
});

const change = computed(() => {
  const result = priceChange(props.entry.checks);
  if (!result) return null;
  return result.changed ? result.text : t(":unchanged");
});

function link() {
  return `https://${getTradeEndpoint()}/trade2/search/poe2/${props.entry.league}?q=${JSON.stringify(props.entry.request)}`;
}

function openLink() {
  window.open(link());
}

async function check() {
  if (checking.value) return;
  checking.value = true;
  error.value = null;
  rateLimitWait.value = null;
  siteError.value = null;
  try {
    emit("checked", await checkSavedSearch(props.entry));
  } catch (err) {
    error.value = (err as Error).message;
    if (err instanceof RateLimitWaitError) rateLimitWait.value = err;
    if (err instanceof TradeSiteError) siteError.value = err;
  } finally {
    checking.value = false;
  }
}
</script>
