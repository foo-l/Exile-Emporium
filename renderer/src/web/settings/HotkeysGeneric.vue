<template>
  <div v-for="itemOrGroup of hotkeys" class="flex flex-col gap-1">
    <template v-if="'items' in itemOrGroup">
      <div>{{ t(itemOrGroup.translationKey) }}</div>
      <div class="flex flex-col gap-2 pl-4 text-gray-500">
        <SettingsHotkey v-for="item in itemOrGroup.items" :schema="item" />
      </div>
    </template>
    <SettingsHotkey v-else :schema="itemOrGroup" />
    <div v-if="itemOrGroup.help" class="italic text-gray-500">
      {{ itemOrGroup.help }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

import SettingsHotkey, {
  HotkeySchema as SingleHotkey,
} from "../settings/SettingsHotkey.vue";

export type HotkeySchema = SingleHotkey | HotkeyGroup;

interface HotkeyGroup {
  readonly translationKey: string;
  readonly items: SingleHotkey[];
  // a line of help under the group
  readonly help?: string;
}

defineProps<{
  hotkeys: readonly HotkeySchema[];
}>();

const { t } = useI18n();
</script>
