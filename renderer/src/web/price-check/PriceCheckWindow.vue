<template>
  <div
    style="top: 0; left: 0; height: 100%; width: 100%; position: absolute"
    class="pointer-events-none flex h-full grow"
    :class="{
      'flex-row': clickPosition === 'stash',
      'flex-row-reverse': clickPosition === 'inventory',
    }"
  >
    <div
      v-if="!isBrowserShown"
      class="layout-column shrink-0"
      style="width: var(--game-panel)"
    ></div>
    <div
      id="price-window"
      class="layout-column pointer-events-auto shrink-0 text-gray-200"
      style="width: 28.75rem; height: calc(100% - 2rem); margin: 1rem"
    >
      <AppTitleBar
        @close="closePriceCheck"
        @click="openLeagueSelection"
        :title="title"
        :title-hint="t('change_league')"
      >
        <ui-popover
          v-if="stableOrbCost && xchgRateCurrency?.id"
          trigger="click"
          boundary="#price-window"
        >
          <template #target>
            <button
              :title="t('exchange_rate_title', [xchgRateCurrency.abbrev])"
            >
              <i class="fas fa-exchange-alt" /> {{ stableOrbCost }}
            </button>
          </template>
          <template #content>
            <item-quick-price
              class="text-base"
              :price="{
                min: stableOrbCost,
                max: stableOrbCost,
                currency: xchgRateCurrency.id,
              }"
              item-img="/images/divine.png"
            />
            <div v-for="i in 9" :key="i">
              <div class="pl-1">
                {{ i / 10 }} div ⇒ {{ Math.round((stableOrbCost * i) / 10) }}
                {{ xchgRateCurrency.abbrev }}
              </div>
            </div>
          </template>
        </ui-popover>
        <i v-else-if="xchgRateLoading()" class="fas fa-dna fa-spin px-2" />
        <span
          v-else-if="noPriceData"
          class="shrink-0 whitespace-nowrap px-2"
          :title="t('no_price_data_hint')"
          >{{ t("no_price_data") }}</span
        >
        <div v-else class="w-8" />
      </AppTitleBar>
      <div class="layout-column min-h-0 grow bg-gray-800">
        <background-info />
        <check-position-circle
          v-if="showCheckPos"
          :position="checkPosition"
          style="z-index: -1"
        />
        <div
          v-if="ocrSuggestion"
          class="mx-4 mt-2 rounded bg-gray-900 px-2 py-1"
        >
          <p>
            <i class="fas fa-info-circle text-gray-600"></i>
            {{ t(ocrEnableHint) }}
          </p>
          <div class="flex justify-end pb-1">
            <button class="btn" @click="openGeneralSettings">
              {{ t("Settings") }}
            </button>
          </div>
        </div>
        <div
          v-else-if="ocrNotice"
          class="mx-4 mt-2 rounded bg-gray-900 px-2 py-1"
        >
          <i
            class="fas text-gray-600"
            :class="
              ocrNotice === 'press-again' ? 'fa-info-circle' : 'fa-dna fa-spin'
            "
          ></i>
          {{ t(`app.ocr_${ocrNotice}`) }}
        </div>
        <ui-error-box v-else-if="ocrDraft !== null && ocrError" class="m-4">
          <template #name>{{ t(`app.ocr_${ocrError}`) }}</template>
        </ui-error-box>
        <div
          v-else-if="ocrDraft !== null"
          class="flex min-h-0 grow flex-col gap-2 p-3"
        >
          <div>{{ t("app.ocr_review_hint") }}</div>
          <div v-if="!ocrItemFound" class="text-orange-300">
            {{ t("app.ocr_item_not_found") }}
          </div>
          <label
            >{{ t("app.ocr_rarity") }}
            <select
              v-model="ocrItemRarity"
              class="w-full rounded bg-gray-900 p-1"
            >
              <!-- currency and other items without a rarity -->
              <option :value="undefined">—</option>
              <option :value="ItemRarity.Normal">
                {{ t("app.normal") }}
              </option>
              <option :value="ItemRarity.Magic">{{ t("app.magic") }}</option>
              <option :value="ItemRarity.Rare">{{ t("app.rare") }}</option>
              <option :value="ItemRarity.Unique">
                {{ t("app.unique") }}
              </option>
            </select>
          </label>
          <ocr-review-text
            v-model="ocrDraft"
            :marks="ocrMarks"
            @confirm="confirmOcrLine"
          />
          <div class="flex justify-end gap-2">
            <button
              class="btn"
              :title="t('app.ocr_fix_hint')"
              @click="fixOcrDraft"
            >
              {{ t("app.ocr_fix") }}
            </button>
            <button class="btn" @click="handleOcrDraft">
              {{ t("app.price_check") }}
            </button>
          </div>
        </div>
        <template v-else-if="item?.isErr()">
          <ui-error-box class="m-4">
            <template #name>{{ t(item.error.name) }}</template>
            <template #actions
              ><button
                v-if="item.error.name === 'item.wrong_language'"
                class="btn"
                @click="openGeneralSettings"
              >
                {{ t("Settings") }}</button
              ><reload-trade-data
                v-else
                :item-text="item.error.rawText"
                :pos="checkPosition"
            /></template>
            <p>
              {{
                item.error.format
                  ? t(item.error.message, item.error.format)
                  : t(item.error.message)
              }}
            </p>
          </ui-error-box>
          <pre class="m-4 overflow-x-hidden rounded bg-gray-900 p-2">{{
            item.error.rawText
          }}</pre>
        </template>
        <template v-else-if="item?.isOk()">
          <div
            v-if="ocrReviewText !== null"
            class="flex items-center justify-between gap-2 px-4 pt-2 text-gray-400"
          >
            <span v-if="ocrProblem" class="text-orange-300">
              <i class="fas fa-exclamation-triangle"></i>
              {{ ocrProblem }}
            </span>
            <span v-else>{{ t("app.ocr_searched") }}</span>
            <button class="btn shrink-0" @click="reviewOcrText">
              {{ t("app.ocr_review") }}
            </button>
          </div>
          <unidentified-resolver
            :item="item.value"
            @identify="handleIdentification($event)"
          />
          <checked-item
            v-if="isLeagueSelected"
            :item="item.value"
            :advanced-check="advancedCheck"
            :own-text="ownText"
          />
        </template>
        <div v-if="isBrowserShown" class="truncate bg-gray-900 px-6 py-2">
          <i18n-t keypath="app.toggle_browser_hint" tag="div">
            <span class="rounded bg-gray-400 px-1 text-gray-900">{{
              overlayKey
            }}</span>
          </i18n-t>
        </div>
      </div>
    </div>
    <webview
      v-if="isBrowserShown"
      ref="iframeEl"
      class="pointer-events-auto flex-1"
      width="100%"
      height="100%"
    />
    <div v-else class="layout-column min-w-0 flex-1">
      <div
        class="flex"
        :class="{
          'flex-row': clickPosition === 'stash',
          'flex-row-reverse': clickPosition === 'inventory',
        }"
      >
        <related-items
          v-if="item?.isOk()"
          class="pointer-events-auto"
          :item="item.value"
          :click-position="clickPosition"
        />
        <rate-limiter-state class="pointer-events-auto" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  inject,
  PropType,
  shallowRef,
  watch,
  computed,
  nextTick,
  provide,
  ref,
  onMounted,
  onUnmounted,
} from "vue";
import { Result, ok, err } from "neverthrow";
import { useI18n } from "vue-i18n";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import UiPopover from "@/web/ui/Popover.vue";
import CheckedItem from "./CheckedItem.vue";
import OcrReviewText from "./OcrReviewText.vue";
import BackgroundInfo from "./BackgroundInfo.vue";
import { MainProcess, Host } from "@/web/background/IPC";
import { usePoeninja } from "../background/Prices";
import { useLeagues } from "@/web/background/Leagues";
import { AppConfig } from "@/web/Config";
import { addToHistory, keepsCheck } from "./history";
import { useLootFilter } from "./loot-filter/loot-filter";
import type { HostEnvironment } from "@ipc/HostEnvironment";
import {
  createClipboardFromOcr,
  findItemInOcrText,
  formatOcrText,
  ItemCategory,
  ItemRarity,
  markLines,
  misreadLines,
  missingModifiers,
  parseClipboard,
  ParsedItem,
} from "@/parser";
import RelatedItems from "./related-items/RelatedItems.vue";
import RateLimiterState from "./trade/RateLimiterState.vue";
import UnidentifiedResolver from "./unidentified-resolver/UnidentifiedResolver.vue";
import CheckPositionCircle from "./CheckPositionCircle.vue";
import AppTitleBar from "@/web/ui/AppTitlebar.vue";
import { roundRate } from "@/web/currency-rates/round-rate";
import { toParseError } from "@/web/item-check/parse-error";
import ItemQuickPrice from "@/web/ui/ItemQuickPrice.vue";
import {
  PriceCheckWidget,
  WidgetManager,
  WidgetSpec,
} from "../overlay/interfaces";
import ReloadTradeData from "./fallback/ReloadTradeData.vue";
import { IsShiftPressedKey } from "./provide-keys.js";

