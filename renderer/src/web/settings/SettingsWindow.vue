<template>
  <div>
    <div :class="$style.podium" v-if="podiumVisible">
      <div v-for="i in [2, 4, 5, 3, 1]">
        <div
          v-for="patron in patrons[i - 1]"
          :key="patron.from"
          :class="[$style.rating, $style[`rating-${patron.style}`]]"
        >
          {{ patron.from
          }}{{
            patron.months > 1
              ? `
          x${patron.months}`
              : null
          }}
        </div>
      </div>
    </div>
    <div
      :class="[$style.patronsHorizontal, { invisible: podiumVisible }]"
      :onMouseenter="showPodium"
    >
      <div
        class="flex w-44 shrink-0 items-center justify-center rounded bg-gray-800 p-1 text-center"
      >
        {{ t("settings.thank_you") }}
      </div>
      <div class="overflow-x-hidden whitespace-nowrap p-1 text-base">
        <span :class="$style.patronsLine">{{ patronsString[0] }}</span><br />
        <span :class="$style.patronsLine">{{ patronsString[1] }}</span>
      </div>
    </div>
    <div
      :class="$style.window"
      class="layout-column grow"
      :onMouseenter="hidePodium"
    >
      <AppTitleBar @close="cancel" :title="t('settings.title')" />
      <div class="flex min-h-0 grow">
        <div
          class="flex flex-col gap-1 bg-gray-900 pl-2 pt-2"
          style="min-width: 10rem"
        >
          <template v-for="item of menuItems">
            <button
              v-if="item.type === 'menu-item'"
              @click="item.select"
              :class="[
                $style['menu-item'],
                { [$style['active']]: item.isSelected },
              ]"
            >
              {{ item.name }}
            </button>
            <div v-else class="mx-2 border-b border-gray-800" />
          </template>
          <button
            v-if="menuItems.length >= 4"
            :class="$style['quit-btn']"
            @click="quit"
          >
            {{ t("app.quit") }}
          </button>
          <!-- <div
            class="text-gray-400 text-center mt-auto pr-3 pt-4 pb-12"
            style="max-width: fit-content; min-width: 100%"
          >
            <img class="mx-auto mb-1" src="/images/peepoLove2x.webp" />
            {{ t("Support development on") }}<br />
            <a
              href="https://patreon.com/awakened_poe_trade"
              class="inline-flex mt-1"
              target="_blank"
              ><img class="inline h-5" src="/images/Patreon.svg"
            /></a>
          </div> -->
        </div>
        <div class="layout-column grow bg-gray-900 text-gray-100">
          <div
            :class="$style.page"
            class="grow overflow-y-auto rounded-tl bg-gray-800"
          >
            <component
              v-if="configClone"
              :is="selectedComponent"
              :config="configClone"
              :configWidget="configWidget"
            />
          </div>
          <div
            class="flex items-center justify-end gap-x-2 border-t border-gray-600 bg-gray-900 p-2"
          >
            <span v-if="unsaved" class="mr-auto px-1 italic text-gray-500">{{
              t("settings.unsaved_changes")
            }}</span>
            <button @click="save" class="btn btn-primary">
              {{ t("Save") }}
            </button>
            <button @click="cancel" class="btn">{{ t("Cancel") }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  shallowRef,
  computed,
  Component,
  PropType,
  nextTick,
  inject,
  reactive,
  provide,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import {
  AppConfig,
  updateConfig,
  saveConfig,
  pushHostConfig,
  Config,
} from "@/web/Config";
import { APP_PATRONS } from "@/assets/data";
import { historyAfterSettingsSave } from "@/web/price-check/history";
import { wornAfterSettingsSave } from "@/web/price-check/worn-item/worn-items";
import type { SavedSearchesWidget } from "@/web/saved-searches/widget";
import type { CampaignRewardsWidget } from "@/web/campaign-rewards/widget";
import { bestsAfterSettingsSave } from "@/web/stopwatch/splits";
import { Host } from "@/web/background/IPC";
import type {
  StopwatchWidget,
  Widget,
  WidgetManager,
  WidgetSpec,
} from "@/web/overlay/interfaces";
import AppTitleBar from "@/web/ui/AppTitlebar.vue";
import SettingsHotkeys from "./hotkeys.vue";
import SettingsChat from "./chat.vue";
import SettingsGeneral from "./general.vue";
import SettingsAbout from "./about.vue";
import SettingsPricecheck from "../price-check/settings-price-check.vue";
import SettingsItemcheck from "../item-check/settings-item-check.vue";
import SettingsHelp from "./help.vue";
import SettingsDebug from "./debug.vue";
import SettingsMaps from "../map-check/settings-maps.vue";
import SettingsStashSearch from "../stash-search/stash-search-editor.vue";
import SettingsStopwatch from "../stopwatch/settings-stopwatch.vue";
import SettingsItemSearch from "../item-search/settings-item-search.vue";
import SettingsLeveling from "../leveling/settings-leveling.vue";
import SettingsLibrary from "../library/settings-library.vue";
import { DUPLICATE_HOTKEYS, duplicateHotkeys } from "./duplicate-hotkeys";
import SettingsCounter from "../counter/settings-counter.vue";
import { disableWidget, enableWidget, findWidget } from "./utils";

function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length;
  while (currentIndex !== 0) {
    const randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex],
      array[currentIndex],
    ];
  }
  return array;
}

