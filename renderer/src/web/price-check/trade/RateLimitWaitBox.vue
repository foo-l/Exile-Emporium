<template>
  <div class="flex flex-col gap-y-1 rounded bg-gray-900 px-2 py-1">
    <p>{{ t(":wait_title") }}</p>
    <p class="text-gray-500">{{ t(":wait_reason") }}</p>
    <p>
      {{
        secondsLeft > 0 ? t(":wait_countdown", [secondsLeft]) : t(":wait_ready")
      }}
    </p>
    <div class="flex justify-end gap-x-1">
      <button class="btn" :disabled="secondsLeft > 0" @click="$emit('retry')">
        {{ t("Retry") }}
      </button>
      <button class="btn" @click="$emit('open-browser')">
        {{ t("Open in browser") }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { toRef } from "vue";
import { useI18nNs } from "@/web/i18n";
import type { RateLimitWaitError } from "./RateLimitWaitError";
import { useRateLimitCountdown } from "./rate-limit-countdown";

const props = defineProps<{ wait: RateLimitWaitError }>();
defineEmits<{ "retry": []; "open-browser": [] }>();

const { t } = useI18nNs("trade_result");
// the countdown only changes this text: nothing is searched when it ends
const secondsLeft = useRateLimitCountdown(toRef(props, "wait"));
</script>
