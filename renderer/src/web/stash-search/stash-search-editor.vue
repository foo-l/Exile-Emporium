<template>
  <div class="max-w-md p-2">
    <input
      class="mb-2 w-48 rounded bg-gray-900 px-1"
      :placeholder="t('widget.title')"
      v-model="title"
    />
    <dnd-container
      tag="div"
      class="flex flex-col gap-y-2"
      v-model="entries"
      item-key="id"
      handle="[data-qa=drag-handle]"
      :animation="200"
      :force-fallback="true"
    >
      <template #item="{ element: entry }">
        <div
          class="grid gap-0.5"
          style="grid-template-columns: auto 1fr auto auto"
        >
          <button
            class="h-6 w-6 cursor-move rounded-l bg-gray-700 leading-none"
            data-qa="drag-handle"
          >
            <i class="fas fa-grip-vertical text-gray-400" />
          </button>
          <div class="col-span-2 flex items-center gap-x-1">
            <input
              v-model="entry.text"
              :placeholder="t('stash_search.search_text')"
              class="min-w-0 flex-1 px-1 leading-6"
              :class="
                entry.text.length > STASH_SEARCH_LIMIT
                  ? 'bg-red-800'
                  : 'bg-gray-900'
              "
            />
            <span
              v-if="entry.text"
              class="whitespace-nowrap text-xs"
              :class="
                entry.text.length > STASH_SEARCH_LIMIT
                  ? 'text-orange-400'
                  : 'text-gray-400'
              "
              >{{ entry.text.length }} / {{ STASH_SEARCH_LIMIT }}</span
            >
          </div>
          <button
            class="h-6 w-6 rounded-r bg-gray-700 leading-none"
            @click="removeEntry(entry.id)"
          >
            <i class="fas fa-times text-gray-400" />
          </button>
          <input
            v-model="entry.name"
            :placeholder="t('stash_search.friendly_name')"
            class="col-start-2 rounded bg-gray-900 px-1 leading-6"
          />
          <hotkey-input v-if="entry.text.trim()" v-model="entry.hotkey" />
        </div>
      </template>
    </dnd-container>
    <button class="btn mt-2" style="min-width: 6rem" @click="addEntry">
      {{ t("Add") }}
    </button>
    <p class="mt-2 text-sm text-gray-400">
      {{ t("stash_search.heading_hint") }}
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import DndContainer from "vuedraggable";
import HotkeyInput from "../settings/HotkeyInput.vue";
import { configProp, configModelValue } from "../settings/utils.js";
import type { StashSearchWidget } from "./widget.js";
import { STASH_SEARCH_LIMIT } from "./defaults.js";

export default defineComponent({
  name: "stash_search.name",
  components: { DndContainer, HotkeyInput },
  props: configProp<StashSearchWidget>(),
  setup(props) {
    const { t } = useI18n();

    return {
      t,
      STASH_SEARCH_LIMIT,
      title: configModelValue(() => props.configWidget, "wmTitle"),
      entries: configModelValue(() => props.configWidget, "entries"),
      removeEntry(id: number) {
        props.configWidget.entries = props.configWidget.entries.filter(
          (_) => _.id !== id,
        );
      },
      addEntry() {
        props.configWidget.entries.push({
          id: Math.max(0, ...props.configWidget.entries.map((_) => _.id)) + 1,
          text: "",
          name: "",
          hotkey: null,
        });
      },
    };
  },
});
</script>
