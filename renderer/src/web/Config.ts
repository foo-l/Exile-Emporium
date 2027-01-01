import { reactive as deepReactive, shallowRef, toRaw } from "vue";
import isDeepEqual from "fast-deep-equal";
import { Host } from "@/web/background/IPC";
import { HostConfig, ItemCopyMode, ShortcutAction } from "@ipc/types";
import { getItemCopyMode } from "@ipc/itemCopyMode";
import { clampFontSize } from "@ipc/FontSize";
import {
  CLIPBOARD_READ_DELAY,
  clampClipboardReadDelay,
} from "@ipc/ClipboardReadDelay";
import type * as widget from "./overlay/widgets";
import type { StashSearchWidget } from "./stash-search/widget";
import { SHIPPED_SEARCHES } from "./stash-search/defaults";
import type { ItemCheckWidget } from "./item-check/widget";
import type { ItemSearchWidget } from "./item-search/widget";
import type { XpWidget } from "./leveling/widget";
import { registry as widgetRegistry } from "./overlay/widget-registry.js";
import { LibraryWidget } from "./library/widget";
import { validHistory, type PriceCheckEntry } from "./price-check/history";
import {
  validWornItems,
  type WornItems,
} from "./price-check/worn-item/worn-items";
import { validTickRules } from "./price-check/filters/tick-rules";
import { validTimeless } from "./price-check/timeless-jewel/timeless";
import { validSavedSearches } from "./saved-searches/saved-search";
import { validBests } from "./stopwatch/splits";
import { validGamepadButtons } from "./gamepad/buttons";
import type { SavedSearchesWidget } from "./saved-searches/widget";
import { validRewards } from "./campaign-rewards/rewards";
import type { CampaignRewardsWidget } from "./campaign-rewards/widget";

const _config = shallowRef<Config | null>(null);
let _lastSavedConfig: Config | null = null;
// saves main has not yet sent back as config-changed, oldest first
const _unechoedSaves: string[] = [];
let _replacedWhileSaving = false;
// What could not be sent while the socket was closed; sent when it opens again.
let _unsentSave: { contents: string; isTemporary: boolean } | null = null;
let _hostConfigUnsent = false;
// the config main holds as far as this window knows: the one loaded or the last config-changed
let _hostContents: string | null = null;
// The saved file could not be used. Saves then go to a separate file, so the
// original is kept.
let _keepSavedFile = false;

export function AppConfig(): Config;
export function AppConfig<T extends widget.Widget>(type: string): T | undefined;
export function AppConfig(type?: string) {
  if (!type) {
    return _config.value!;
  } else {
    return _config.value!.widgets.find((w) => w.wmType === type);
  }
}

export function updateConfig(updates: Config) {
  _config.value = deepReactive(JSON.parse(JSON.stringify(updates)));
  // a config saved before the clamp may hold 0 or an empty string
  _config.value!.fontSize = clampFontSize(_config.value!.fontSize);
  document.documentElement.style.fontSize = `${_config.value!.fontSize}px`;
  document.documentElement.classList.toggle(
    "large-controls",
    // a value edited by hand that is no boolean would flip the class on every update
    _config.value!.largeControls === true,
  );
}

