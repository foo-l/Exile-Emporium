<template>
  <widget
    :config="config"
    :hideable="false"
    :removable="false"
    move-handles="corners"
    v-slot="{ isEditing }"
  >
    <div class="widget-default-style">
      <div
        class="flex items-center gap-1 p-1 text-base"
        :class="{ 'flex-wrap': largeControls }"
      >
        <template v-for="widget in widgets" :key="widget.wmId">
          <button
            @click="toggle(widget)"
            :aria-label="widget.name"
            :title="widget.name"
            :class="
              widget.wmWants === 'show' ? 'border-gray-500' : 'border-gray-800'
            "
            class="whitespace-nowrap rounded border bg-gray-800 p-2 leading-none text-gray-100"
          >
            <i
              v-if="widget.icon"
              class="fas align-bottom"
              :class="widget.icon"
            />
            <template v-if="widget.title">{{ widget.title }}</template>
            <span v-else-if="largeControls" class="ml-1">{{
              widget.label
            }}</span>
          </button>
        </template>
        <ui-popover :trigger="popoverTrigger">
          <template #target>
            <button
              class="rounded px-2 py-1 leading-none text-gray-500"
              :aria-label="t(':more')"
              :title="t(':more')"
            >
              <i class="fas fa-ellipsis-h"></i>
            </button>
          </template>
          <template #content>
            <div class="flex flex-col justify-center text-base">
              <div
                class="select-none whitespace-nowrap px-1 text-sm text-gray-500"
              >
                {{ t(":add") }}
              </div>
              <button
                v-for="spec in instantiableWidgets"
                :key="spec.type"
                class="whitespace-nowrap rounded px-1 text-left hover:bg-gray-400"
                @click="createOfType(spec.type)"
              >
                {{ t(spec.trNameKey ?? spec.type) }}
              </button>
            </div>
          </template>
        </ui-popover>
      </div>
      <div v-if="isEditing" class="whitespace-nowrap px-2 pb-1 text-gray-100">
        <ui-toggle v-model="config.alwaysShow">{{
          t(":always_show")
        }}</ui-toggle>
      </div>
      <div v-else class="flex flex-col gap-1 px-1 pb-1">
        <textarea
          ref="manualItemTextElement"
          v-model="manualItemText"
          class="block w-full min-w-72 resize-y rounded bg-gray-700 px-2 py-1.5"
          rows="3"
          spellcheck="false"
          :placeholder="t(':paste_item_text', [pasteKey])"
          @keydown.ctrl.enter.prevent="handleItemPaste"
          @keydown.meta.enter.prevent="handleItemPaste"
          @paste="handlePicturePaste"
          @dragover="allowFileDrop"
          @drop="handlePictureDrop"
        ></textarea>
        <!-- w-0 min-w-full: a long line wraps instead of widening the menu -->
        <div
          v-if="pictureLine"
          role="status"
          class="w-0 min-w-full text-sm text-orange-400"
        >
          {{ t(pictureLine) }}
        </div>
        <div class="flex justify-end">
          <button
            class="rounded bg-gray-800 px-2 py-1 text-gray-100 disabled:text-gray-500"
            :disabled="!manualItemText.trim()"
            :aria-label="t('price_check.name')"
            :title="t('price_check.name')"
            @click="handleItemPaste"
          >
            <i class="fas fa-search mr-1" />{{ t("price_check.name") }}
          </button>
        </div>
        <!-- w-0 min-w-full: as wide as the menu, so a long name is cut instead of widening it -->
        <div v-if="history" class="flex w-0 min-w-full flex-col">
          <div class="flex items-baseline justify-between gap-2">
            <div class="text-sm text-gray-500">{{ t(":history") }}</div>
            <button
              v-if="history.length"
              class="rounded px-1 text-sm text-gray-500 hover:bg-gray-800"
              @click="clearHistory"
            >
              {{ t(":history_clear") }}
            </button>
          </div>
          <div v-if="!history.length" class="text-sm text-gray-500">
            {{ t(":history_empty") }}
          </div>
          <button
            v-for="row in history"
            :key="row.text"
            class="flex w-full gap-2 rounded px-1 text-left hover:bg-gray-800"
            :title="row.name"
            @click="checkAgain(row.text, $event)"
          >
            <span class="min-w-0 flex-1 truncate" :class="row.nameClass">{{
              row.name
            }}</span>
            <span class="shrink-0 tabular-nums text-gray-500">{{
              row.time
            }}</span>
          </button>
        </div>
      </div>
    </div>
  </widget>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, inject, ref } from "vue";
