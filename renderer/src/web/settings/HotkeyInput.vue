<template>
  <input
    @keyup="handleKeyup"
    @keydown.prevent="refusal = null"
    @focus="focused = true"
    @blur="onBlur"
    :placeholder="
      focused
        ? (refusal ?? t('settings.press_key'))
        : modelValue || t('settings.no_key')
    "
    :title="duplicate ? t('settings.hotkey_duplicate') : undefined"
    :aria-label="
      duplicate ? `${modelValue}, ${t('settings.hotkey_duplicate')}` : undefined
    "
    :class="{
      'placeholder-red-400':
        (required && !modelValue) || (duplicate && !focused),
    }"
    class="font-poe rounded border border-transparent bg-gray-900 px-1 text-center focus:border-gray-300"
  />
</template>

<script lang="ts">
import { computed, defineComponent, inject, PropType, ref } from "vue";
import { useI18n } from "vue-i18n";
import { KeyToCode, hotkeyToString } from "@ipc/KeyToCode";
import { DUPLICATE_HOTKEYS } from "./duplicate-hotkeys";

export default defineComponent({
  emits: ["update:modelValue"],
  props: {
    modelValue: {
      type: String as PropType<string | null>,
      default: null,
    },
    noModKeys: {
      type: Boolean,
      default: false,
    },
    required: {
      type: Boolean,
      default: false,
    },
    // the hold key in front of a field that holds only the other key
    holdKey: {
      type: String as PropType<string | null>,
      default: null,
    },
  },
  setup(props, ctx) {
    const { t } = useI18n();
    const focused = ref(false);
    // why the last key was refused; shown until the next key press or blur
    const refusal = ref<string | null>(null);
    const duplicates = inject(DUPLICATE_HOTKEYS, undefined);
    const duplicate = computed(() => {
      if (!props.modelValue) return false;
      const shortcut = props.holdKey
        ? `${props.holdKey} + ${props.modelValue}`
        : props.modelValue;
      return duplicates?.value.has(shortcut) ?? false;
    });

    return {
      t,
      focused,
      refusal,
      duplicate,
      onBlur() {
        focused.value = false;
        refusal.value = null;
      },
      handleKeyup(e: KeyboardEvent) {
        e.preventDefault();
        e.stopPropagation();

        if (e.code === "Backspace") {
          if (!props.required) {
            ctx.emit("update:modelValue", null);
          }
          return;
        }

        let { code, ctrlKey, shiftKey, altKey } = e;

        if (code.startsWith("Key")) {
          code = code.slice("Key".length);
        } else if (code.startsWith("Digit")) {
          code = code.slice("Digit".length);
        } else if (e.key === "Cancel" && code === "Pause") {
          code = "Cancel";
        }

        if ((KeyToCode as Record<string, number>)[code]) {
          // beside the hold-key buttons the field takes the key alone
          const mods = !props.noModKeys;
          code = hotkeyToString(
            [code],
            mods && ctrlKey,
            mods && shiftKey,
            mods && altKey,
          );
          if (code.includes("F12")) {
            refusal.value = t("settings.hotkey_not_allowed", ["F12"]);
            return;
          }
          ctx.emit("update:modelValue", code);
        }
      },
    };
  },
});
</script>
