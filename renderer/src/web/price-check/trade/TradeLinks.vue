<template>
  <div class="flex gap-px">
    <template v-if="builtin">
      <button
        @click="open(false)"
        @contextmenu.prevent="copy"
        :title="t('trade_result.open_builtin')"
        class="rounded-l bg-gray-700 px-2 text-gray-400 hover:bg-gray-600 hover:text-gray-100 active:bg-gray-800"
      >
        {{ copied ? t("trade_result.copied") : t(text) }}
      </button>
      <button
        @click="open(true)"
        @contextmenu.prevent="copy"
        :title="t('trade_result.open_external')"
        :aria-label="t('trade_result.open_external')"
        class="rounded-r bg-gray-700 px-2 text-gray-400 hover:bg-gray-600 hover:text-gray-100 active:bg-gray-800"
      >
        <i class="fas fa-external-link-alt text-xs" />
      </button>
    </template>
    <button
      v-else
      @click="open(true)"
      @contextmenu.prevent="copy"
      :title="t('trade_result.open_external')"
      class="rounded bg-gray-700 px-2 text-gray-400 hover:bg-gray-600 hover:text-gray-100 active:bg-gray-800"
    >
      {{ copied ? t("trade_result.copied") : t(text) }}
      <i class="fas fa-external-link-alt text-xs" />
    </button>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  inject,
  computed,
  ref,
  onUnmounted,
} from "vue";
import { useI18n } from "vue-i18n";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/widgets";

const COPIED_MS = 1000;

export default defineComponent({
  props: {
    getLink: {
      type: Function as PropType<() => string>,
      required: true,
    },
    text: {
      type: String,
      default: "trade_result.trade",
    },
  },
  setup(props) {
    const showBrowser = inject<(url: string) => void>("builtin-browser")!;
    const { t } = useI18n();
    const copied = ref(false);
    let copiedTimer: ReturnType<typeof setTimeout> | undefined;
    onUnmounted(() => clearTimeout(copiedTimer));

    return {
      t,
      copied,
      builtin: computed(() => {
        if (!Host.isElectron) return false;
        const priceCheck = AppConfig("price-check") as PriceCheckWidget;
        return priceCheck.builtinBrowser;
      }),
      async copy() {
        try {
          await navigator.clipboard.writeText(props.getLink());
        } catch {
          // the browser refused: "Copied" stays away
          return;
        }
        copied.value = true;
        clearTimeout(copiedTimer);
        copiedTimer = setTimeout(() => (copied.value = false), COPIED_MS);
      },
      open(isExternal: boolean) {
        const link = props.getLink();
        if (isExternal) {
          window.open(link);
        } else {
          showBrowser(link);
        }
      },
    };
  },
});
</script>
