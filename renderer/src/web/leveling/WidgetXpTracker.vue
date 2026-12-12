<template>
  <!-- the outer element takes the overlay's own v-show -->
  <div>
    <Widget
      v-show="!beforeLogin"
      :config="config"
      :removable="false"
      :inline-edit="false"
      move-handles="top-bottom"
    >
      <div :class="$style['xpFrame']">
        <div
          class="min-h-8 gap-2"
          :title="t('leveling.exp_numbers_help')"
          :class="[
            $style['xpContainer'],
            {
              'min-w-64': config.showExp,
              'min-w-48': !config.showExp,
            },
          ]"
        >
          <input
            :class="$style['xpInput']"
            min="1"
            max="100"
            step="1"
            type="number"
            v-model.number="characterLevel"
            :title="t('leveling.level_input')"
            :aria-label="t('leveling.level_input')"
            @mousewheel.stop
          />
          <div class="flex items-center gap-1">
            {{ t("leveling.area_label") }}:
            <input
              :class="$style['xpInput']"
              min="1"
              max="100"
              step="1"
              type="number"
              v-model.number="typedAreaLevel"
              :title="t('leveling.area_input')"
              :aria-label="t('leveling.area_input')"
              @mousewheel.stop
            />
          </div>
          <div v-if="config.showExp">
            {{ t("leveling.exp_label")
            }}{{ areaLevel > 70 || characterLevel >= 95 ? "*" : "" }}:
            <span
              class="font-semibold"
              :class="{
                'text-gray-500': !showColour,
                'text-red-400': showColour && expPenalty !== '100.0',
                'text-green-400': showColour && expPenalty === '100.0',
              }"
              >{{ expPenalty }}%</span
            >
          </div>
          <div>
            {{ t("leveling.over_label") }}:
            <span
              class="font-semibold"
              :class="{
                'text-gray-500': !showColour,
                'text-red-400': showColour && overIdeal < 0,
                'text-green-400':
                  showColour && (overIdeal === 0 || overIdeal === 1),
              }"
              >{{ overIdeal }}</span
            >
          </div>
        </div>
        <div
          v-if="!readClientLog && !areaLevelTyped"
          class="flex w-0 min-w-full items-start gap-1 px-2 pb-1 text-gray-500"
        >
          <span class="text-balance">{{ t("leveling.xp_log_off") }}</span>
          <button
            class="rounded px-1 leading-none text-gray-400"
            :title="t('leveling.open_settings')"
            :aria-label="t('leveling.open_settings')"
            @click="openSettings"
          >
            <i class="fas fa-cog"></i>
          </button>
        </div>
      </div>
    </Widget>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, PropType } from "vue";

import Widget from "../overlay/Widget.vue";
import { WidgetManager, WidgetSpec } from "../overlay/interfaces";
import { AppConfig } from "../Config";
import { XpWidget } from "./widget";
import { useI18n } from "vue-i18n";
import { useClientLog } from "../client-log/client-log";
import { Host } from "@/web/background/IPC";

function calcBaseSafeZone(playerLevel: number): number {
  return Math.floor(playerLevel / 16) + 3;
}

function getOverIdeal(playerLevel: number, monsterLevel: number): number {
  const safeZone = calcBaseSafeZone(playerLevel);
  return safeZone - (monsterLevel - playerLevel);
}

function getExpPenalty(playerLevel: number, monsterLevel: number): number {
  const safeZone =
    monsterLevel > playerLevel ? calcBaseSafeZone(playerLevel) : 0;

  const effectiveDiff = Math.max(
    Math.abs(monsterLevel - playerLevel) - safeZone,
    0,
  );

  const expMulti = Math.max(
    0.01,
    ((playerLevel + 5) / (playerLevel + 5 + effectiveDiff ** 2.5)) ** 1.3,
  );

  return 100 * expMulti;
}

export default defineComponent({
  widget: {
    type: "experience-tracker",
    instances: "single",
    initInstance: (): XpWidget => {
      return {
        wmId: 0,
        wmType: "experience-tracker",
        wmTitle: "XP",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: [],
        anchor: {
          pos: "bc",
          x: 68,
          y: 98,
        },
        showExp: true,
        toggleKey: null,
      };
    },
  } satisfies WidgetSpec,
  components: { Widget },
  props: {
    config: {
      type: Object as PropType<XpWidget>,
      required: true,
    },
  },
  setup(props) {
    const {
      playerLevel,
      setPlayerLevel,
      areaLevel,
      setAreaLevel,
      areaLevelTyped,
      inGame,
    } = useClientLog();

    const characterLevel = computed({
      get() {
        return playerLevel.value;
      },
      set(value: number) {
        setPlayerLevel(value);
      },
    });

    const typedAreaLevel = computed({
      get() {
        return areaLevel.value;
      },
      set(value: number) {
        setAreaLevel(value);
      },
    });

    const { t } = useI18n();
    const wm = inject<WidgetManager>("wm")!;
    // its hotkey: without Client.txt (GeForce NOW) the app cannot know when a
    // character is in the game, so the player shows and hides the widget
    Host.onEvent("MAIN->CLIENT::widget-action", (e) => {
      if (e.target !== "experience-tracker") return;
      if (props.config.wmWants === "hide") {
        wm.show(props.config.wmId);
      } else {
        wm.hide(props.config.wmId);
      }
    });

    function openSettings() {
      // the setting is on the General page
      const settings = wm.widgets.value.find((w) => w.wmType === "settings")!;
      wm.setFlag(settings.wmId, "settings::page=general", true);
      wm.show(settings.wmId);
    }

    return {
      t,
      openSettings,
      readClientLog: computed(() => AppConfig().readClientLog),
      // the log shows the login screen or the character selection
      beforeLogin: computed(() => AppConfig().readClientLog && !inGame.value),
      areaLevelTyped,
      showColour: computed(
        () => AppConfig().readClientLog || areaLevelTyped.value,
      ),
      typedAreaLevel,
      characterLevel,
      areaLevel,
      expPenalty: computed(() => {
        return getExpPenalty(characterLevel.value, areaLevel.value).toFixed(1);
      }),
      overIdeal: computed(() => {
        return getOverIdeal(characterLevel.value, areaLevel.value);
      }),
    };
  },
});
</script>

<style lang="postcss" module>
.xpInput {
  @apply bg-gray-900;
  @apply text-gray-300;
  @apply text-center;
  @apply w-8;
  @apply px-1;
  @apply border border-transparent;
  @apply rounded;

  &::placeholder {
    @apply text-gray-700;
    font-size: 0.8125rem;
  }

  /* &:not(:placeholder-shown) { @apply border-gray-600; } */

  &:focus {
    @apply border-gray-500;
    cursor: none;
  }
}

.xpContainer {
  @apply flex flex-row;
  @apply items-center justify-between;
  @apply px-2;
}

.xpFrame {
  @apply rounded;
  @apply bg-gray-800;
  @apply border-4 border-gray-900;
  box-shadow:
    0 1px 3px 0 rgba(0, 0, 0, 0.75),
    0 1px 2px 0 rgba(0, 0, 0, 0.75);
}
</style>
