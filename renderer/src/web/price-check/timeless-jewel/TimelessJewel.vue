<template>
  <section
    class="mb-2 shrink-0 rounded bg-gray-900 px-2 py-1"
    :aria-label="t(':title')"
  >
    <div class="flex items-baseline justify-between gap-x-2">
      <span>{{ t(":title") }}</span>
      <span class="text-gray-500"
        >{{ jewel.seed }}, {{ jewel.conqueror.name }}</span
      >
    </div>
    <div v-if="failed">{{ t(":failed") }}</div>
    <div v-else-if="timelessData && !sockets">{{ t(":unknown_number") }}</div>
    <template v-else-if="sockets">
      <input
        v-model="widget.timelessWanted"
        type="text"
        maxlength="200"
        class="my-1 w-full rounded bg-gray-800 px-2 py-1 font-sans"
        :placeholder="t(':wanted')"
        :aria-label="t(':wanted')"
        :title="t(':wanted_title')"
      />
      <div v-if="noneFound" class="font-sans">{{ t(":none_wanted") }}</div>
      <ul
        ref="list"
        class="max-h-60 space-y-1 overflow-y-auto font-sans leading-tight"
      >
        <li v-for="socket of shown" :key="socket.id">
          <div class="flex items-baseline gap-x-2">
            <button
              type="button"
              class="w-4 shrink-0 text-xs"
              :class="isPinned(socket.id) ? 'text-yellow-500' : 'text-gray-500'"
              :aria-pressed="isPinned(socket.id)"
              :aria-label="t(':pin', [socket.name])"
              :title="t(':pin', [socket.name])"
              @click="togglePin(socket.id)"
            >
              <i class="fas fa-thumbtack" />
            </button>
            <span class="font-bold">{{ t(":by", [socket.name]) }}</span>
            <span class="text-xs text-gray-500">{{ socket.near }}</span>
          </div>
          <ul class="pl-6">
            <li
              v-for="(notable, idx) of socket.notables"
              :key="idx"
              :title="notable.stats.join('\n')"
            >
              <span class="text-gray-500"
                >{{ notable.from
                }}{{ notable.oracle ? " (Oracle)" : "" }} → </span
              ><span :class="{ 'text-yellow-500': notable.wanted }">{{
                notable.to
              }}</span>
            </li>
            <li
              v-for="keystone of socket.keystones"
              :key="keystone"
              :title="jewel.conqueror.stats"
            >
              <span class="text-gray-500">{{ keystone }} → </span
              >{{ jewel.conqueror.keystone }}
            </li>
          </ul>
        </li>
      </ul>
      <div class="mt-1 text-xs text-gray-500">
        <i18n-t keypath="timeless_jewel.credit" tag="span">
          <a :href="SOURCE" target="_blank" class="underline">FrZRyZe</a>
        </i18n-t>
        {{ " " }}
        <i18n-t keypath="timeless_jewel.rank" tag="span">
          <a :href="BUILD_PLANNER" target="_blank" class="underline"
            >Solved Exile</a
          >
        </i18n-t>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import { AppConfig } from "@/web/Config";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import {
  conqueredSockets,
  loadTimeless,
  orderSockets,
  timelessData,
  type TimelessJewel,
} from "./timeless";

// the licence of the calculation asks for a visible credit with this link
const SOURCE = "https://github.com/FrZRyZe/poe2-timeless-jewels";
const BUILD_PLANNER = "https://app.solvedexile.com/poe2?timeless=1";

const props = defineProps<{ jewel: TimelessJewel }>();
const emit = defineEmits<{ grown: [] }>();
const { t } = useI18nNs("timeless_jewel");

const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);

const failed = ref(false);
watch(
  () => props.jewel,
  async () => {
    failed.value = false;
    if (timelessData.value) return;
    try {
      await loadTimeless();
      // the card grew: what was scrolled to is further down now
      await nextTick();
      emit("grown");
    } catch (e) {
      console.error(e);
      failed.value = true;
    }
  },
  { immediate: true },
);

const sockets = computed(
  () =>
    timelessData.value &&
    conqueredSockets(
      timelessData.value,
      props.jewel,
      widget.value.timelessWanted,
    ),
);
const hasWords = computed(() => /[^\s,]/.test(widget.value.timelessWanted));
const noneFound = computed(
  () =>
    hasWords.value &&
    !sockets.value?.some((socket) => socket.hits || socket.located),
);
const shown = computed(() =>
  orderSockets(
    sockets.value ?? [],
    widget.value.timelessSockets,
    hasWords.value,
  ),
);

// the best sockets are at the top of a new list
const list = ref<HTMLElement>();
watch(
  () => [props.jewel, widget.value.timelessWanted],
  () => {
    if (list.value) list.value.scrollTop = 0;
  },
);

const isPinned = (id: number) => widget.value.timelessSockets.includes(id);

function togglePin(id: number) {
  const pinned = widget.value.timelessSockets;
  widget.value.timelessSockets = isPinned(id)
    ? pinned.filter((other) => other !== id)
    : [...pinned, id];
}
</script>
