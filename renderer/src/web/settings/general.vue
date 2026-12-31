<template>
  <div class="max-w-md p-2">
    <div class="mb-2 text-lg">{{ t(":section_interface") }}</div>
    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":language") }}</div>
      <select v-model="language" class="rounded bg-gray-700 p-1">
        <option value="en">English</option>
        <option value="ru">Русский</option>
        <option value="cmn-Hant">正體中文</option>
        <option value="ko">한국어</option>
        <option value="ja">日本語</option>
        <option value="de">Deutsch</option>
        <option value="es">Español</option>
        <option value="pt">Português (Brasil)</option>
        <option value="fr">Français</option>
        <option value="th">ภาษาไทย</option>
      </select>
    </div>
    <div class="mb-4" v-if="language !== 'en'">
      <div class="mb-1 flex-1">{{ t(":preferred_trade_site") }}</div>
      <select v-model="preferredTradeSite" class="rounded bg-gray-700 p-1">
        <option value="default">{{ tradeUrl }}</option>
        <option value="www">www.pathofexile.com</option>
      </select>
    </div>
    <div class="mb-4" v-if="language === 'cmn-Hant'">
      <div class="mb-1 flex-1">{{ t("realm") }}</div>
      <div class="flex gap-x-4">
        <ui-radio v-model="realm" value="pc-ggg">{{
          t("realm_intl")
        }}</ui-radio>
        <ui-radio v-model="realm" value="pc-garena">{{
          t("Hotcool")
        }}</ui-radio>
      </div>
    </div>
    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":font_size") }}</div>
      <div class="flex gap-1">
        <input
          :value="fontSize"
          type="number"
          @change="setFontSize"
          :min="FONT_SIZE.min"
          :max="FONT_SIZE.max"
          class="font-poe block w-16 rounded bg-gray-900 px-1 text-center"
        />
        <span>px ({{ FONT_SIZE.min }} – {{ FONT_SIZE.max }})</span>
      </div>
    </div>
    <div class="mb-4">
      <ui-checkbox v-model="largeControls">{{
        t(":large_controls")
      }}</ui-checkbox>
      <div class="italic text-gray-500">{{ t(":large_controls_hint") }}</div>
    </div>
    <div class="mb-4 border-b border-gray-700" />
    <div class="mb-2 text-lg">{{ t(":section_item_reading") }}</div>
    <div class="mb-1">
      <div class="mb-1 flex-1">{{ t(":item_copy_mode") }}</div>
      <select v-model="itemCopyMode" class="rounded bg-gray-700 p-1">
        <option value="plain">{{ t(":item_copy_mode_compatibility") }}</option>
        <option value="advanced">{{ t(":item_copy_mode_advanced") }}</option>
      </select>
    </div>
    <div class="mb-4 italic text-gray-500">
      {{ t(":item_copy_mode_hint") }}
    </div>
    <div class="mb-1">
      <div class="mb-1 flex-1">{{ t(":clipboard_read_delay") }}</div>
      <div class="flex gap-1">
        <input
          v-model.lazy.number="clipboardReadDelay"
          class="font-poe block w-16 rounded bg-gray-900 px-1 text-center"
        />
        <span>ms</span>
      </div>
    </div>
    <div class="mb-4 italic text-gray-500">
      {{ t(":clipboard_read_delay_hint", CLIPBOARD_READ_DELAY) }}
    </div>
    <ui-checkbox class="mb-1" v-model="screenOcrEnabled">{{
      t(":screen_ocr_enabled")
    }}</ui-checkbox>
    <div class="mb-4 italic text-gray-500">{{ t(":screen_ocr_hint") }}</div>
    <template v-if="screenOcrEnabled">
      <ui-checkbox class="mb-1" v-model="screenOcrLog">{{
        t(":screen_ocr_log")
      }}</ui-checkbox>
      <div class="mb-4 italic text-gray-500">
        {{ t(":screen_ocr_log_hint") }}
      </div>
    </template>
    <div class="mb-4" v-if="screenOcrEnabled">
      <div class="mb-1 flex-1">{{ t(":screen_ocr_language") }}</div>
      <select v-model="screenOcrLanguage" class="rounded bg-gray-700 p-1">
        <option value="auto">{{ t(":screen_ocr_language_auto") }}</option>
        <option value="en">English</option>
        <option value="ru">Русский</option>
        <option value="cmn-Hant">正體中文</option>
        <option value="ko">한국어</option>
        <option value="ja">日本語</option>
        <option value="de">Deutsch</option>
        <option value="es">Español</option>
        <option value="pt">Português</option>
        <option value="fr">Français</option>
        <option value="th">ภาษาไทย</option>
      </select>
    </div>
    <div class="mb-4 border-b border-gray-700" />
    <div class="mb-2 text-lg">{{ t(":section_game_files") }}</div>
    <div class="mb-2">
      <div class="mb-1 flex-1">{{ t(":poe_log_file") }}</div>
      <input
        v-model.trim="clientLog"
        class="block w-full rounded bg-gray-900 px-1 font-sans"
        placeholder="...?/Grinding Gear Games/Path of Exile 2/logs/Client.txt"
      />
    </div>
    <ui-checkbox class="mb-1" v-model="readClientLog">{{
      t(":read_client_log")
    }}</ui-checkbox>
    <div class="mb-4 italic text-gray-500">
      {{ t(":client_log_explain") }}
    </div>
    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":poe_cfg_file") }}</div>
      <input
        v-model.trim="gameConfig"
        class="block w-full rounded bg-gray-900 px-1 font-sans"
        placeholder="...?/My Games/Path of Exile 2/poe2_production_Config.ini"
      />
    </div>
    <div class="mb-1">
      <label class="mb-1 block" for="loot-filter-path">{{
        t(":loot_filter_file")
      }}</label>
      <input
        id="loot-filter-path"
        v-model.trim="lootFilterPath"
        class="block w-full rounded bg-gray-900 px-1 font-sans"
        placeholder="...?/My Games/Path of Exile 2/*.filter"
      />
    </div>
    <div class="mb-4 italic text-gray-500">
      {{ t(":loot_filter_explain") }}
    </div>
    <div class="mb-4 border-b border-gray-700" />
    <div class="mb-2 text-lg">{{ t(":section_overlay_window") }}</div>
    <div class="mb-2">
      <div class="mb-1">{{ t(":overlay_bg") }}</div>
      <div class="flex items-baseline gap-4">
        <input
          v-model="overlayBackground"
          class="font-poe block w-48 rounded bg-gray-900 px-1 text-center"
        />
        <ui-radio v-model="overlayBackground" value="rgba(255, 255, 255, 0)">{{
          t(":overlay_bg_none")
        }}</ui-radio>
      </div>
    </div>
    <ui-checkbox
      class="mb-2"
      v-if="overlayBackground !== 'rgba(255, 255, 255, 0)'"
      v-model="overlayBackgroundClose"
      >{{ t(":overlay_bg_focus_game") }}</ui-checkbox
    >
    <ui-checkbox class="mb-4" v-model="showAttachNotification">{{
      t(":show_overlay_ready")
    }}</ui-checkbox>
    <ui-checkbox class="mb-4" v-model="overlayAlwaysClose">{{
      t(":overlay_always_close")
    }}</ui-checkbox>
    <ui-checkbox class="mb-1" v-model="hideOverlayOnBlur">{{
      t(":hide_overlay_on_blur")
    }}</ui-checkbox>
    <div class="mb-4 italic text-gray-500">
      {{ t(":hide_overlay_on_blur_hint") }}
    </div>
    <ui-checkbox class="mb-1" v-model="consoleStream">{{
      t(":console_stream")
    }}</ui-checkbox>
    <div class="mb-4 italic text-gray-500">{{ t(":console_stream_hint") }}</div>
    <div class="mb-4">
      <div class="mb-1 flex-1">
        {{ t(":window_title") }}
        <span class="rounded bg-gray-200 px-1 text-gray-900">{{
          t("Restart required")
        }}</span>
      </div>
      <input
        v-model="windowTitle"
        :placeholder="t(':window_title_auto')"
        class="font-poe mb-1 block w-full rounded bg-gray-900 px-1"
      />
      <div class="italic text-gray-500">{{ t(":window_title_hint") }}</div>
    </div>
    <div class="mb-4" :class="{ 'rounded bg-slate-800 p-2': enableAlphas }">
      <ui-checkbox class="mb-4" v-model="enableAlphas">{{
        t(":enable_alphas")
      }}</ui-checkbox>
      <ui-checkbox v-model="libraryAlpha" v-if="enableAlphas">{{
        t(":alpha_library")
      }}</ui-checkbox>
      <ui-checkbox v-model="betaCoeAlpha" v-if="enableAlphas">{{
        t(":alpha_beta_coe")
      }}</ui-checkbox>
      <ui-checkbox v-model="counterAlpha" v-if="enableAlphas">{{
        t(":alpha_counter")
      }}</ui-checkbox>
    </div>
    <div class="mb-4 border-b border-gray-700" />
    <div class="mb-2 text-lg">{{ t(":section_settings_text") }}</div>
    <div class="mb-2 italic text-gray-500">{{ t(":settings_text_hint") }}</div>
    <textarea
      ref="settingsTextEl"
      v-model="settingsText"
      rows="8"
      spellcheck="false"
      :aria-label="t(':section_settings_text')"
      class="mb-2 block min-h-24 w-full rounded bg-gray-900 p-2 font-mono"
    />
    <div class="mb-2 flex flex-wrap gap-2">
      <button class="btn" @click="exportSettings">
        {{ t(":settings_text_export") }}
      </button>
      <button class="btn" :disabled="!settingsText" @click="copy(settingsText)">
        <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" />
        {{ t(":settings_text_copy") }}
      </button>
      <button
        class="btn"
        :disabled="!settingsText.trim()"
        @click="importSettings"
      >
        {{ t(":settings_text_import") }}
      </button>
    </div>
    <div
      v-if="importStatus"
      :class="
        importStatus === 'loaded' ? 'italic text-gray-500' : 'text-red-500'
      "
    >
      {{ t(`:settings_text_${importStatus}`) }}
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, nextTick, ref, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiRadio from "@/web/ui/UiRadio.vue";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import { configModelValue, configProp } from "./utils";
import { AppConfig } from "@/web/Config";
import {
  ConfigTextError,
  configFromText,
  configToText,
} from "@/web/ConfigText";
import { useCopyFeedback } from "./copy-feedback";
import { FONT_SIZE, clampFontSize } from "@ipc/FontSize";
import {
  CLIPBOARD_READ_DELAY,
  clampClipboardReadDelay,
} from "@ipc/ClipboardReadDelay";