type ParseError = {
  name: string;
  message: string;
  rawText: ParsedItem["rawText"];
  format?: string[];
};

export default defineComponent({
  widget: {
    type: "price-check",
    instances: "single",
    initInstance: (): PriceCheckWidget => {
      return {
        wmId: 0,
        wmType: "price-check",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["hide-on-blur", "menu::skip"],
        showRateLimitState: false,
        apiLatencySeconds: 2,
        collapseListings: "api",
        smartInitialSearch: true,
        lockedInitialSearch: true,
        activateStockFilter: false,
        builtinBrowser: false,
        hotkey: "D",
        hotkeyHold: "Ctrl",
        hotkeyLocked: "Ctrl + Alt + D",
        showSeller: false,
        searchStatRange: 10,
        showCursor: true,
        requestPricePrediction: false,
        // New Settings EE2
        defaultAllSelected: true,
        itemHoverTooltip: "keybind",
        alwaysShowTier: true,
        coreCurrency: "exalted",
        currencyVolume: "both",
        defaultCurrency: null,
        listingType: "securable",
        savedAugments: {},
        statRollChoices: {},
        tickRules: [],
        timelessSockets: [],
        timelessWanted: "",
        showItemCheck: true,
        bulkApi: false,
        bulkApiHintShow: 10,
      };
    },
  } satisfies WidgetSpec,
  components: {
    AppTitleBar,
    CheckedItem,
    OcrReviewText,
    UnidentifiedResolver,
    BackgroundInfo,
    RelatedItems,
    RateLimiterState,
    CheckPositionCircle,
    ItemQuickPrice,
    UiErrorBox,
    UiPopover,
    ReloadTradeData,
  },
  props: {
    config: {
      type: Object as PropType<PriceCheckWidget>,
      required: true,
    },
  },
  setup(props) {
    const { t } = useI18n();
    const wm = inject<WidgetManager>("wm")!;
    const {
      xchgRate,
      xchgRateCurrency,
      initialLoading: xchgRateLoading,
      noPriceData,
      queuePricesFetch,
    } = usePoeninja();

    nextTick(() => {
      props.config.wmWants = "hide";
      props.config.wmFlags = ["hide-on-blur", "menu::skip"];
    });

    // from the start: main sends the filter when the settings arrive
    const lootFilter = useLootFilter();

    const item = ref<null | Result<ParsedItem, ParseError>>(null);
    const ocrDraft = ref<string | null>(null);
    // the text of the item on screen, while it came from a screen read
    const ocrReviewText = ref<string | null>(null);
    // the lines the app corrected, with what was read for them
    const ocrMisread = shallowRef<ReadonlyMap<string, string>>(new Map());
    // names the record of the screen read the shown item comes from
    const ocrLogId = ref<string | null>(null);
    // the text the review opened with
    let reviewStart: string | null = null;
    const ocrItemFound = ref(false);
    const ocrItemRarity = ref<ItemRarity | undefined>(ItemRarity.Rare);
    const ocrError = ref<string | null>(null);
    const ocrSuggestion = ref(false);
    const ocrNotice = ref<"press-again" | "reading" | "reading-picture" | null>(
      null,
    );
    const hostEnvironment = ref<HostEnvironment | null>(null);
    const ocrEnableHint = computed(() =>
      AppConfig().consoleStream
        ? "app.ocr_enable_console"
        : hostEnvironment.value?.cloudProvider === "geforce-now"
          ? "app.ocr_enable_gfn"
          : `app.ocr_enable_hint_${hostEnvironment.value?.platform ?? "other"}`,
    );
    const advancedCheck = shallowRef(false);
    const ownText = shallowRef(false);
    const checkPosition = shallowRef({ x: 1, y: 1 });

    MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
      if (e.target !== "price-check") return;
      performance.mark("price-check-event");
      if (!e.ocrSuggestion && !e.ocrNotice) lootFilter.refresh();

      // Recognized text is searched at once. It is shown for review only when
      // no item can be read from it, or on request.
      const ocr = e.ocrDraft && !e.ocrError ? readOcrText(e.clipboard) : null;
      const takesFocus = ocr !== null || e.fromScreen === true;
      wm.setFlag(props.config.wmId, "no-shade", takesFocus);
      if (Host.isElectron && takesFocus) {
        // the read ends after the hotkey is released: an unfocused window
        // would close as soon as the pointer moves towards it
        MainProcess.sendEvent({
          name: "OVERLAY->MAIN::focus-overlay",
          payload: undefined,
        });
      } else if (Host.isElectron && !e.focusOverlay) {
        // everything in CSS pixels
        const width = 28.75 * AppConfig().fontSize;
        // the window keeps 1rem away from the game's panel
        const gap = AppConfig().fontSize;
        const screenX =
          e.position.x - window.screenX > window.innerWidth / 2
            ? window.screenX +
              window.innerWidth -
              wm.poePanelWidth.value -
              width -
              gap
            : window.screenX + wm.poePanelWidth.value + gap;
        MainProcess.sendEvent({
          name: "OVERLAY->MAIN::track-area",
          payload: {
            holdKey: props.config.hotkeyHold,
            closeThreshold: 2.5 * AppConfig().fontSize,
            from: e.position,
            area: {
              x: screenX,
              y: window.screenY,
              width,
              height: window.innerHeight,
            },
            dpr: window.devicePixelRatio,
          },
        });
      }
      closeBrowser();
      wm.show(props.config.wmId);
      checkPosition.value = e.position;
      advancedCheck.value = e.focusOverlay;
      ownText.value = keepsCheck(e);
      ocrNotice.value = e.ocrNotice ?? null;
      ocrReviewText.value = null;
      ocrLogId.value = e.ocrLogId ?? null;
      if (e.ocrDraft) {
        ocrSuggestion.value = false;
        ocrError.value = e.ocrError ?? null;
        ocrItemFound.value = ocr?.found ?? false;
        ocrItemRarity.value = ocr ? ocr.rarity : ItemRarity.Rare;
        ocrMisread.value = ocr?.misread ?? new Map();
        if (ocr?.parsed?.isOk()) {
          ocrDraft.value = null;
          ocrReviewText.value = ocr.text;
          item.value = ocr.parsed;
          queuePricesFetch();
        } else {
          ocrDraft.value = ocr ? formatOcr(ocr.text) : e.clipboard;
          reviewStart = ocrDraft.value;
        }
        return;
      }
      ocrSuggestion.value = Boolean(e.ocrSuggestion);
      hostEnvironment.value = e.hostEnvironment ?? null;
      if (e.ocrSuggestion || e.ocrNotice) {
        item.value = null;
        return;
      }
      ocrSuggestion.value = false;
      ocrDraft.value = null;
      ocrError.value = null;
      performance.mark("price-check-start-handling-item");
      item.value = handleItemPaste({
        clipboard: e.clipboard,
        item: e.item as ParsedItem,
      });

      if (item.value.isOk()) {
        queuePricesFetch();
        if (keepsCheck(e)) {
          const { info, rarity } = item.value.value;
          AppConfig().priceCheckHistory = addToHistory(
            AppConfig().priceCheckHistory,
            { text: e.clipboard, name: info.name, rarity, time: Date.now() },
          );
        }
      }
      performance.mark("price-check-event-end");
    });

    function handleItemPaste(e: { clipboard: string; item?: ParsedItem }) {
      const newItem = (e.item ? ok(e.item) : parseClipboard(e.clipboard))
        .andThen((item) =>
          (item.category === ItemCategory.HeistContract &&
            item.rarity !== ItemRarity.Unique) ||
          (item.category === ItemCategory.Sentinel &&
            item.rarity !== ItemRarity.Unique)
            ? err("item.unknown")
            : ok(item),
        )
        .mapErr((err) => toParseError(err, e.clipboard));
      performance.mark("price-check-parse-end");
      return newItem;
    }

    function parseOcrText(text: string, rarity: ItemRarity | undefined) {
      const clipboard = createClipboardFromOcr(text, rarity);
      return clipboard ? handleItemPaste({ clipboard }) : undefined;
    }

    /** The item in everything the screen read recognized, parsed when one was found. */
    function readOcrText(recognized: string) {
      const found = findItemInOcrText(recognized);
      return {
        text: found?.text ?? recognized,
        rarity: found ? found.rarity : ItemRarity.Rare,
        misread: found?.misread,
        found: found !== undefined,
        parsed: found ? parseOcrText(found.text, found.rarity) : undefined,
      };
    }

    /** The text as a form to check and fill in, with what can be corrected corrected. */
    function formatOcr(text: string) {
      // corrected lines are spelled as in the game data: remember their reads
      ocrMisread.value = misreadLines(
        text,
        ocrItemRarity.value,
        ocrMisread.value,
      );
      return formatOcrText(text, ocrItemRarity.value, {
        name: t("app.ocr_heading_name"),
        base: t("app.ocr_heading_base"),
        properties: t("app.ocr_heading_properties"),
        modifiers: t("app.ocr_heading_modifiers"),
        unread: t("app.ocr_heading_unread"),
      });
    }

    const ocrMarks = computed(() =>
      ocrDraft.value === null
        ? []
        : markLines(ocrDraft.value, ocrItemRarity.value, ocrMisread.value),
    );

    /** The user chose the line, so it is no longer a guess. */
    function confirmOcrLine(line: string) {
      ocrMisread.value = new Map(
        [...ocrMisread.value].filter(([text]) => text !== line),
      );
    }

    function fixOcrDraft() {
      if (ocrDraft.value === null) return;
      // the rarity is the user's choice once an item was found
      const found = ocrItemFound.value
        ? undefined
        : findItemInOcrText(ocrDraft.value, { whole: true });
      if (found) {
        ocrItemFound.value = true;
        ocrItemRarity.value = found.rarity;
        ocrMisread.value = new Map([...ocrMisread.value, ...found.misread]);
      }
      ocrDraft.value = formatOcr(found?.text ?? ocrDraft.value);
    }

    /** What the search on screen lacks because it was not read, if anything. */
    const ocrProblem = computed(() => {
      if (ocrReviewText.value === null || !item.value?.isOk()) return null;
      const { rarity, isUnidentified } = item.value.value;
      // currency and the like have no modifiers
      if (!rarity || !ocrItemRarity.value || isUnidentified) return null;
      const missing = missingModifiers(
        ocrReviewText.value,
        ocrItemRarity.value,
      );
      if (missing === "all") return t("app.ocr_no_modifiers");
      return missing ? t("app.ocr_unread_lines", [missing]) : null;
    });

    function handleOcrDraft() {
      if (ocrDraft.value === null) return;
      const parsed = parseOcrText(ocrDraft.value, ocrItemRarity.value);
      if (!parsed?.isOk()) {
        // keep the text so it can be corrected
        ocrItemFound.value = false;
        return;
      }
      // the record of the read gets the text only when the player changed it
      if (ocrLogId.value !== null && ocrDraft.value !== reviewStart) {
        MainProcess.sendEvent({
          name: "CLIENT->MAIN::ocr-log-correction",
          payload: { id: ocrLogId.value, text: ocrDraft.value },
        });
      }
      ocrReviewText.value = ocrDraft.value;
      ocrDraft.value = null;
      item.value = parsed;
      queuePricesFetch();
    }

    function reviewOcrText() {
      if (ocrReviewText.value === null) return;
      ocrDraft.value = formatOcr(ocrReviewText.value);
      reviewStart = ocrDraft.value;
      ocrItemFound.value = true;
    }

    function handleIdentification(identified: ParsedItem) {
      item.value = ok(identified);
    }

    MainProcess.onEvent("MAIN->OVERLAY::hide-exclusive-widget", () => {
      wm.hide(props.config.wmId);
    });

    watch(
      () => props.config.wmWants,
      (state) => {
        if (state === "hide") {
          closeBrowser();
        }
      },
    );

    const leagues = useLeagues();
    const title = computed(() => leagues.selectedId.value || "Exile Emporium");
    const stableOrbCost = computed(() =>
      xchgRate.value ? roundRate(xchgRate.value) : null,
    );
    const isBrowserShown = computed(() =>
      props.config.wmFlags.includes("has-browser"),
    );
    const overlayKey = computed(() => AppConfig().overlayKey);
    const showCheckPos = computed(
      () => wm.active.value && props.config.showCursor,
    );
    const isLeagueSelected = computed(() => Boolean(leagues.selectedId.value));
    const clickPosition = computed(() => {
      if (isBrowserShown.value) {
        return "inventory";
      } else {
        return checkPosition.value.x > window.screenX + window.innerWidth / 2
          ? "inventory"
          : "stash";
        // or {chat, vendor, center of screen}
      }
    });

    watch(isBrowserShown, (isShown) => {
      if (isShown) {
        wm.setFlag(props.config.wmId, "hide-on-blur", false);
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      } else {
        wm.setFlag(props.config.wmId, "invisible-on-blur", false);
        wm.setFlag(props.config.wmId, "hide-on-blur", true);
      }
    });

    function closePriceCheck() {
      // focus-game is a no-op for a browser client, so it must hide the widget.
      if (AppConfig().overlayAlwaysClose && Host.isElectron) {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      } else if (isBrowserShown.value || !Host.isElectron) {
        wm.hide(props.config.wmId);
      } else {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      }
    }

    function openLeagueSelection() {
      const settings = wm.widgets.value.find((w) => w.wmType === "settings")!;
      wm.setFlag(settings.wmId, `settings::widget=${props.config.wmId}`, true);
      wm.show(settings.wmId);
    }

    function openGeneralSettings() {
      const settings = wm.widgets.value.find((w) => w.wmType === "settings")!;
      wm.setFlag(settings.wmId, "settings::page=general", true);
      wm.show(settings.wmId);
    }

    const iframeEl = shallowRef<HTMLIFrameElement | null>(null);

    function showBrowser(url: string) {
      wm.setFlag(props.config.wmId, "has-browser", true);
      nextTick(() => {
        iframeEl.value!.src = url;
      });
    }

    function closeBrowser() {
      wm.setFlag(props.config.wmId, "has-browser", false);
    }

    provide<(url: string) => void>("builtin-browser", showBrowser);
    // a misread line cannot be repaired by new item data
    provide(
      "item-from-ocr",
      computed(() => ocrReviewText.value !== null),
    );
    provide(
      "ocr-log-id",
      computed(() => (ocrReviewText.value !== null ? ocrLogId.value : null)),
    );

    // Shift Key Detection
    const isShiftPressed = shallowRef(false);
    provide(IsShiftPressedKey, isShiftPressed);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        isShiftPressed.value = true;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        isShiftPressed.value = false;
      }
    };

    // the key is released in the game after the overlay lost the focus
    const handleBlur = () => {
      isShiftPressed.value = false;
    };

    onMounted(() => {
      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("keyup", handleKeyUp);
      window.addEventListener("blur", handleBlur);
    });

    onUnmounted(() => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    });

    return {
      t,
      clickPosition,
      isBrowserShown,
      iframeEl,
      closePriceCheck,
      title,
      stableOrbCost,
      xchgRateCurrency,
      xchgRateLoading,
      noPriceData,
      showCheckPos,
      checkPosition,
      item,
      advancedCheck,
      ownText,
      handleIdentification,
      handleOcrDraft,
      fixOcrDraft,
      ocrMarks,
      confirmOcrLine,
      ocrProblem,
      reviewOcrText,
      ocrDraft,
      ocrReviewText,
      ocrItemFound,
      ocrItemRarity,
      ocrError,
      ocrSuggestion,
      ocrNotice,
      ocrEnableHint,
      ItemRarity,
      overlayKey,
      isLeagueSelected,
      openLeagueSelection,
      openGeneralSettings,
    };
  },
});
</script>