export function saveConfig(opts?: { isTemporary: boolean }) {
  const rawConfig = toRaw(_config.value!);
  if (
    rawConfig.widgets.some(
      (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
    )
  ) {
    return;
  }

  if (!isDeepEqual(rawConfig, _lastSavedConfig)) {
    _lastSavedConfig = JSON.parse(JSON.stringify(rawConfig));
    sendSave({
      contents: JSON.stringify(AppConfig()),
      isTemporary: opts?.isTemporary ?? _keepSavedFile,
    });
  }
}

function sendSave(save: NonNullable<typeof _unsentSave>) {
  const sent = Host.sendEvent({
    name: "CLIENT->MAIN::save-config",
    payload: save,
  });
  // only the newest unsent save is kept: it holds everything the older ones did
  _unsentSave = sent ? null : save;
  if (sent) _unechoedSaves.push(save.contents);
}

export function pushHostConfig() {
  _hostConfigUnsent = !Host.sendEvent({
    name: "CLIENT->MAIN::update-host-config",
    payload: getConfigForHost(),
  });
}

export async function initConfig() {
  Host.onReconnect(async () => {
    if (!_unsentSave && !_hostConfigUnsent) return;
    const known = _hostContents;
    const contents = await Host.getConfig();
    // Another window saved while this one was disconnected: its config is newer.
    if (_hostContents !== known) _unsentSave = null;
    else if (
      contents !== null &&
      contents !== known &&
      !_unechoedSaves.includes(contents)
    ) {
      _unsentSave = null;
      Host.selfDispatch({
        name: "MAIN->CLIENT::config-changed",
        payload: { contents },
      });
    }
    if (_unsentSave) sendSave(_unsentSave);
    if (_hostConfigUnsent) pushHostConfig();
  });
  Host.onEvent("MAIN->CLIENT::config-changed", (e) => {
    _hostContents = e.contents;
    const echoed = _unechoedSaves.indexOf(e.contents);
    if (echoed !== -1) {
      _unechoedSaves.splice(0, echoed + 1);
      // The echo of our own save: the config in memory is that one or newer,
      // unless another window's config came in while the echo was on its way.
      // The host saved ours after that one, so the last echo is applied again.
      if (!_replacedWhileSaving || _unechoedSaves.length) return;
    }
    _replacedWhileSaving = echoed === -1 && _unechoedSaves.length > 0;
    _lastSavedConfig = JSON.parse(e.contents); // should be a deep copy
    updateConfig(JSON.parse(e.contents));
  });

  const contents = await Host.getConfig();
  _hostContents = contents;
  if (!contents) {
    updateConfig(defaultConfig());
    return;
  }

  let config: Config;
  try {
    config = upgradeConfig(JSON.parse(contents));
  } catch (error) {
    // Not JSON (a file cut short, for example), or JSON that is not a config
    // this version can read. Nothing is sent here: the host is not connected yet.
    console.warn("The saved config cannot be used; using the defaults.", error);
    _keepSavedFile = true;
    updateConfig(defaultConfig());
    return;
  }

  updateConfig(config);
}

export function poeWebApi() {
  const { realm, preferredTradeSite, language } = AppConfig();
  if (preferredTradeSite === "www") {
    return "www.pathofexile.com";
  }
  switch (language) {
    case "en":
      return "www.pathofexile.com";
    case "ru":
      return "ru.pathofexile.com";
    case "cmn-Hant":
      return realm === "pc-garena" ? "pathofexile.tw" : "www.pathofexile.com";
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
}

export enum TipsFrequency {
  Always = 1,
  MoreOften = 2,
  Normal = 3,
  Rarely = 4,
  VeryRarely = 5,
  Never = 6,
}

export interface Config {
  configVersion: number;
  leagueId?: string;
  overlayKey: string;
  overlayBackground: string;
  overlayBackgroundClose: boolean;
  hideOverlayOnBlur: boolean;
  clipboardReadDelay: number;
  itemCopyMode: ItemCopyMode;
  screenOcrEnabled: boolean;
  consoleStream: boolean;
  /** Configs saved before it have no such field: off. */
  screenOcrLog?: boolean;
  screenOcrLanguage:
    | "auto"
    | "en"
    | "ru"
    | "cmn-Hant"
    | "ko"
    | "ja"
    | "de"
    | "es"
    | "pt"
    | "fr"
    | "th";
  commands: Array<{
    text: string;
    hotkey: string | null;
    send: boolean;
  }>;
  chatKey: string;
  clientLog: string | null;
  gameConfig: string | null;
  lootFilterPath: string; // empty is off
  windowTitle: string;
  logKeys: boolean;
  accountName: string;
  stashScroll: boolean;
  language:
    "en" | "ru" | "cmn-Hant" | "ko" | "ja" | "de" | "es" | "pt" | "fr" | "th";
  preferredTradeSite: "default" | "www";
  realm: "pc-ggg" | "pc-garena";
  widgets: widget.Widget[];
  fontSize: number;
  largeControls: boolean;
  showAttachNotification: boolean;
  overlayAlwaysClose: boolean;
  enableAlphas: boolean;
  alphas: Array<"library" | "beta-coe" | "counter">;
  tipsFrequency: TipsFrequency;
  readClientLog: boolean; // default to false, opt-in only
  priceCheckHistory: PriceCheckEntry[] | null; // null is off and keeps nothing
  wornItems: WornItems;
  /** Buttons of the Gamepad API that stand for the price check hotkey; empty is off. */
  gamepadPriceCheck: number[];
}

export const defaultConfig = (): Config => ({
  configVersion: 64,
  overlayKey: "Shift + Space",
  overlayBackground: "rgba(129, 139, 149, 0.15)",
  overlayBackgroundClose: true,
  overlayAlwaysClose: false,
  hideOverlayOnBlur: false,
  clipboardReadDelay: CLIPBOARD_READ_DELAY.default,
  itemCopyMode: "plain",
  screenOcrEnabled: false,
  consoleStream: false,
  screenOcrLanguage: "auto",
  showAttachNotification: true,
  commands: [
    {
      text: "/hideout",
      hotkey: "F5",
      send: true,
    },
    {
      text: "/exit",
      hotkey: "F9",
      send: true,
    },
    {
      text: "@last ty",
      hotkey: null,
      send: true,
    },
    {
      text: "/invite @last",
      hotkey: null,
      send: true,
    },
    {
      text: "/tradewith @last",
      hotkey: null,
      send: true,
    },
    {
      text: "/hideout @last",
      hotkey: null,
      send: true,
    },
  ],
  chatKey: "Enter",
  clientLog: null,
  gameConfig: null,
  lootFilterPath: "",
  windowTitle: "",
  logKeys: false,
  accountName: "",
  stashScroll: true,
  language: "en",
  preferredTradeSite: "default",
  realm: "pc-ggg",
  fontSize: 16,
  largeControls: false,
  widgets: widgetRegistry.widgets.reduce<widget.Widget[]>(
    (widgets, { widget }) => {
      const res: widget.Widget[] = [];
      if (widget.instances === "single") {
        res.push(widget.initInstance!());
      } else if (
        widget.instances === "multi" &&
        widget.defaultInstances != null
      ) {
        res.push(...widget.defaultInstances());
      }
      for (const config of res) {
        config.wmId = widgets.length + 1;
        widgets.push(config);
      }
      return widgets;
    },
    [],
  ),
  enableAlphas: false, // default to false, opt-in only
  alphas: [],
  tipsFrequency: TipsFrequency.Normal,
  readClientLog: false, // default to false, opt-in only
  priceCheckHistory: null,
  wornItems: {},
  gamepadPriceCheck: [],
});

export function upgradeConfig(_config: Config): Config {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const config = _config as Omit<Config, "widgets"> & {
    widgets: Array<Record<string, any>>;
  };

  // Every step compares configVersion; without a number (`undefined < 3` is false) every step is skipped.
  if (typeof config.configVersion !== "number") {
    throw new Error("The saved config has no configVersion.");
  }

  if (config.configVersion < 3) {
    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "image-strip")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      wmZorder: null,
    });

    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "delve-grid")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      wmZorder: null,
    });

    config.widgets.find((w) => w.wmType === "menu")!.alwaysShow = false;

    config.configVersion = 3;
  }

  if (config.configVersion < 4) {
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.chaosPriceThreshold = 0.05;

    const mapCheck = config.widgets.find((w) => w.wmType === "map-check")!;
    (mapCheck as any).selectedStats.forEach((e: any) => {
      e.matcher = e.matchRef;
      e.matchRef = undefined;
    });

    {
      const widgets = config.widgets.filter((w) => w.wmType === "image-strip")!;
      widgets.forEach((imgStrip: any) => {
        imgStrip.images.forEach((e: any, idx: number) => {
          e.id = idx;
        });
      });
    }

    config.configVersion = 4;
  }

  if (config.configVersion < 5) {
    config.commands.forEach((cmd) => {
      cmd.send = true;
    });

    config.configVersion = 5;
  }

  if (config.configVersion < 6) {
    config.widgets.find((w) => w.wmType === "price-check")!.showRateLimitState =
      (config as any).logLevel === "debug";
    config.widgets.find((w) => w.wmType === "price-check")!.apiLatencySeconds =
      2;

    config.configVersion = 6;
  }

  if (config.configVersion < 7) {
    const mapCheck = config.widgets.find((w) => w.wmType === "map-check")!;
    mapCheck.wmType = "item-check";
    mapCheck.maps = { selectedStats: mapCheck.selectedStats };
    mapCheck.selectedStats = undefined;
    (config as any).itemCheckKey = (config as any).mapCheckKey || null;
    (config as any).mapCheckKey = undefined;

    config.configVersion = 7;
  }

  if (config.configVersion < 8) {
    const itemCheck = config.widgets.find((w) => w.wmType === "item-check")!;
    (itemCheck as ItemCheckWidget).maps.showNewStats = false;
    itemCheck.maps.selectedStats = (
      itemCheck as ItemCheckWidget
    ).maps.selectedStats.map((entry) => ({
      matcher: entry.matcher,
      decision: (entry as any).valueDanger
        ? "danger"
        : (entry as any).valueWarning
          ? "warning"
          : (entry as any).valueDesirable
            ? "desirable"
            : "seen",
    }));

    config.configVersion = 8;
  }

  if (config.configVersion < 9) {
    config.widgets.find((w) => w.wmType === "price-check")!.collapseListings =
      "api";

    config.widgets.find((w) => w.wmType === "price-check")!.smartInitialSearch =
      true;
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.lockedInitialSearch = true;

    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.activateStockFilter = false;

    config.configVersion = 9;
  }

  if (config.configVersion < 10) {
    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "settings")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    const priceCheck = config.widgets.find((w) => w.wmType === "price-check")!;
    priceCheck.hotkey = (config as any).priceCheckKey;
    priceCheck.hotkeyHold = (config as any).priceCheckKeyHold;
    priceCheck.hotkeyLocked = (config as any).priceCheckLocked;
    priceCheck.showSeller = (config as any).showSeller;
    priceCheck.searchStatRange = (config as any).searchStatRange;
    priceCheck.showCursor = (config as any).priceCheckShowCursor;

    if (priceCheck.chaosPriceThreshold === 0.05) {
      priceCheck.chaosPriceThreshold = 0;
    }

    config.configVersion = 10;
  }

  if (config.configVersion < 11) {
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.requestPricePrediction = false;

    config.configVersion = 11;
  }

  if (config.configVersion < 12) {
    const afterSettings = config.widgets.findIndex(
      (w) => w.wmType === "settings",
    );
    config.widgets.splice(afterSettings + 1, 0, {
      ...defaultConfig().widgets.find((w) => w.wmType === "item-search")!,
      wmWants: "show",
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.realm = "pc-ggg";
    if (config.language === ("zh_TW" as string)) {
      config.language = "cmn-Hant";
    }

    config.configVersion = 12;
  }

  if (config.configVersion < 13) {
    config.showAttachNotification = true;

    config.configVersion = 13;
  }

  if (config.configVersion < 14) {
    const imgWidgets = config.widgets.filter(
      (w) => w.wmType === "image-strip",
    ) as widget.ImageStripWidget[];
    imgWidgets.forEach((imgStrip) => {
      imgStrip.images.forEach((e) => {
        e.url = e.url.startsWith("app-file://")
          ? e.url.slice("app-file://".length)
          : e.url;
      });
    });

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.wikiKey = (config as any).wikiKey;
    itemCheck.poedbKey = null;
    itemCheck.craftOfExileKey = (config as any).craftOfExileKey;
    itemCheck.stashSearchKey = null;

    config.configVersion = 14;
  }

  if (config.configVersion < 15) {
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.builtinBrowser = false;

    const itemSearch = config.widgets.find(
      (w) => w.wmType === "item-search",
    ) as ItemSearchWidget;
    itemSearch.ocrGemsKey = null;

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.maps.profile = 1;
    for (const stat of itemCheck.maps.selectedStats) {
      const p1decision =
        stat.decision === "danger"
          ? "d"
          : stat.decision === "warning"
            ? "w"
            : stat.decision === "desirable"
              ? "g"
              : "s";

      stat.decision = `${p1decision}--`;
    }

    config.configVersion = 15;
  }

  if (config.configVersion < 16) {
    const delve = config.widgets.find(
      (w) => w.wmType === "delve-grid",
    ) as widget.DelveGridWidget;
    delve.toggleKey = (config as any).delveGridKey;

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.hotkey = (config as any).itemCheckKey;

    if (itemCheck.maps.profile === undefined) {
      itemCheck.maps.profile = 1;
      itemCheck.maps.selectedStats = [];
    }

    config.configVersion = 16;
  }

  if (config.configVersion < 17) {
    // config.preferredTradeSite = config.language;
    config.configVersion = 17;
  }

  if (config.configVersion < 18) {
    config.enableAlphas = false;
    config.alphas = [];
    config.preferredTradeSite = "default";
    config.configVersion = 18;
  }

  if (config.configVersion < 19) {
    config.widgets.find((w) => w.wmType === "price-check")!.defaultAllSelected =
      false;
    config.configVersion = 19;
  }

  if (config.configVersion < 21) {
    config.widgets.find((w) => w.wmType === "price-check")!.itemHoverTooltip =
      "keybind";

    config.alphas = [];

    config.configVersion = 21;
  }

  const priceCheck = config.widgets.find(
    (w) => w.wmType === "price-check",
  ) as widget.PriceCheckWidget;
  if (priceCheck.listingType === undefined) {
    priceCheck.listingType = "securable";
  }
  if (priceCheck.defaultCurrency === undefined) {
    priceCheck.defaultCurrency = null;
  }

  for (const widget of config.widgets) {
    if (widget.wmType === "stash-search") {
      (widget as StashSearchWidget).enableHotkeys ??= true;
    }
  }

  if (config.logKeys === undefined) {
    config.logKeys = false;
  }

  if (config.configVersion < 22) {
    // NOTE: v0.7.0
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.autoFillEmptyRuneSockets = false;

    config.tipsFrequency = TipsFrequency.Normal;

    config.configVersion = 22;
  }

  if (config.configVersion < 23) {
    for (const widget of config.widgets) {
      for (let i = 0; i < widget.wmFlags.length; ++i) {
        if (widget.wmFlags[i] === "skip-menu") {
          widget.wmFlags[i] = "menu::skip";
        }
      }
      if (widget.wmType === "settings") {
        widget.wmFlags = widget.wmFlags.filter(
          (flag: string) => !flag.startsWith("settings::"),
        );
      }
    }

    const itemSearch = config.widgets.find(
      (w) => w.wmType === "item-search",
    ) as widget.Widget;
    itemSearch.wmTitle = "{icon=fa-search}";
    const settings = config.widgets.find(
      (w) => w.wmType === "settings",
    ) as widget.Widget;
    settings.wmTitle = "{icon=fa-cog}";

    // make sure icon for settings comes first in the widget menu
    config.widgets.sort((a, b) => {
      if (a.wmType === "settings") return -1;
      if (b.wmType === "settings") return 1;
      return 0;
    });

    config.configVersion = 23;
  }
  if (config.configVersion < 24) {
    // NOTE: v0.8.0
    config.widgets.find((w) => w.wmType === "price-check")!.alwaysShowTier =
      false;

    config.configVersion = 24;
  }
  if (config.configVersion < 25) {
    // NOTE: v0.9.0 || poe0.2.0
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.openItemEditorAbove = false;

    config.configVersion = 25;
  }

  if (config.configVersion < 26) {
    // NOTE: v0.11.0 || poe0.3.0
    // Removes item filter generator
    config.widgets = config.widgets.filter(
      (w) => w.wmType !== "filter-generator",
    );

    config.configVersion = 26;
  }
  if (config.configVersion < 27) {
    // NOTE: v0.12.4 || poe0.3.0c

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.samePricedKey = null;

    config.configVersion = 27;
  }
  if (config.configVersion < 28) {
    // NOTE: v0.12.7 || poe0.3.0c

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.samePricedType = "both";

    config.configVersion = 28;
  }
  if (config.configVersion < 29) {
    // NOTE: v0.13.0 || poe0.4.0
    const itemSearchId: number = config.widgets.find(
      (w) => w.wmType === "item-search",
    )!.wmId;
    // splicing to insert after the item-search widget, for positioning on the main overlay
    config.widgets.splice(itemSearchId, 0, {
      ...defaultConfig().widgets.find(
        (w) => w.wmType === "experience-tracker",
      )!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.tipsFrequency = TipsFrequency.Never;

    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.coreCurrency = "exalted";
    priceCheck.currencyVolume = "both";

    config.readClientLog = false; // default to false, opt-in only

    config.configVersion = 29;
  }

  if (config.configVersion < 30) {
    // NOTE: v0.14.0 || poe0.4.0d
    const itemSearchId: number = config.widgets.find(
      (w) => w.wmType === "item-search",
    )!.wmId;
    // splicing to insert after the item-search widget, for positioning on the main overlay
    config.widgets.splice(itemSearchId, 0, {
      ...defaultConfig().widgets.find((w) => w.wmType === "library")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.configVersion = 30;
  }

  if (config.configVersion < 31) {
    // NOTE: v0.15.0 || poe0.4.0k
    // removed
    // const priceCheck = config.widgets.find(
    //   (w) => w.wmType === "price-check",
    // ) as widget.PriceCheckWidget;
    // priceCheck.rememberListingType = false;

    config.configVersion = 31;
  }

  if (config.configVersion < 32) {
    // NOTE: v0.15.0 || poe0.5.1
    const priceCheck = config.widgets.find((w) => w.wmType === "price-check")!;
    priceCheck.initialDelay = 48;

    config.configVersion = 32;
  }

  if (config.configVersion < 33) {
    // NOTE: v0.15.6 || poe0.5.2
    const libraryWidget = config.widgets.find(
      (w) => w.wmType === "library",
    ) as LibraryWidget;
    libraryWidget.selectedProfile = "chaos";
    libraryWidget.profiles.chaos!.modOpts.generation = true;

    // why is this one higher?
    config.configVersion = 34;
  }

  if (config.configVersion < 35) {
    // NOTE: v0.16.0 || poe0.5.5
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.savedAugments = {};

    config.hideOverlayOnBlur = false;

    config.configVersion = 35;
  }

  if (config.configVersion < 36) {
    config.itemCopyMode = getItemCopyMode(
      config.configVersion,
      config.itemCopyMode,
    );
    config.configVersion = 36;
  } else {
    config.itemCopyMode = getItemCopyMode(
      config.configVersion,
      config.itemCopyMode,
    );
  }

  // Only the fork's step 37 writes screenOcrEnabled: past 36 without it, the config is upstream's and takes the fork's steps from 37.
  if (config.configVersion > 36 && config.screenOcrEnabled === undefined) {
    config.configVersion = 36;
  }
  if (config.configVersion < 37) {
    config.screenOcrEnabled = false;
    config.configVersion = 37;
  }
  if (config.configVersion < 38) {
    config.screenOcrLanguage = "auto";
    config.configVersion = 38;
  }
  if (config.configVersion < 39) {
    if (
      config.windowTitle === "Path of Exile" ||
      config.windowTitle === "Path of Exile 2"
    ) {
      config.windowTitle = "";
    }
    config.configVersion = 39;
  }
  if (config.configVersion < 40) {
    // Upstream runs this migration as version 36; the fork had already used 36-39.
    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.filterBladeKey ??= null;

    config.configVersion = 40;
  }

  if (config.configVersion < 41) {
    // the Italian OCR model was removed
    if ((config.screenOcrLanguage as string) === "it") {
      config.screenOcrLanguage = "auto";
    }

    config.configVersion = 41;
  }

  if (config.configVersion < 42) {
    config.chatKey = "Enter";

    config.configVersion = 42;
  }

  if (config.configVersion < 43) {
    // One clipboard read per item press: restoring the clipboard was a second read,
    // and one read delay replaces the price check's first poll delay.
    delete (config as Record<string, any>).restoreClipboard;
    const priceCheck = config.widgets.find((w) => w.wmType === "price-check");
    config.clipboardReadDelay = clampClipboardReadDelay(
      Math.max(CLIPBOARD_READ_DELAY.default, priceCheck?.initialDelay ?? 0),
    );
    delete priceCheck?.initialDelay;

    config.configVersion = 43;
  }

  if (config.configVersion < 44) {
    // Game version 1.0 has no "Burning Ground" on maps: the modifier is
    // "Area has patches of Ignited Ground". Only the shipped search is changed.
    for (const widget of config.widgets) {
      if (widget.wmType !== "stash-search") continue;
      for (const entry of (widget as StashSearchWidget).entries) {
        if (entry.text === '"Burning Ground"') entry.text = '"Ignited Ground"';
      }
    }

    config.configVersion = 44;
  }

  if (config.configVersion < 45) {
    // the currency rates widget, hidden until it is shown from the menu
    if (!config.widgets.some((w) => w.wmType === "currency-rates")) {
      config.widgets.push({
        ...defaultConfig().widgets.find((w) => w.wmType === "currency-rates")!,
        wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      });
    }

    config.configVersion = 45;
  }

  if (config.configVersion < 46) {
    // the list of recent price checks, off until the user turns it on
    config.priceCheckHistory = null;

    config.configVersion = 46;
  }
  if (config.configVersion < 47) {
    // the quick value the player picked for each stat, none yet
    for (const widget of config.widgets) {
      if (widget.wmType === "price-check") {
        (widget as widget.PriceCheckWidget).statRollChoices ??= {};
      }
    }

    config.configVersion = 47;
  }

  if (config.configVersion < 48) {
    // the saved searches widget, hidden until it is shown from the menu
    if (!config.widgets.some((w) => w.wmType === "saved-searches")) {
      config.widgets.push({
        ...defaultConfig().widgets.find((w) => w.wmType === "saved-searches")!,
        wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      });
    }

    config.configVersion = 48;
  }

  if (config.configVersion < 49) {
    // the buttons of the item check under a price check (upstream's step 37)
    for (const widget of config.widgets) {
      if (widget.wmType === "price-check") {
        (widget as widget.PriceCheckWidget).showItemCheck ??= true;
      }
    }

    config.configVersion = 49;
  }

  if (config.configVersion < 50) {
    // a price check starts with the item's modifiers ticked (owner, 2026-12-17);
    // the setting stays, to start with none again
    for (const widget of config.widgets) {
      if (widget.wmType === "price-check") {
        (widget as widget.PriceCheckWidget).defaultAllSelected = true;
      }
    }

    config.configVersion = 50;
  }

  if (config.configVersion < 51) {
    // the longer lists with names and headings, only for a list still as shipped
    for (const widget of config.widgets) {
      if (widget.wmType !== "stash-search") continue;
      const search = widget as StashSearchWidget;
      const shipped = SHIPPED_SEARCHES.find(({ before }) =>
        isDeepEqual(
          search.entries.map((entry) => [entry.text, entry.name, entry.hotkey]),
          before.texts.map((text) => [text, "", null]),
        ),
      );
      if (!shipped) continue;

      search.entries = shipped.entries();
      // the longer lists need the room: move a widget nobody moved
      const { x, y } = shipped.before.anchor;
      if (search.anchor.x === x && search.anchor.y === y) {
        search.anchor = { ...search.anchor, ...shipped.anchor };
      }
    }

    config.configVersion = 51;
  }

  if (config.configVersion < 52) {
    config.consoleStream = false;
    config.configVersion = 52;
  }

  if (config.configVersion < 53) {
    // the campaign rewards widget, hidden until it is shown from the menu
    if (!config.widgets.some((w) => w.wmType === "campaign-rewards")) {
      config.widgets.push({
        ...defaultConfig().widgets.find(
          (w) => w.wmType === "campaign-rewards",
        )!,
        wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      });
    }

    config.configVersion = 53;
  }

  if (config.configVersion < 54) {
    for (const widget of config.widgets) {
      if (widget.wmType === "timer") {
        (widget as widget.StopwatchWidget).recordSplits = false;
      }
    }

    config.configVersion = 54;
  }

  if (config.configVersion < 55) {
    for (const widget of config.widgets) {
      if (widget.wmType === "timer") {
        (widget as widget.StopwatchWidget).showMapSession = false;
      }
    }

    config.configVersion = 55;
  }

  if (config.configVersion < 56) {
    // the rules for which stats start ticked, none yet
    for (const widget of config.widgets) {
      if (widget.wmType === "price-check") {
        (widget as widget.PriceCheckWidget).tickRules ??= [];
      }
    }

    config.configVersion = 56;
  }

  if (config.configVersion < 57) {
    // saved searches can have a folder; none has one yet
    config.configVersion = 57;
  }

  if (config.configVersion < 58) {
    config.largeControls = false;
    config.configVersion = 58;
  }

  if (config.configVersion < 59) {
    // the items the player says they wear, none yet
    config.wornItems = {};

    config.configVersion = 59;
  }

  if (config.configVersion < 60) {
    config.lootFilterPath = "";
    config.configVersion = 60;
  }

  if (config.configVersion < 61) {
    // the controller button for the price check, off
    config.gamepadPriceCheck = [];

    config.configVersion = 61;
  }

  if (config.configVersion < 62) {
    // upstream's 38
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.bulkApi ??= false;
    priceCheck.bulkApiHintShow ??= 10;

    config.configVersion = 62;
  }

  if (config.configVersion < 63) {
    // the tier of every modifier shows (owner, 2026-12-31); the setting stays,
    // to show only tiers 1 and 2 again
    for (const widget of config.widgets) {
      if (widget.wmType === "price-check") {
        (widget as widget.PriceCheckWidget).alwaysShowTier = true;
      }
    }

    config.configVersion = 63;
  }

  if (config.configVersion < 64) {
    // the pins and words of Timeless Jewels: validTimeless below fills them in
    config.configVersion = 64;
  }

  // the menu and the price check need a list of whole entries, whatever the file holds
  config.priceCheckHistory = validHistory(config.priceCheckHistory);
  config.wornItems = validWornItems(config.wornItems);
  config.gamepadPriceCheck = validGamepadButtons(config.gamepadPriceCheck);
  for (const widget of config.widgets) {
    if (widget.wmType === "saved-searches") {
      const saved = widget as SavedSearchesWidget;
      saved.searches = validSavedSearches(saved.searches);
    } else if (widget.wmType === "timer") {
      const stopwatch = widget as widget.StopwatchWidget;
      stopwatch.splitBests = validBests(stopwatch.splitBests);
    }
    if (widget.wmType === "campaign-rewards") {
      const saved = widget as CampaignRewardsWidget;
      saved.rewards = validRewards(saved.rewards);
    }
    if (widget.wmType === "price-check") {
      const priceCheck = widget as widget.PriceCheckWidget;
      priceCheck.tickRules = validTickRules(priceCheck.tickRules);
      Object.assign(
        priceCheck,
        validTimeless(priceCheck.timelessSockets, priceCheck.timelessWanted),
      );
    }
  }

  /* eslint-enable */

  return config as unknown as Config;
}

/** Every hotkey main registers for this config, as getConfigForHost sends them. */
export function shortcutActions(config: Config): ShortcutAction[] {
  const actions: ShortcutAction[] = [];
  const widgetOf = (type: string) =>
    config.widgets.find((w) => w.wmType === type);

  const priceCheck = widgetOf("price-check") as widget.PriceCheckWidget;
  if (priceCheck.hotkey) {
    actions.push({
      shortcut: `${priceCheck.hotkeyHold} + ${priceCheck.hotkey}`,
      action: { type: "copy-item", target: "price-check", focusOverlay: false },
      keepModKeys: true,
    });
  }
  if (priceCheck.hotkeyLocked) {
    actions.push({
      shortcut: priceCheck.hotkeyLocked,
      action: { type: "copy-item", target: "price-check", focusOverlay: true },
    });
  }
  actions.push({
    shortcut: config.overlayKey,
    action: { type: "toggle-overlay" },
  });
  const itemCheck = widgetOf("item-check") as ItemCheckWidget;
  if (itemCheck.wikiKey) {
    actions.push({
      shortcut: itemCheck.wikiKey,
      action: { type: "copy-item", target: "open-wiki" },
    });
  }
  if (itemCheck.craftOfExileKey) {
    actions.push({
      shortcut: itemCheck.craftOfExileKey,
      action: { type: "copy-item", target: "open-craft-of-exile" },
    });
  }
  if (itemCheck.filterBladeKey) {
    actions.push({
      shortcut: itemCheck.filterBladeKey,
      action: { type: "copy-item", target: "open-filterblade" },
    });
  }
  if (itemCheck.poedbKey) {
    actions.push({
      shortcut: itemCheck.poedbKey,
      action: { type: "copy-item", target: "open-poedb" },
    });
  }
  if (itemCheck.stashSearchKey) {
    actions.push({
      shortcut: itemCheck.stashSearchKey,
      action: { type: "copy-item", target: "search-similar" },
    });
  }
  if (itemCheck.samePricedKey) {
    actions.push({
      shortcut: itemCheck.samePricedKey,
      action: { type: "copy-item", target: "search-same-priced" },
    });
  }
  if (itemCheck.hotkey) {
    actions.push({
      shortcut: itemCheck.hotkey,
      action: { type: "copy-item", target: "item-check", focusOverlay: true },
    });
  }
  const library = widgetOf("library") as LibraryWidget;
  if (library.logItemKey) {
    actions.push({
      shortcut: library.logItemKey,
      keepModKeys: true,
      action: { type: "copy-item", target: "log-item" },
    });
  }

  const delveGrid = widgetOf("delve-grid") as widget.DelveGridWidget;
  if (delveGrid.toggleKey) {
    actions.push({
      shortcut: delveGrid.toggleKey,
      action: { type: "trigger-event", target: "delve-grid" },
      keepModKeys: true,
    });
  }
  const xpTracker = widgetOf("experience-tracker") as XpWidget | undefined;
  if (xpTracker?.toggleKey) {
    actions.push({
      shortcut: xpTracker.toggleKey,
      action: { type: "trigger-event", target: "experience-tracker" },
      keepModKeys: true,
    });
  }
  for (const command of config.commands) {
    if (command.hotkey) {
      actions.push({
        shortcut: command.hotkey,
        action: {
          type: "paste-in-chat",
          text: command.text,
          send: command.send,
        },
      });
    }
  }
  for (const widget of config.widgets) {
    if (widget.wmType === "stash-search") {
      const stashSearch = widget as StashSearchWidget;
      if (!stashSearch.enableHotkeys) continue;

      for (const entry of stashSearch.entries) {
        if (entry.hotkey && entry.text.trim()) {
          actions.push({
            shortcut: entry.hotkey,
            action: { type: "stash-search", text: entry.text },
          });
        }
      }
    } else if (widget.wmType === "timer") {
      const stopwatch = widget as widget.StopwatchWidget;
      if (stopwatch.toggleKey) {
        actions.push({
          shortcut: stopwatch.toggleKey,
          keepModKeys: true,
          action: {
            type: "trigger-event",
            target: `stopwatch-start-stop:${widget.wmId}`,
          },
        });
      }
      if (stopwatch.resetKey) {
        actions.push({
          shortcut: stopwatch.resetKey,
          keepModKeys: true,
          action: {
            type: "trigger-event",
            target: `stopwatch-reset:${widget.wmId}`,
          },
        });
      }
    } else if (widget.wmType === "item-search") {
      const itemSearch = widget as ItemSearchWidget;
      // Reads the screen, so only with the experimental OCR setting on.
      if (itemSearch.ocrGemsKey && config.screenOcrEnabled) {
        actions.push({
          shortcut: itemSearch.ocrGemsKey,
          keepModKeys: true,
          action: { type: "ocr-text", target: "heist-gems" },
        });
      }
    }
  }

  return actions;
}

function getConfigForHost(): HostConfig {
  const config = AppConfig();
  const library = AppConfig("library") as LibraryWidget;

  return {
    shortcuts: shortcutActions(config),
    itemCopyMode: config.itemCopyMode,
    screenOcrEnabled: config.screenOcrEnabled,
    consoleStream: config.consoleStream,
    gamepadPriceCheck: config.gamepadPriceCheck.length > 0,
    screenOcrLog: config.screenOcrEnabled && config.screenOcrLog === true,
    clientLog: config.clientLog,
    gameConfig: config.gameConfig,
    lootFilterPath: config.lootFilterPath,
    stashScroll: config.stashScroll,
    overlayKey: config.overlayKey,
    logKeys: config.logKeys,
    windowTitle: config.windowTitle,
    language: config.language,
    screenOcrLanguage:
      config.screenOcrLanguage === "auto"
        ? config.language
        : config.screenOcrLanguage,
    readClientLog: config.readClientLog,
    libraryAlpha: config.enableAlphas && config.alphas.includes("library"),
    libraryOutputPath: library.libraryOutputPath,
    clipboardReadDelay: config.clipboardReadDelay,
    hideOverlayOnBlur: config.hideOverlayOnBlur,
    chatKey: config.chatKey,
  };
}
