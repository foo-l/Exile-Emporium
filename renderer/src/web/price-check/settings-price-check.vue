<template>
  <div class="max-w-md p-2">
    <div class="mb-2" v-if="!leagues.error.value">
      <div class="mb-1 flex-1">
        {{ t("league") }}
        <button
          class="btn"
          @click="leagues.load"
          :disabled="leagues.isLoading.value"
        >
          {{ t("Refresh") }}
        </button>
      </div>
      <div v-if="leagues.isLoading.value" class="mb-4">
        <i class="fas fa-info-circle text-gray-600"></i>
        {{ t("app.leagues_loading") }}
      </div>
      <template v-else-if="leagues.list.value.length">
        <div class="mb-2 flex flex-col items-start gap-1 whitespace-nowrap">
          <ui-radio
            v-for="league of leagues.list.value"
            :key="league.id"
            v-model="leagueId"
            :value="league.id"
            >{{ league.text }}</ui-radio
          >
        </div>
        <div class="mb-4 flex gap-x-2">
          <div class="text-gray-500">{{ t("settings.private_league") }}</div>
          <input
            v-model="customLeagueId"
            placeholder="My League (PL12345)"
            class="mb-1 flex-1 rounded bg-gray-900 px-1"
          />
        </div>
        <div v-if="customLeagueId" class="-mt-3 mb-4 text-gray-500">
          <i class="fas fa-info-circle"></i>
          {{ t("settings.private_league_sign_in") }}
        </div>
      </template>
    </div>
    <ui-error-box v-else class="mb-4">
      <template #name>{{ t("app.leagues_failed") }}</template>
      <p>{{ t("app.leagues_failed_help_alt") }}</p>
      <template #actions>
        <button class="btn" @click="leagues.load">{{ t("Retry") }}</button>
      </template>
    </ui-error-box>
    <div class="mb-2">
      <div class="mb-1 flex-1">{{ t("settings.account_name") }}</div>
      <div class="mb-4">
        <input
          v-model="accountName"
          class="font-poe mb-1 block w-full rounded bg-gray-900 px-1"
        />
      </div>
    </div>
    <div class="mb-2">
      <div class="mb-1 flex-1">{{ t(":show_seller") }}</div>
      <div class="mb-1 flex">
        <ui-radio v-model="showSeller" :value="false" class="mr-4">{{
          t("No")
        }}</ui-radio>
        <ui-radio v-model="showSeller" value="account" class="mr-4">{{
          t("settings.account_name")
        }}</ui-radio>
        <ui-radio v-model="showSeller" value="ign">{{
          t("settings.last_char_name")
        }}</ui-radio>
      </div>
      <div class="mb-4 italic text-gray-500">{{ t(":highlight_hint") }}</div>
    </div>
    <div class="mb-2">
      <div class="mb-1 flex-1">{{ t(":fill_rolls") }}</div>
      <div class="mb-4 flex">
        <div class="mr-6 flex">
          <span class="mr-1">+-</span>
          <input
            v-model.number="searchStatRange"
            class="font-poe mb-1 block w-16 rounded bg-gray-900 px-1 text-center"
          />
          <span class="ml-1">%</span>
        </div>
        <ui-radio v-model="searchStatRange" :value="0">{{
          t(":fill_roll_exact")
        }}</ui-radio>
      </div>
      <div v-if="rememberedCount" class="-mt-2 mb-4">
        <button class="btn" @click="forgetRemembered">
          {{ t(":forget_stat_values", [rememberedCount]) }}
        </button>
      </div>
    </div>
    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":core_currency") }}</div>
      <div class="mb-1 flex">
        <ui-radio
          v-for="currency of availableCoreCurrencies"
          v-model="coreCurrency"
          :value="currency.id"
          class="mr-4"
          use-bg-selection
        >
          <div class="flex flex-row items-center">
            <ui-item-img
              :icon="currency.icon"
              overflow-hidden
              class="h-8 w-8"
            />
            <div>{{ t(coreCurrencyName(currency)) }}</div>
          </div>
        </ui-radio>
      </div>
    </div>

    <ui-checkbox class="mb-4" v-model="activateStockFilter">{{
      t(":select_stock")
    }}</ui-checkbox>
    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":show_volume") }}</div>
      <div class="mb-1 flex">
        <ui-radio v-model="currencyVolume" value="none" class="mr-4">{{
          t("None")
        }}</ui-radio>
        <ui-radio v-model="currencyVolume" value="value" class="mr-4">{{
          t("Currency / Hour")
        }}</ui-radio>
        <ui-radio v-model="currencyVolume" value="item" class="mr-4">{{
          t("Items / Hour")
        }}</ui-radio>
        <ui-radio v-model="currencyVolume" value="both">{{
          t("Both")
        }}</ui-radio>
      </div>
    </div>
    <ui-checkbox class="mb-4" v-model="showCursor">{{
      t(":cursor_pos")
    }}</ui-checkbox>
    <ui-checkbox class="mb-4" v-model="keepHistory">{{
      t(":history", [historySize])
    }}</ui-checkbox>
    <div v-if="wornItems.length" class="mb-4">
      <div class="mb-1 flex-1">{{ t(":worn_items") }}</div>
      <div
        v-for="worn of wornItems"
        :key="worn.slot + worn.text"
        class="flex items-baseline gap-x-2 px-1 odd:bg-gray-800 even:bg-gray-700"
      >
        <button
          class="text-red-300"
          :title="t(':worn_item_delete')"
          :aria-label="t(':worn_item_delete')"
          @click="deleteWornItem(worn.slot, worn.text)"
        >
          <i class="far fa-times-circle" />
        </button>
        <div class="min-w-0 flex-1">{{ worn.name }}</div>
        <div class="text-gray-500">{{ t(slotLabel[worn.slot]) }}</div>
      </div>
    </div>
    <pob-import class="mb-4" @imported="importWornItems" />

    <div class="mb-4">
      <div class="mb-1 flex-1">{{ t(":use_tooltip_hover") }}</div>
      <div class="mb-1 flex">
        <ui-radio v-model="tooltipHover" value="off" class="mr-4">{{
          t(":use_tooltip_off")
        }}</ui-radio>
        <ui-radio v-model="tooltipHover" value="keybind" class="mr-4">{{
          t(":use_tooltip_keybind")
        }}</ui-radio>
        <ui-radio v-model="tooltipHover" value="always">{{
          t(":use_tooltip_always")
        }}</ui-radio>
      </div>
    </div>
    <ui-checkbox class="mb-4" v-model="showItemCheck">{{
      t(":show_item_check_links")
    }}</ui-checkbox>
    <ui-checkbox class="mb-4" v-model="defaultAllSelected">{{
      t(":default_all_selected")
    }}</ui-checkbox>
    <div v-if="tickRules.length" class="mb-4">
      <div class="mb-1 flex-1">{{ t(":tick_rules") }}</div>
      <div
        v-for="(rule, idx) of tickRules"
        :key="idx"
        class="flex items-baseline gap-x-2 px-1 odd:bg-gray-800 even:bg-gray-700"
      >
        <button
          class="text-red-300"
          :title="t(':tick_rule_delete')"
          :aria-label="t(':tick_rule_delete')"
          @click="deleteTickRule(idx)"
        >
          <i class="far fa-times-circle" />
        </button>
        <div class="min-w-0 flex-1">{{ statText(rule.stat) }}</div>
        <div class="text-gray-500">{{ tickRuleText(rule) }}</div>
      </div>
      <button class="btn mt-1" @click="deleteTickRules">
        {{ t(":tick_rules_delete_all") }}
      </button>
    </div>
    <ui-checkbox class="mb-4" v-model="defaultBaseItemOnMagic">{{
      t(":default_base_item_on_magic")
    }}</ui-checkbox>
    <ui-checkbox class="mb-4" v-model="alwaysShowTier">{{
      t(":always_show_tier")
    }}</ui-checkbox>

    <div class="mb-4 rounded border-2 border-gray-700">
      <div class="bg-gray-700 p-2">{{ t(":default_settings") }}</div>
      <online-filter-core
        class="p-2"
        api="trade"
        context="settings"
        :filters="onlineFilter"
      />
    </div>

    <div class="mb-4" :class="{ 'rounded bg-orange-600 p-2': builtinBrowser }">
      <ui-checkbox v-model="builtinBrowser">{{
        t(":enable_browser")
      }}</ui-checkbox>
      <div v-if="builtinBrowser" class="my-1">
        {{ t(":builtin_browser_warning") }}
      </div>
      <div v-if="builtinBrowser || bulkApi" class="mt-1">
        <ui-checkbox v-model="bulkApi">{{ t(":use_bulk") }}</ui-checkbox>
      </div>
    </div>
    <div class="mb-2 rounded border-2 border-gray-700">
      <div class="mb-2 bg-gray-700 p-2">{{ t(":warn_expensive") }}</div>
      <ui-checkbox
        class="mx-2 mb-4"
        :values="['app', 'api']"
        v-model="collapseListings"
        >{{ t(":accurate_collapsed") }}</ui-checkbox
      >
      <div class="mx-2 mb-2">
        <div class="mb-1 flex-1">{{ t(":auto_search") }}</div>
        <div class="mb-4 flex">
          <ui-toggle
            v-if="hotkeyQuick"
            v-model="smartInitialSearch"
            class="mr-6"
          >
            <span class="rounded bg-gray-900 px-2 text-gray-500">{{
              hotkeyQuick
            }}</span>
          </ui-toggle>
          <ui-toggle v-if="hotkeyLocked" v-model="lockedInitialSearch">
            <span class="rounded bg-gray-900 px-2 text-gray-500">{{
              hotkeyLocked
            }}</span>
          </ui-toggle>
        </div>
      </div>
      <div class="mx-2 mb-2">
        <div class="mb-1 flex-1">{{ t(":extra_delay") }}</div>
        <div class="flex">
          <div class="mr-6 flex">
            <input
              v-model.number="apiLatencySeconds"
              class="font-poe mb-1 block w-16 rounded bg-gray-900 px-1 text-center"
            />
            <span class="ml-2">{{ t("seconds") }}</span>
          </div>
        </div>
      </div>
    </div>

    <ui-collapsable :title="t(':warn_advanced')" :start-open="false">
      <!-- keep this at bottom -->
      <div class="mx-2 mb-2">
        <div class="mb-1 flex-1 border-b">{{ t(":saved_augments") }}</div>

        <div
          v-for="group in savedAugments"
          class="grid grid-cols-10 items-center odd:bg-gray-800 even:bg-gray-700"
          :key="group[0]"
        >
          <template v-if="group[1].length">
            <i
              class="far fa-times-circle mr-1 cursor-pointer text-right text-red-300"
              @click="removeAugmentByName(group[0])"
            />
            <div class="col-span-3 w-32">{{ group[0] }}</div>
            <ui-item-img
              v-for="aug in group[1]"
              :icon="aug ? aug.icon : '/images/augments/empty-socket.png'"
              :title="aug ? aug.augment : 'empty'"
              class="h-8 w-8"
            />
          </template>
        </div>
      </div>
    </ui-collapsable>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiRadio from "@/web/ui/UiRadio.vue";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import UiToggle from "@/web/ui/UiToggle.vue";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import type { PriceCheckWidget } from "@/web/overlay/interfaces";
