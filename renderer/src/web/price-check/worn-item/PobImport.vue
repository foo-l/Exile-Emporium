<template>
  <div>
    <div class="mb-1">{{ t(":import_title") }}</div>
    <div class="mb-1 italic text-gray-500">{{ t(":import_hint") }}</div>
    <textarea
      v-model="code"
      rows="3"
      spellcheck="false"
      :aria-label="t(':import_title')"
      class="mb-1 block w-full rounded bg-gray-900 p-2 font-mono"
    />
    <button class="btn" :disabled="!code.trim()" @click="importCode">
      {{ t(":import") }}
    </button>
    <div v-if="error" class="mt-1 text-red-500">{{ t(error) }}</div>
    <template v-if="found.length">
      <div
        v-for="(entry, idx) of found"
        :key="idx"
        class="flex items-baseline gap-x-2 px-1 odd:bg-gray-800 even:bg-gray-700"
      >
        <div class="min-w-0 flex-1">
          <template v-if="entry.item">{{ entry.item.name }}</template>
          <span v-else class="text-gray-500">{{ t(entry.reason!) }}</span>
          <span v-if="entry.unread" class="text-gray-500">
            {{ t(":import_unread", [entry.unread]) }}</span
          >
        </div>
        <div class="text-gray-500">{{ t(SLOT_LABEL[entry.slot]) }}</div>
      </div>
      <div class="mt-1 italic text-gray-500">{{ t(":import_save") }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef } from "vue";
import { useI18nNs } from "@/web/i18n";
import { importBuild, type SlotImport } from "./pob-import";
import { SLOT_LABEL } from "./worn-items";

const emit = defineEmits<{ imported: [found: SlotImport[]] }>();

const { t } = useI18nNs("worn_item");

const code = ref("");
const error = ref<string | null>(null);
const found = shallowRef<SlotImport[]>([]);

async function importCode() {
  const result = await importBuild(code.value, Date.now());
  error.value = result.isErr() ? result.error : null;
  found.value = result.unwrapOr([]);
  emit("imported", found.value);
}
</script>