function quit() {
  Host.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "quit" },
  });
}

export default defineComponent({
  widget: {
    type: "settings",
    instances: "single",
    initInstance: () => {
      return {
        wmId: 0,
        wmType: "settings",
        wmTitle: "{icon=fa-cog}",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["invisible-on-blur", "ignore-ui-visibility"],
      };
    },
  } satisfies WidgetSpec,
  components: { AppTitleBar },
  props: {
    config: {
      type: Object as PropType<Widget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;
    const { t } = useI18n();

    nextTick(() => {
      props.config.wmWants = "hide";
    });

    const selectedComponent = shallowRef<Component>(SettingsHotkeys);

    const podiumVisible = shallowRef(false);
    const patrons = shallowRef<Array<typeof APP_PATRONS>>([]);

    const configClone = shallowRef<Config | null>(null);
    watch(
      () => props.config.wmWants,
      (wmWants) => {
        if (wmWants === "show") {
          configClone.value = reactive(JSON.parse(JSON.stringify(AppConfig())));
          nextTick(() => {
            if (configClone.value) {
              startOfEditing.value = comparable(configClone.value);
            }
          });
          patrons.value = [1, 2, 3, 4, 5].map((i) =>
            shuffle(APP_PATRONS.filter((row) => row.style === i)),
          );
        } else {
          configClone.value = null;
          startOfEditing.value = null;
          if (selectedWmId.value != null) {
            selectedWmId.value = null;
            selectedComponent.value = SettingsHotkeys;
          }
          podiumVisible.value = false;
        }
      },
    );

    provide(
      DUPLICATE_HOTKEYS,
      computed(() =>
        configClone.value ? duplicateHotkeys(configClone.value) : new Set(),
      ),
    );

    // What the page changes by itself is not an edit: the window's own watches
    // run when the copy is made, and general.vue empties the
    // alphas while experimental features are off. So the
    // copy is compared with itself as it stood after those ran. Language and
    // trade site are written to the saved config at once, so they are left out.
    const comparable = (config: Config) => {
      return JSON.stringify({
        ...config,
        language: null,
        preferredTradeSite: null,
        alphas: config.enableAlphas ? config.alphas : [],
      });
    };
    const startOfEditing = shallowRef<string | null>(null);
    const unsaved = computed(
      () =>
        startOfEditing.value !== null &&
        configClone.value !== null &&
        comparable(configClone.value) !== startOfEditing.value,
    );

    const selectedWmId = shallowRef<number | null>(null);
    const configWidget = computed(() =>
      configClone.value?.widgets.find((w) => w.wmId === selectedWmId.value),
    );

    watch(
      () => props.config.wmFlags,
      (wmFlags) => {
        const pageFlag = wmFlags.find((flag) =>
          flag.startsWith("settings::page="),
        );
        if (pageFlag) {
          selectedWmId.value = null;
          selectedComponent.value =
            SETTINGS_PAGES[pageFlag.split("=")[1]] ?? selectedComponent.value;
          wm.setFlag(props.config.wmId, pageFlag, false);
        }
        const flagStr = wmFlags.find((flag) =>
          flag.startsWith("settings::widget="),
        );
        if (flagStr) {
          const _wmId = Number(flagStr.split("=")[1]);
          const _widget = wm.widgets.value.find((w) => w.wmId === _wmId)!;
          selectedWmId.value = _wmId;
          // the XP tracker has no page of its own: its settings are on Leveling
          selectedComponent.value =
            _widget.wmType === "experience-tracker"
              ? SettingsLeveling
              : menuByType(_widget.wmType)[0][0];
          wm.setFlag(props.config.wmId, flagStr, false);
        }
      },
      { deep: true },
    );

    watch(
      // the XP tracker works without the log; turning reading on only brings it back
      () => configClone.value?.readClientLog,
      (curr, prev) => {
        if (curr === prev || !curr) return;
        const xpTracker = findWidget("experience-tracker", configClone.value!);
        if (xpTracker) {
          enableWidget(xpTracker);
        }
      },
    );

    watch(
      () =>
        configClone.value?.enableAlphas &&
        configClone.value?.alphas.includes("library"),
      (curr) => {
        if (curr === undefined) return;
        const library = findWidget("library", configClone.value!);
        if (!library) return;

        if (curr) {
          enableWidget(library);
        } else {
          disableWidget(library);
        }
      },
    );

    const menuItems = computed(() =>
      flatJoin(
        menuByType(configWidget.value?.wmType).map((group) =>
          group.map((component) => ({
            name: t(component.name!),
            select() {
              selectedComponent.value = component;
            },
            isSelected: selectedComponent.value === component,
            type: "menu-item" as const,
          })),
        ),
        () => ({ type: "separator" as const }),
      ),
    );

    return {
      t,
      save() {
        // checks recorded while this window was open stay
        configClone.value!.priceCheckHistory = historyAfterSettingsSave(
          AppConfig().priceCheckHistory,
          configClone.value!.priceCheckHistory,
        );
        configClone.value!.wornItems = wornAfterSettingsSave(
          AppConfig().wornItems,
          configClone.value!.wornItems,
        );
        // no page edits saved searches: the live list keeps what was saved or checked meanwhile
        const searches = findWidget<SavedSearchesWidget>(
          "saved-searches",
          configClone.value!,
        );
        if (searches) {
          searches.searches =
            AppConfig<SavedSearchesWidget>("saved-searches")!.searches;
        }
        // the same for the campaign rewards: the log may have added some
        const campaign = findWidget<CampaignRewardsWidget>(
          "campaign-rewards",
          configClone.value!,
        );
        if (campaign) {
          campaign.rewards =
            AppConfig<CampaignRewardsWidget>("campaign-rewards")!.rewards;
        }
        for (const widget of configClone.value!.widgets) {
          if (widget.wmType !== "timer") continue;
          const edited = widget as StopwatchWidget;
          const live = AppConfig().widgets.find(
            (w) => w.wmId === edited.wmId,
          ) as StopwatchWidget | undefined;
          edited.splitBests = bestsAfterSettingsSave(
            live?.splitBests,
            edited.splitBests,
          );
        }
        updateConfig(configClone.value!);
        // saveConfig does nothing while this exclusive widget is shown
        wm.hide(props.config.wmId);
        saveConfig();
        pushHostConfig();
      },
      cancel() {
        wm.hide(props.config.wmId);
      },
      quit,
      unsaved,
      menuItems,
      selectedComponent,
      configClone,
      configWidget,
      patrons,
      patronsString: computed(() => {
        return [true, false].map((firstHalf) => {
          return patrons.value
            .flatMap((tier) => {
              const half = Math.ceil(tier.length / 2);
              tier = firstHalf ? tier.slice(0, half) : tier.slice(half);
              return tier.map((e) => e.from);
            })
            .reverse()
            .join(" • ");
        });
      }),
      podiumVisible,
      showPodium() {
        podiumVisible.value = true;
      },
      hidePodium() {
        podiumVisible.value = false;
      },
    };
  },
});

// the pages a `settings::page=<name>` flag can open
const SETTINGS_PAGES: Record<string, Component> = {
  general: SettingsGeneral,
};

function menuByType(type?: string) {
  switch (type) {
    case "stash-search":
      return [[SettingsStashSearch]];
    case "timer":
      return [[SettingsStopwatch]];
    case "item-check":
      return [[SettingsItemcheck, SettingsMaps]];
    case "price-check":
      return [[SettingsPricecheck]];
    case "item-search":
      return [[SettingsItemSearch]];
    case "library":
      return [[SettingsLibrary]];
    case "counter":
      return [[SettingsCounter]];
    default:
      return [
        [SettingsHotkeys, SettingsChat],
        [SettingsGeneral],
        [SettingsPricecheck, SettingsMaps, SettingsItemcheck],
        [SettingsLeveling],
        [SettingsHelp, SettingsDebug, SettingsAbout],
      ];
  }
}

function flatJoin<T, J>(arr: T[][], joinEl: () => J) {
  const out: Array<T | J> = [];
  for (const nested of arr) {
    out.push(...nested);
    out.push(joinEl());
  }
  return out.slice(0, -1);
}
</script>

<style lang="postcss" module>
.window {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  margin: 0 auto;
  max-width: 50rem;
  max-height: 38rem;
  overflow: hidden;
  @apply bg-gray-800;
  @apply rounded-b;

  &:global {
    animation-name: slideInDown;
    animation-duration: 0.2s;
  }
}

/* help texts of every page: the italic of small caps reads slowly */
.page :global(.italic.text-gray-500) {
  font-family: Fontin, sans-serif;
  font-style: normal;
}

.menu-item {
  text-align: left;
  @apply p-2;
  line-height: 1;
  @apply text-gray-500;
  @apply rounded-l;

  &:hover {
    @apply text-gray-100;
  }

  &.active {
    @apply text-gray-400;
    @apply bg-gray-800;
  }
}

.quit-btn {
  @apply text-gray-500;
  @apply border border-gray-800;
  @apply mr-2 mt-2 rounded p-1;

  &:hover {
    @apply text-red-400;
    @apply border-red-400;
  }
}

.patronsHorizontal {
  @apply gap-1 rounded bg-gray-900 p-1;
  position: absolute;
  top: 40rem;
  left: 0;
  right: 0;
  margin: 0 auto;
  max-width: 50rem;
  display: flex;

  &:global {
    animation-name: slideInDown;
    animation-duration: 0.2s;
  }
}

@keyframes slide {
  0% {
    transform: translate(0%, 0);
  }

  4% {
    transform: translate(0%, 0);
  }

  100% {
    transform: translate(-99%, 0);
  }
}

.patronsLine {
  display: inline-block;
  animation: slide 64s linear infinite;
}

.podium {
  display: flex;
  position: absolute;
  top: auto;
  bottom: max(0px, calc((100% - 38rem) / 2 - 10rem));
  align-items: flex-end;
  width: 100%;
  justify-content: center;
  @apply gap-4 p-4;

  &:global {
    animation-name: fadeIn;
    animation-duration: 1.5s;
  }
}

.podium > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  min-width: min-content;
}

