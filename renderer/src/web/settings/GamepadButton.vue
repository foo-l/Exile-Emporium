<template>
  <div class="flex flex-col gap-1">
    <div class="flex items-start gap-1">
      <span class="flex-1">{{ t("settings.gamepad_price_check") }}</span>
      <span v-if="names" class="font-poe">{{ names }}</span>
      <button class="btn" @click="record">
        {{ t("settings.gamepad_price_check_record") }}
      </button>
      <button v-if="names" class="btn" @click="clear">
        {{ t("settings.gamepad_price_check_clear") }}
      </button>
    </div>
    <div v-if="recording" role="status">
      {{
        seen
          ? t("settings.gamepad_price_check_recording")
          : t("settings.gamepad_price_check_none")
      }}
    </div>
    <div class="italic text-gray-500">
      {{ t("settings.gamepad_price_check_help") }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { buttonName, recordStep } from "@/web/gamepad/buttons";

const props = defineProps<{ modelValue: number[] }>();
const emit = defineEmits<{ "update:modelValue": [value: number[]] }>();
const { t } = useI18n();

const recording = ref(false);
const seen = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

const names = computed(() =>
  props.modelValue
    .map((i) => buttonName(i) ?? t("settings.gamepad_button_other", [i]))
    .join(" + "),
);

function stop() {
  clearInterval(timer);
  recording.value = false;
}

function record() {
  stop();
  recording.value = true;
  let held: number[] = [];
  const poll = () => {
    const pads = navigator.getGamepads();
    seen.value = pads.some((pad) => pad !== null);
    const step = recordStep(held, pads);
    held = step.held;
    if (step.done) {
      stop();
      emit("update:modelValue", held);
    }
  };
  poll();
  timer = setInterval(poll, 50);
}

function clear() {
  stop();
  emit("update:modelValue", []);
}

onBeforeUnmount(stop);
</script>
