<template>
  <widget
    :config="config"
    move-handles="center"
    v-slot="{ isMoving }"
    :inline-edit="false"
  >
    <div :class="$style.wrapper">
      <div :class="$style.timer">
        <span>{{ formatted.h }}:{{ formatted.m }}:</span
        ><span>{{ formatted.s }}</span>
      </div>
      <div v-if="!isRunning" :class="$style.paused">
        {{ t("stopwatch.paused") }}
      </div>
      <div v-if="!isMoving" :class="$style.controls">
        <button
          v-if="!isRunning"
          @click="start"
          :class="$style.button"
          :title="t('stopwatch.toggle_key')"
        >
          <i class="fas fa-play"></i>
        </button>
        <button
          v-else
          @click="stop"
          :class="$style.button"
          :title="t('stopwatch.toggle_key')"
        >
          <i class="fas fa-pause"></i>
        </button>
        <button
          @click="reset"
          :class="$style.button"
          :title="t('stopwatch.reset_key')"
        >
          <i class="fas fa-redo"></i>
        </button>
      </div>
    </div>
    <div
      v-if="config.showMapSession"
      :class="$style.splits"
      class="flex gap-x-3 whitespace-nowrap px-1"
    >
      <span
        >{{ t("stopwatch.this_map") }}
        {{ mapMillis === undefined ? "–" : formatTime(mapMillis) }}</span
      >
      <span :title="t('stopwatch.maps_hint')"
        >{{ t("stopwatch.maps") }} {{ session.done.length }}</span
      >
      <span>{{ t("stopwatch.maps_per_hour") }} {{ perHour.toFixed(1) }}</span>
      <span>{{ t("stopwatch.deaths") }} {{ session.deaths }}</span>
    </div>
    <table v-if="lastSplits.length" :class="$style.splits">
      <tbody>
        <tr v-for="split in lastSplits" :key="split.zone">
          <td class="text-gray-400">
            {{ split.act && t("stopwatch.act", [split.act]) }}
          </td>
          <td>{{ split.name ?? split.zone }}</td>
          <td class="text-right font-mono">{{ formatTime(split.ms) }}</td>
          <td
            class="text-right font-mono"
            :class="{
              'text-green-400': split.diff! < 0,
              'text-red-400': split.diff! > 0,
            }"
          >
            {{ split.diff === undefined ? "" : formatDiff(split.diff) }}
          </td>
        </tr>
      </tbody>
    </table>
  </widget>
</template>

<script lang="ts">
import {
  defineComponent,
  PropType,
  inject,
  ref,
  shallowRef,
  onUnmounted,
  computed,
} from "vue";
import { useI18n } from "vue-i18n";
import Widget from "../overlay/Widget.vue";
import { MainProcess } from "@/web/background/IPC";
import { saveConfig } from "@/web/Config";
import { useClientLog } from "../client-log/client-log";
import { Duration } from "luxon";
import {
  SHOWN_SPLITS,
  addSplit,
  formatDiff,
  nameLastSplit,
  withBest,
  type Split,
} from "./splits";
import {
  addDeath,
  enterArea,
  mapTime,
  mapsPerHour,
  newSession,
  resetSession,
} from "./map-session";
import {
  WidgetManager,
  StopwatchWidget,
  WidgetSpec,
} from "../overlay/interfaces";

