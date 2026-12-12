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
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import { configProp, configModelValue } from "./utils";
import { Host } from "@/web/background/IPC";
import { useCopyFeedback } from "./copy-feedback";

export default defineComponent({
  name: "settings.debug",
  components: { UiCheckbox },
  props: configProp(),
  setup(props) {
    const { t } = useI18n();
    const { copied, copy } = useCopyFeedback();

    return {
      t,
      copied,
      logs: Host.logs,
      logKeys: configModelValue(() => props.config, "logKeys"),
      copyLogs: () => copy(Host.logs.value),
    };
  },
});
</script>