import UiToggle from "@/web/ui/UiToggle.vue";
import UiPopover from "@/web/ui/Popover.vue";
import {
  Widget as IWidget,
  WidgetManager,
  WidgetMenu,
  WidgetSpec,
} from "./interfaces";
import { isWidgetEnabled, registry } from "./widget-registry";
import { Host } from "@/web/background/IPC";
import Widget from "./Widget.vue";
import { useI18nNs } from "@/web/i18n";
import { createManualItemTextPayload } from "./manual-item-text";
import { DateTime } from "luxon";
import { useI18n } from "vue-i18n";
import { AppConfig } from "@/web/Config";
import { luxonLocale } from "@/web/luxon-locale";
import { RARITY_CLASS, entryTimeFormat } from "@/web/price-check/history";
import { pasteShortcut } from "./paste-shortcut";
import { firstPicture } from "./pasted-picture";

// widgets that have an icon for a title and no trNameKey of their own
const ICON_ONLY_NAME_KEYS: Record<string, string> = {
  "settings": "settings.title",
  "item-search": "item_search.name",
};

export default defineComponent({
  widget: {
    type: "menu",
    instances: "single",
    initInstance: (): WidgetMenu => {
      return {
        wmId: 0,
        wmType: "menu",
        wmTitle: "",
        wmWants: "show",
        wmZorder: 1,
        wmFlags: ["invisible-on-blur", "menu::skip"],
        anchor: {
          pos: "tl",
          x: 5,
          y: 5,
        },
        alwaysShow: false,
      };
    },
  } satisfies WidgetSpec,
  components: { Widget, UiToggle, UiPopover },
  props: {
    config: {
      type: Object as PropType<WidgetMenu>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useI18nNs("widget_menu");
    const { locale } = useI18n();
    const manualItemText = ref("");
    const largeControls = computed(() => AppConfig().largeControls);
    const popoverTrigger = computed(() =>
      largeControls.value ? "click" : undefined,
    );
    const manualItemTextElement = ref<HTMLTextAreaElement | null>(null);
    const typeNameOf = (wmType: string) => {
      const key =
        registry.getWidgetComponent(wmType)?.widget.trNameKey ??
        ICON_ONLY_NAME_KEYS[wmType];
      return key ? t(key) : undefined;
    };
    const widgets = computed(() => {
      return wm.widgets.value
        .filter(
          (widget) =>
            !widget.wmFlags.includes("menu::skip") &&
            isWidgetEnabled(widget.wmType) &&
            (props.config.alwaysShow || widget.wmWants === "hide"),
        )
        .map((widget) => {
          const regexMatch = widget.wmTitle.match(
            /^(?:\{icon=(?<icon>[^}]+)\}\s*)?(?<title>.*)$/,
          );
          const typeName = typeNameOf(widget.wmType);
          const title = regexMatch?.groups!.title;
          // the number tells two untitled widgets of one type apart
          const single =
            registry.getWidgetComponent(widget.wmType)?.widget.instances ===
            "single";
          const fallback =
            typeName && single
              ? typeName
              : typeName
                ? `${typeName} #${widget.wmId}`
                : `#${widget.wmId}`;
          return {
            wmId: widget.wmId,
            // the title, else the type name, names the button; the icon alone is no name
            name: title || fallback,
            // the settings' own title is too long beside its icon
            label:
              widget.wmType === "settings"
                ? t(":settings_label")
                : title || fallback,
            wmWants: widget.wmWants,
            title: title || (!regexMatch?.groups!.icon ? fallback : undefined),
            icon: regexMatch?.groups!.icon,
          };
        });
    });

    // the price check of a text, from the middle of `target`
    function checkText(text: string, target: HTMLElement) {
      const rect = target.getBoundingClientRect();
      const payload = createManualItemTextPayload(text, {
        x: window.screenX + rect.x + rect.width / 2,
        y: window.screenY + rect.y + rect.height / 2,
      });
      if (!payload) return false;

      Host.selfDispatch({
        name: "MAIN->CLIENT::item-text",
        payload,
      });
      return true;
    }

    const history = computed(() => {
      const entries = AppConfig().priceCheckHistory;
      if (entries === null) return null;
      const now = Date.now();
      return entries.map(({ text, name, rarity, time }) => ({
        text,
        name,
        nameClass: (rarity && RARITY_CLASS[rarity]) || "text-gray-100",
        // today the time, any other day the date, in the app's language
        time: DateTime.fromMillis(time)
          .setLocale(luxonLocale(locale.value))
          .toLocaleString(
            entryTimeFormat(time, now) === "time"
              ? DateTime.TIME_SIMPLE
              : DateTime.DATE_SHORT,
          ),
      }));
    });

    // why the last pasted or dropped file was not read
    const pictureLine = ref<":picture_needs_ocr" | ":picture_refused" | null>(
      null,
    );

    async function readPicture(picture: File | null | undefined) {
      pictureLine.value = null;
      if (!AppConfig().screenOcrEnabled) {
        pictureLine.value = ":picture_needs_ocr";
        return;
      }
      const status = picture
        ? await Host.readPicture(picture).catch(() => 0)
        : 0;
      // 409: the picture before this one is still being read
      if (status !== 200 && status !== 409) {
        pictureLine.value = ":picture_refused";
      }
    }

    return {
      pictureLine,
      handlePicturePaste(event: ClipboardEvent) {
        const picture = firstPicture(event.clipboardData?.items ?? []);
        if (!picture) {
          pictureLine.value = null;
          return;
        }
        event.preventDefault();
        readPicture(picture.getAsFile());
      },
      allowFileDrop(event: DragEvent) {
        if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
      },
      handlePictureDrop(event: DragEvent) {
        const items = Array.from(event.dataTransfer?.items ?? []);
        // a dropped text goes into the box as before
        if (!items.some((item) => item.kind === "file")) return;
        // else the page would leave for the dropped file
        event.preventDefault();
        readPicture(firstPicture(items)?.getAsFile());
      },
      largeControls,
      popoverTrigger,
      t,
      widgets,
      history,
      clearHistory() {
        AppConfig().priceCheckHistory = [];
      },
      checkAgain(text: string, event: MouseEvent) {
        checkText(text, event.currentTarget as HTMLElement);
      },
      instantiableWidgets: computed(() => {
        return registry.widgets
          .filter(
            ({ widget }) =>
              widget.instances === "multi" && isWidgetEnabled(widget.type),
          )
          .map(({ widget }) => widget);
      }),
      createOfType(type: string) {
        wm.create(type);
      },
      toggle(widget: Pick<IWidget, "wmId" | "wmWants">) {
        if (widget.wmWants === "hide") {
          wm.show(widget.wmId);
        } else {
          wm.hide(widget.wmId);
        }
      },
      handleItemPaste() {
        const target = manualItemTextElement.value;
        if (!target) return;

        const clipboard = manualItemText.value;
        if (!clipboard) {
          return;
        }

        if (checkText(clipboard, target)) manualItemText.value = "";
      },
      manualItemText,
      manualItemTextElement,
      pasteKey: pasteShortcut(navigator.userAgent),
    };
  },
});
</script>