.podium > div:nth-child(1) {
  max-width: 18rem;
}

.podium > div:nth-child(2) {
  max-width: 16rem;
}

.podium > div:nth-child(3) {
  flex-direction: column;
  align-items: center;
}

.podium > div:nth-child(4) {
  max-width: 24rem;
}

.podium > div:nth-child(5) {
  max-width: 18rem;
}

.rating {
  min-width: 3rem;
  text-align: center;
  white-space: nowrap;
  @apply border px-1;
}

.rating-1 {
  background-color: rgb(0, 0, 0);
  color: rgb(190, 178, 135);
  border-color: currentColor;
  @apply text-base;
}

.rating-2 {
  background-color: rgb(210, 178, 135);
  color: rgb(0, 0, 0);
  border-color: currentColor;
  @apply text-lg;
}

.rating-3 {
  background-color: rgb(213, 159, 0);
  color: rgb(0, 0, 0);
  border-color: currentColor;
  @apply text-lg;
}

.rating-4 {
  background-color: rgb(240, 90, 35);
  color: rgb(255, 255, 255);
  border-color: currentColor;
  @apply text-xl;
}

.rating-5 {
  background-color: rgb(255, 255, 255);
  color: rgb(255, 0, 0);
  border-color: currentColor;
  @apply text-2xl;
}
</style>