import { useLeagues } from "../background/Leagues";
import { getAugmentNameByRef } from "./filters/fill-augments.js";
import { coreCurrencyName, usePoeninja } from "../background/Prices.js";
import UiItemImg from "../ui/UiItemImg.vue";
import OnlineFilterCore from "./trade/OnlineFilterCore.vue";
import { ItemFilters } from "./filters/interfaces.js";
import UiCollapsable from "../ui/UiCollapsable.vue";
import {
  AUGMENT_DATA_BY_AUGMENT,
  STAT_BY_REF_V2,
} from "@/assets/data/index.js";
import { useTickRuleText } from "./filters/tick-rule-text";
import { HISTORY_SIZE } from "./history";
import PobImport from "./worn-item/PobImport.vue";
import type { SlotImport } from "./worn-item/pob-import";
import {
  importWorn,
  listWorn,
  removeWorn,
  SLOT_LABEL,
  type EquipmentSlot,
} from "./worn-item/worn-items";

export default defineComponent({
  name: "price_check.name",
  components: {
    UiRadio,
    UiCheckbox,
    UiToggle,
    UiErrorBox,
    UiItemImg,
    OnlineFilterCore,
    UiCollapsable,
    PobImport,
  },
  props: configProp(),
  setup(props) {
    const configWidget = computed(() =>
      findWidget<PriceCheckWidget>("price-check", props.config)!,
    );

    const leagues = useLeagues();
    const { availableCoreCurrencies } = usePoeninja();
    const { t } = useI18nNs("price_check");

    return {
      t,
      // t() around it in the template draws the name again when the language changes
      coreCurrencyName,
      leagueId: configModelValue(() => props.config, "leagueId"),
      customLeagueId: computed<string>({
        get: () =>
          !leagues.list.value.some(
            (league) => league.id === props.config.leagueId,
          )
            ? (props.config.leagueId ?? "")
            : "",
        set: (value) => {
          props.config.leagueId = value;
        },
      }),
      accountName: configModelValue(() => props.config, "accountName"),
      showSeller: configModelValue(() => configWidget.value, "showSeller"),
      activateStockFilter: configModelValue(
        () => configWidget.value,
        "activateStockFilter",
      ),
      showCursor: configModelValue(() => configWidget.value, "showCursor"),
      historySize: HISTORY_SIZE,
      // on is an empty list, off is null: the list goes when the switch does
      keepHistory: computed({
        get: () => props.config.priceCheckHistory !== null,
        set: (on: boolean) => {
          props.config.priceCheckHistory = on ? [] : null;
        },
      }),
      wornItems: computed(() => listWorn(props.config.wornItems)),
      slotLabel: SLOT_LABEL,
      deleteWornItem(slot: EquipmentSlot, text: string) {
        props.config.wornItems = removeWorn(props.config.wornItems, slot, text);
      },
      importWornItems(found: SlotImport[]) {
        props.config.wornItems = importWorn(props.config.wornItems, found);
      },
      builtinBrowser: configModelValue(
        () => configWidget.value,
        "builtinBrowser",
      ),
      requestPricePrediction: configModelValue(
        () => configWidget.value,
        "requestPricePrediction",
      ),
      collapseListings: configModelValue(
        () => configWidget.value,
        "collapseListings",
      ),
      hotkeyQuick: computed(() =>
        configWidget.value.hotkey
          ? `${configWidget.value.hotkeyHold} + ${configWidget.value.hotkey}`
          : null,
      ),
      hotkeyLocked: computed(() => configWidget.value.hotkeyLocked),
      smartInitialSearch: configModelValue(
        () => configWidget.value,
        "smartInitialSearch",
      ),
      lockedInitialSearch: configModelValue(
        () => configWidget.value,
        "lockedInitialSearch",
      ),
      coreCurrency: configModelValue(() => configWidget.value, "coreCurrency"),
      currencyVolume: configModelValue(
        () => configWidget.value,
        "currencyVolume",
      ),
      searchStatRange: computed<number>({
        get() {
          return configWidget.value.searchStatRange;
        },
        set(value) {
          if (typeof value !== "number") return;

          if (value >= 0 && value <= 50) {
            configWidget.value.searchStatRange = value;
          }
        },
      }),
      apiLatencySeconds: computed<number>({
        get() {
          return configWidget.value.apiLatencySeconds;
        },
        set(value) {
          if (typeof value !== "number") return;

          configWidget.value.apiLatencySeconds = Math.min(
            Math.max(value, 0.5),
            10,
          );
        },
      }),
      defaultAllSelected: configModelValue(
        () => configWidget.value,
        "defaultAllSelected",
      ),
      defaultBaseItemOnMagic: configModelValue(
        () => configWidget.value,
        "defaultBaseItemOnMagic",
      ),
      leagues,
      availableCoreCurrencies,
      tooltipHover: configModelValue(
        () => configWidget.value,
        "itemHoverTooltip",
      ),
      alwaysShowTier: configModelValue(
        () => configWidget.value,
        "alwaysShowTier",
      ),
      getAugmentNameByRef,
      onlineFilter: {
        get league() {
          return props.config.leagueId!;
        },
        get offline() {
          return false;
        },
        get listed() {
          return null;
        },
        get onlineInLeague() {
          return false;
        },
        get currency() {
          return configWidget.value.defaultCurrency;
        },
        set currency(value) {
          configWidget.value.defaultCurrency = value;
        },
        get listingType() {
          return configWidget.value.listingType;
        },
        set listingType(value) {
          configWidget.value.listingType = value;
        },
        collapseListings: "api",
      } satisfies ItemFilters["trade"],
      savedAugments: computed(() =>
        Object.entries(configWidget.value.savedAugments).map(
          ([keys, arr]) =>
            [
              keys,
              arr.map((aug) =>
                aug ? AUGMENT_DATA_BY_AUGMENT[aug]?.at(0) : null,
              ),
            ] as const,
        ),
      ),
      // the quick values picked in the price check, one per stat
      rememberedCount: computed(
        () => Object.keys(configWidget.value.statRollChoices ?? {}).length,
      ),
      forgetRemembered() {
        configWidget.value.statRollChoices = {};
      },
      tickRules: computed(() => configWidget.value.tickRules),
      tickRuleText: useTickRuleText(),
      // in the app language; a stat the data does not know shows its ref
      statText(ref: string) {
        const found = STAT_BY_REF_V2(ref);
        const stat = found && "stats" in found ? found.stats[0] : found;
        return stat?.matchers[0].string ?? ref;
      },
      deleteTickRule(idx: number) {
        configWidget.value.tickRules = configWidget.value.tickRules.filter(
          (_, i) => i !== idx,
        );
      },
      deleteTickRules() {
        configWidget.value.tickRules = [];
      },
      removeAugmentByName(name: string) {
        configWidget.value.savedAugments[name] = [];
      },
      showItemCheck: configModelValue(
        () => configWidget.value,
        "showItemCheck",
      ),
      bulkApi: configModelValue(() => configWidget.value, "bulkApi"),
    };
  },
});
</script>
