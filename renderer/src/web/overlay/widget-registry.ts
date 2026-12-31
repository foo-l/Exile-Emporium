import type { Component } from "vue";
import type { WidgetSpec } from "./interfaces";
import { AppConfig } from "@/web/Config";
import WidgetTimer from "../stopwatch/WidgetTimer.vue";
import WidgetStashSearch from "../stash-search/WidgetStashSearch.vue";
import WidgetMenu from "./WidgetMenu.vue";
import PriceCheckWindow from "@/web/price-check/PriceCheckWindow.vue";
import WidgetItemCheck from "@/web/item-check/WidgetItemCheck.vue";
import WidgetImageStrip from "./WidgetImageStrip.vue";
import WidgetDelveGrid from "./WidgetDelveGrid.vue";
import WidgetItemSearch from "../item-search/WidgetItemSearch.vue";
import WidgetSettings from "../settings/SettingsWindow.vue";
import WidgetXpTracker from "../leveling/WidgetXpTracker.vue";
import WidgetNotepad from "../notepad/WidgetNotepad.vue";
import WidgetLibrary from "../library/WidgetLibrary.vue";
import WidgetCurrencyRates from "../currency-rates/WidgetCurrencyRates.vue";
import WidgetSavedSearches from "../saved-searches/WidgetSavedSearches.vue";
import WidgetCampaignRewards from "../campaign-rewards/WidgetCampaignRewards.vue";
import WidgetCounter from "../counter/WidgetCounter.vue";

type WidgetComponent = Component & { widget: WidgetSpec };

/** An experimental widget is offered and shown only while its option is on. */
export function isWidgetEnabled(wmType: string): boolean {
  if (wmType !== "counter") return true;
  const { enableAlphas, alphas } = AppConfig();
  return enableAlphas && alphas.includes("counter");
}

export const registry = {
  widgets: [] as WidgetComponent[],

  getWidgetComponent(wmType: string) {
    return this.widgets.find((component) => component.widget.type === wmType);
  },
};

// Core
registry.widgets.push(WidgetMenu as unknown as WidgetComponent);
registry.widgets.push(WidgetSettings as unknown as WidgetComponent);
// Extra
registry.widgets.push(WidgetItemSearch as unknown as WidgetComponent);
registry.widgets.push(WidgetXpTracker as unknown as WidgetComponent);
registry.widgets.push(WidgetTimer as unknown as WidgetComponent);
registry.widgets.push(WidgetStashSearch as unknown as WidgetComponent);
registry.widgets.push(PriceCheckWindow as unknown as WidgetComponent);
registry.widgets.push(WidgetItemCheck as unknown as WidgetComponent);
registry.widgets.push(WidgetImageStrip as unknown as WidgetComponent);
registry.widgets.push(WidgetDelveGrid as unknown as WidgetComponent);
registry.widgets.push(WidgetNotepad as unknown as WidgetComponent);
registry.widgets.push(WidgetLibrary as unknown as WidgetComponent);
registry.widgets.push(WidgetCurrencyRates as unknown as WidgetComponent);
registry.widgets.push(WidgetSavedSearches as unknown as WidgetComponent);
registry.widgets.push(WidgetCampaignRewards as unknown as WidgetComponent);
registry.widgets.push(WidgetCounter as unknown as WidgetComponent);
