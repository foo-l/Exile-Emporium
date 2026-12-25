<template>
  <div :class="$style.titlebar">
    <slot />
    <button
      @click="emit('click')"
      class="truncate"
      :title="titleHint"
      :aria-label="titleHint ? `${title}, ${titleHint}` : undefined"
    >
      {{ title }}<i v-if="titleHint" class="fas fa-chevron-down ml-1 text-xs" />
    </button>
    <button
      @click.stop="emit('close')"
      tabindex="-1"
      :class="[$style.button, $style.close]"
      :title="t('Close')"
      :aria-label="t('Close')"
    >
      <i class="fas fa-window-close"></i>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n";

defineProps<{
  title?: string;
  /** what the title button does; also marks it as a button with a caret */
  titleHint?: string;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  (e: "click" | "close"): void;
}>();
</script>

<style lang="postcss" module>
.titlebar {
  @apply bg-gray-900 text-gray-500;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 1.5rem;
  line-height: 1.5rem;

  button {
    @apply px-2 pt-px;

    &:hover {
      @apply text-gray-400;
      background: linear-gradient(
        to top,
        theme("colors.gray.900"),
        theme("colors.gray.700")
      );
    }

    &.close:hover {
      @apply text-red-200;
      background: theme("colors.red.500");
    }
  }
}

:global(.large-controls) .titlebar {
  height: auto;
}
</style>