export default defineComponent({
  widget: {
    type: "timer",
    instances: "multi",
    trNameKey: "stopwatch.name",
  } satisfies WidgetSpec,
  components: { Widget },
  props: {
    config: {
      type: Object as PropType<StopwatchWidget>,
      required: true,
    },
  },
  setup(props) {
    const wm = inject<WidgetManager>("wm")!;

    if (props.config.wmFlags[0] === "uninitialized") {
      props.config.anchor = {
        pos: "cc",
        x: Math.random() * (60 - 40) + 40,
        y: Math.random() * (60 - 40) + 40,
      };
      props.config.toggleKey = null;
      props.config.resetKey = null;
      props.config.recordSplits = false;
      props.config.splitBests = {};
      props.config.showMapSession = false;
      wm.show(props.config.wmId);
    }
    props.config.wmFlags = ["invisible-on-blur"];

    const hotkeyController = MainProcess.onEvent(
      "MAIN->CLIENT::widget-action",
      (e) => {
        if (e.target === `stopwatch-start-stop:${props.config.wmId}`) {
          if (isRunning.value) {
            stop();
          } else {
            start();
          }
        } else if (e.target === `stopwatch-reset:${props.config.wmId}`) {
          reset();
        }
      },
    );
    onUnmounted(() => {
      hotkeyController.abort();
    });

    const isRunning = ref(false);
    const millis = ref(0);
    const prevTick = ref(0);

    // ticks only while running; a stopped stopwatch has no timer
    let timerId: ReturnType<typeof setInterval> | undefined;
    function clearTimer() {
      clearInterval(timerId);
      timerId = undefined;
    }
    onUnmounted(clearTimer);

    const formatted = computed(() => {
      const dur = Duration.fromMillis(millis.value).shiftTo(
        "hours",
        "minutes",
        "seconds",
      );

      return {
        h: String(dur.hours).padStart(2, "0"),
        m: String(dur.minutes).padStart(2, "0"),
        s: String(Math.floor(dur.seconds)).padStart(2, "0"),
      };
    });

    const splits = shallowRef<Split[]>([]);
    // followed with the option off too: turned on, it knows the map
    const session = shallowRef(newSession());
    useClientLog().onEvent((e) => {
      updateTime();
      if (e.type === "load-zone") {
        session.value = enterArea(session.value, e, millis.value);
      } else if (e.type === "player-death" && isRunning.value) {
        session.value = addDeath(session.value);
      }

      if (!props.config.recordSplits) return;
      if (e.type === "map-nav") {
        splits.value = nameLastSplit(splits.value, e.mapName);
      } else if (e.type === "load-zone" && isRunning.value) {
        recordSplit(e.zone);
      }
    });
    function recordSplit(zone: string) {
      const { splitBests } = props.config;
      const added = addSplit(splits.value, splitBests, zone, millis.value);
      if (added === splits.value) return;
      splits.value = added;

      const bests = withBest(splitBests, zone, millis.value);
      if (bests === splitBests) return;
      props.config.splitBests = bests;
      // the window has no focus to lose while the player plays
      saveConfig();
    }

    function start() {
      isRunning.value = true;
      prevTick.value = Date.now();
      clearTimer();
      timerId = setInterval(updateTime, 1000);
      wm.setFlag(props.config.wmId, "invisible-on-blur", false);
    }
    function stop() {
      updateTime();
      clearTimer();
      isRunning.value = false;
      if (millis.value < 1000) {
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      }
    }
    function reset() {
      prevTick.value = Date.now();
      millis.value = isRunning.value ? 1000 : 0;
      splits.value = [];
      session.value = resetSession(session.value, millis.value);
      if (!isRunning.value) {
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      }
    }
    function updateTime() {
      if (isRunning.value) {
        const now = Date.now();
        millis.value += now - prevTick.value;
        prevTick.value = now;
      }
    }

    const { t } = useI18n();

    return {
      t,
      formatted,
      lastSplits: computed(() =>
        props.config.recordSplits ? splits.value.slice(-SHOWN_SPLITS) : [],
      ),
      formatTime: (ms: number) => Duration.fromMillis(ms).toFormat("hh:mm:ss"),
      formatDiff,
      session,
      mapMillis: computed(() => mapTime(session.value, millis.value)),
      perHour: computed(() => mapsPerHour(session.value, millis.value)),
      isRunning,
      start,
      stop,
      reset,
    };
  },
});
</script>

<style lang="postcss" module>
.timer {
  font-size: 2rem;
  line-height: 1;
  @apply font-mono;
  text-shadow: 0 1px 3px rgb(0, 0, 0);
}

.button {
  background: rgba(29, 29, 29, 0.863);
  @apply rounded;
  line-height: 1;
  width: 2rem;
  height: 2rem;
  @apply mx-1;
}

.controls {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.wrapper {
  position: relative;
  @apply px-2 py-1;
  @apply rounded text-white;
  @apply bg-gray-300/30;
}

:global(html:not(.large-controls)) .wrapper:not(:hover) .controls {
  display: none;
}

/* always shown, so below the time and not over it */
:global(.large-controls) .controls {
  position: static;
}

.splits {
  @apply mt-1 rounded text-white;
  @apply bg-gray-800/80;

  td {
    @apply whitespace-nowrap px-1;
  }
}

.paused {
  position: absolute;
  top: 0;
  right: 0;
  transform: translateY(-100%);
  line-height: 1;
  @apply rounded px-2 shadow;
  @apply bg-orange-700 text-white;
}
</style>
