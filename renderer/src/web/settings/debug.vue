<template>
  <div class="layout-column">
    <div class="p-2 shadow">
      <ui-checkbox v-model="logKeys">{{
        t("settings.debug_hotkeys")
      }}</ui-checkbox>
      <button class="btn mt-2" :disabled="!logs" @click="copyLogs">
        <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" />
        {{ t("settings.debug_copy_log") }}
      </button>
      <div class="mt-2 italic text-gray-500">
        {{
          t("settings.debug_log_help", [
            t("settings.about"),
            t("app.report_bug"),
          ])
        }}
      </div>
    </div>
    <pre class="flex-1 overflow-y-scroll p-2">{{ logs }}</pre>
  </div>
</template>

<script lang="ts">
import { defineComponent, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import { configProp, configModelValue } from "./utils";
import { Host } from "@/web/background/IPC";

export default defineComponent({
  name: "settings.debug",
  components: { UiCheckbox },
  props: configProp(),
  setup(props) {
    const { t } = useI18n();
    const copied = ref(false);
    let resetCopied: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(resetCopied));

    return {
      t,
      copied,
      logs: Host.logs,
      logKeys: configModelValue(() => props.config, "logKeys"),
      async copyLogs() {
        try {
          await navigator.clipboard.writeText(Host.logs.value);
        } catch {
          // the browser refused: the check mark stays away
          copied.value = false;
          return;
        }
        copied.value = true;
        clearTimeout(resetCopied);
        resetCopied = setTimeout(() => (copied.value = false), 2000);
      },
    };
  },
});
</script>