export default defineComponent({
  name: "settings.general",
  components: { UiRadio, UiCheckbox },
  props: configProp(),
  setup(props) {
    const { t } = useI18nNs("settings");
    const libraryAlpha = ref(
      AppConfig().enableAlphas && AppConfig().alphas.includes("library"),
    );
    watch(
      libraryAlpha,
      (value) => {
        if (value) {
          if (!props.config.alphas.includes("library"))
            props.config.alphas.push("library");
        } else {
          props.config.alphas = props.config.alphas.filter(
            (alpha) => alpha !== "library",
          );
        }
      },
      { immediate: true },
    );

    const betaCoeAlpha = ref(
      AppConfig().enableAlphas && AppConfig().alphas.includes("beta-coe"),
    );
    watch(
      betaCoeAlpha,
      (value) => {
        if (value) {
          if (!props.config.alphas.includes("beta-coe"))
            props.config.alphas.push("beta-coe");
        } else {
          props.config.alphas = props.config.alphas.filter(
            (alpha) => alpha !== "beta-coe",
          );
        }
      },
      { immediate: true },
    );

    const counterAlpha = ref(
      AppConfig().enableAlphas && AppConfig().alphas.includes("counter"),
    );
    watch(
      counterAlpha,
      (value) => {
        if (value) {
          if (!props.config.alphas.includes("counter"))
            props.config.alphas.push("counter");
        } else {
          props.config.alphas = props.config.alphas.filter(
            (alpha) => alpha !== "counter",
          );
        }
      },
      { immediate: true },
    );

    const settingsText = ref("");
    const settingsTextEl = ref<HTMLTextAreaElement | null>(null);
    // "loaded", or the reason of a refusal; the key of its line is settings_text_<status>
    const importStatus = ref<
      "loaded" | "invalid" | "newer" | "too_long" | null
    >(null);
    const { copied, copy } = useCopyFeedback();

    return {
      t,
      settingsText,
      settingsTextEl,
      importStatus,
      copied,
      copy,
      async exportSettings() {
        settingsText.value = configToText(props.config);
        importStatus.value = null;
        await nextTick();
        settingsTextEl.value?.select();
      },
      importSettings() {
        try {
          // only this window's copy changes: nothing is saved before Save
          const imported = configFromText(settingsText.value, props.config);
          Object.assign(props.config, imported);
          // these follow the alphas of the text, not the ones of the saved config
          libraryAlpha.value =
            imported.enableAlphas && imported.alphas.includes("library");
          betaCoeAlpha.value =
            imported.enableAlphas && imported.alphas.includes("beta-coe");
          counterAlpha.value =
            imported.enableAlphas && imported.alphas.includes("counter");
          importStatus.value = "loaded";
        } catch (error) {
          if (!(error instanceof ConfigTextError)) throw error;
          importStatus.value =
            error.reason === "too-long" ? "too_long" : error.reason;
        }
      },
      FONT_SIZE,
      largeControls: configModelValue(() => props.config, "largeControls"),
      fontSize: computed(() => props.config.fontSize),
      setFontSize(e: Event) {
        const input = e.target as HTMLInputElement;
        const size = clampFontSize(input.valueAsNumber);
        props.config.fontSize = size;
        // the saved value may not have changed, so the field is set by hand
        input.value = String(size);
      },
      overlayBackgroundClose: configModelValue(
        () => props.config,
        "overlayBackgroundClose",
      ),
      overlayBackground: configModelValue(
        () => props.config,
        "overlayBackground",
      ),
      clientLog: configModelValue(() => props.config, "clientLog"),
      gameConfig: configModelValue(() => props.config, "gameConfig"),
      lootFilterPath: configModelValue(() => props.config, "lootFilterPath"),
      language: computed<typeof props.config.language>({
        get() {
          return props.config.language;
        },
        set(value) {
          props.config.language = value;
          AppConfig().language = value;
          if (value !== "cmn-Hant") {
            props.config.realm = "pc-ggg";
          }
        },
      }),
      tradeUrl: computed(() => {
        switch (props.config.language) {
          case "en":
            return "www.pathofexile.com";
          case "ru":
            return "ru.pathofexile.com";
          case "cmn-Hant":
            return props.config.realm === "pc-garena"
              ? "pathofexile.tw"
              : "www.pathofexile.com";
          case "ko":
            return "poe.kakaogames.com";
          case "ja":
            return "jp.pathofexile.com";
          case "de":
            return "de.pathofexile.com";
          case "es":
            return "es.pathofexile.com";
          case "pt":
            return "br.pathofexile.com";
          case "fr":
            return "fr.pathofexile.com";
          case "th":
            return "th.pathofexile.com";
        }
      }),
      preferredTradeSite: computed<typeof props.config.preferredTradeSite>({
        get() {
          return props.config.preferredTradeSite;
        },
        set(value) {
          props.config.preferredTradeSite = value;
          AppConfig().preferredTradeSite = value;
        },
      }),

      realm: configModelValue(() => props.config, "realm"),
      CLIPBOARD_READ_DELAY,
      clipboardReadDelay: computed<number>({
        get() {
          return props.config.clipboardReadDelay;
        },
        set(value) {
          props.config.clipboardReadDelay = clampClipboardReadDelay(value);
        },
      }),
      itemCopyMode: configModelValue(() => props.config, "itemCopyMode"),
      screenOcrEnabled: configModelValue(
        () => props.config,
        "screenOcrEnabled",
      ),
      screenOcrLog: configModelValue(() => props.config, "screenOcrLog"),
      screenOcrLanguage: configModelValue(
        () => props.config,
        "screenOcrLanguage",
      ),
      showAttachNotification: configModelValue(
        () => props.config,
        "showAttachNotification",
      ),
      overlayAlwaysClose: configModelValue(
        () => props.config,
        "overlayAlwaysClose",
      ),
      hideOverlayOnBlur: configModelValue(
        () => props.config,
        "hideOverlayOnBlur",
      ),
      windowTitle: configModelValue(() => props.config, "windowTitle"),
      consoleStream: configModelValue(() => props.config, "consoleStream"),
      enableAlphas: configModelValue(() => props.config, "enableAlphas"),
      readClientLog: configModelValue(() => props.config, "readClientLog"),
      libraryAlpha,
      betaCoeAlpha,
      counterAlpha,
    };
  },
});
</script>
