<template>
  <Widget :config="config" move-handles="corners" :inline-edit="false">
    <div
      class="widget-default-style flex min-h-0 flex-col overflow-y-auto p-1"
      style="min-width: 5rem"
    >
      <div class="flex items-center justify-between gap-4 p-1 text-gray-100">
        <span class="truncate">{{
          config.wmTitle || t("stash_search.name")
        }}</span>
        <ui-toggle v-if="hasHotkeys" v-model="config.enableHotkeys">{{
          t("stash_search.enable_keys")
        }}</ui-toggle>
      </div>
      <div class="flex min-h-0 gap-x-1 overflow-auto">
        <div
          v-for="column in columns"
          :key="column[0].id"
          class="flex flex-col gap-y-1"
        >
          <template v-for="entry in column" :key="entry.id">
            <button
              v-if="entry.text.trim()"
              @click="stashSearch(entry.text)"
              :title="entry.text"
              :class="$style.searchBtn"
            >
              <span>{{ entry.name || entry.text }}</span>
              <span
                v-if="entry.hotkey && config.enableHotkeys"
                :class="$style.hotkey"
                >{{ entry.hotkey }}</span
              >
            </button>
            <div v-else :class="$style.heading">{{ entry.name }}</div>
          </template>
        </div>
      </div>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec } from "../overlay/interfaces.js";
import type { StashSearchWidget } from "./widget.js";
import { columnsOf, SHIPPED_SEARCHES } from "./defaults.js";

export default {
  widget: {
    type: "stash-search",
    instances: "multi",
    trNameKey: "stash_search.name",
    defaultInstances: (): StashSearchWidget[] =>
      SHIPPED_SEARCHES.map(({ title, entries, anchor }) => ({
        wmId: 0,
        wmType: "stash-search",
        wmTitle: title,
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["invisible-on-blur"],
        anchor: { pos: "tl", ...anchor },
        enableHotkeys: true,
        entries: entries(),
      })),
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { inject, computed, watch } from "vue";
import { useI18n } from "vue-i18n";
import { MainProcess } from "@/web/background/IPC";
import { pushHostConfig } from "@/web/Config";
import type { WidgetManager } from "../overlay/interfaces.js";

import Widget from "../overlay/Widget.vue";
import UiToggle from "@/web/ui/UiToggle.vue";

const props = defineProps<{
  config: StashSearchWidget;
}>();

const wm = inject<WidgetManager>("wm")!;

if (props.config.wmFlags[0] === "uninitialized") {
  props.config.wmFlags = ["invisible-on-blur"];
  props.config.anchor = {
    pos: "tl",
    x: Math.random() * (40 - 20) + 20,
    y: Math.random() * (40 - 20) + 20,
  };
  props.config.enableHotkeys = true;
  props.config.entries = [
    {
      id: 1,
      text: "Currency",
      name: "",
      hotkey: null,
    },
  ];
  wm.show(props.config.wmId);
}

function stashSearch(text: string) {
  MainProcess.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "stash-search", text },
  });
}

const hasHotkeys = computed(() =>
  props.config.entries.some((entry) => entry.hotkey != null),
);

const columns = computed(() => columnsOf(props.config.entries));

watch(
  () => props.config.enableHotkeys,
  () => {
    pushHostConfig();
  },
);

const { t } = useI18n();
</script>

<style lang="postcss" module>
.searchBtn {
  flex-shrink: 0;
  @apply rounded;
  @apply max-w-[13rem];
  @apply px-2 py-1.5 leading-4;
  @apply bg-gray-800 text-gray-100;
  text-align: left;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  &:hover {
    @apply bg-gray-700;
  }
}

.heading {
  flex-shrink: 0;
  @apply max-w-[13rem] truncate;
  @apply px-2 pt-1 leading-4;
  @apply text-sm text-gray-400;
}

.hotkey {
  text-align: center;
  display: inline-block;
  @apply bg-gray-400 text-black;
  @apply rounded;
  @apply ml-1 px-1;
}
</style>
