<template>
  <Widget
    :config="config"
    :removable="false"
    readonly
    move-handles="top-bottom"
  >
    <div class="widget-default-style flex w-64 flex-col gap-1 p-2">
      <div class="text-center leading-4 text-gray-500">
        {{ t("campaign_rewards.name") }}
      </div>
      <div
        v-if="!readClientLog"
        class="text-balance text-center text-sm leading-4 text-gray-500"
      >
        {{ t("campaign_rewards.log_off") }}
      </div>
      <ul v-if="config.rewards.length" class="max-h-80 overflow-y-auto">
        <li v-for="(reward, idx) in config.rewards" :key="idx">
          <label class="flex cursor-pointer items-start gap-2 py-0.5">
            <input
              type="checkbox"
              class="mt-1"
              :checked="reward.done"
              @change="toggle(idx)"
            />
            <span :class="reward.done ? 'text-gray-100' : 'text-gray-500'">
              {{ text(reward) }}
              <span class="block text-xs text-gray-500">{{
                time(reward.ts)
              }}</span>
            </span>
          </label>
        </li>
      </ul>
      <div
        v-else-if="readClientLog"
        class="text-balance text-center text-sm leading-4 text-gray-500"
      >
        {{ t("campaign_rewards.empty") }}
      </div>
      <button
        v-if="config.rewards.length"
        class="rounded bg-gray-700 px-2 text-gray-300"
        @click="reset"
        @blur="confirming = false"
        @mouseleave="confirming = false"
      >
        {{
          confirming
            ? t("campaign_rewards.reset_confirm")
            : t("campaign_rewards.reset")
        }}
      </button>
    </div>
  </Widget>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  onUnmounted,
  PropType,
  shallowRef,
} from "vue";
import { useI18n } from "vue-i18n";
import { DateTime } from "luxon";
import Widget from "../overlay/Widget.vue";
import { WidgetSpec } from "../overlay/interfaces";
import { AppConfig, saveConfig } from "../Config";
import { useClientLog } from "../client-log/client-log";
import { luxonLocale } from "../luxon-locale";
import { parseAffixStrings } from "@/parser/Parser";
import { addReward, Reward } from "./rewards";
import { CampaignRewardsWidget } from "./widget";

export default defineComponent({
  widget: {
    type: "campaign-rewards",
    instances: "single",
    trNameKey: "campaign_rewards.name",
    initInstance: (): CampaignRewardsWidget => {
      return {
        wmId: 0,
        wmType: "campaign-rewards",
        wmTitle: "{icon=fa-scroll}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: [],
        anchor: {
          pos: "tl",
          x: 1,
          y: 20,
        },
        rewards: [],
      };
    },
  } satisfies WidgetSpec,
  components: { Widget },
  props: {
    config: {
      type: Object as PropType<CampaignRewardsWidget>,
      required: true,
    },
  },
  setup(props) {
    const { t, locale } = useI18n();
    const confirming = shallowRef(false);

    function save(rewards: Reward[]) {
      props.config.rewards = rewards;
      // the config is otherwise saved only on a focus change
      saveConfig();
    }

    const { off } = useClientLog().onEvent((event) => {
      const rewards = addReward(props.config.rewards, event);
      if (rewards !== props.config.rewards) save(rewards);
    });
    onUnmounted(off);

    return {
      t,
      confirming,
      readClientLog: computed(() => AppConfig().readClientLog),
      text(reward: Reward) {
        if ("bonus" in reward) return parseAffixStrings(reward.bonus);
        return t(
          reward.pointType === "passive"
            ? "campaign_rewards.passive_points"
            : "campaign_rewards.weapon_set_points",
          [reward.points],
        );
      },
      time(ts: number) {
        // in the app's language, as the listing times are
        return DateTime.fromMillis(ts)
          .setLocale(luxonLocale(locale.value))
          .toLocaleString(DateTime.DATETIME_SHORT);
      },
      toggle(idx: number) {
        save(
          props.config.rewards.map((reward, i) =>
            i === idx ? { ...reward, done: !reward.done } : reward,
          ),
        );
      },
      reset() {
        // a cleared list cannot be brought back: the first click only asks
        if (!confirming.value) {
          confirming.value = true;
          return;
        }
        confirming.value = false;
        save([]);
      },
    };
  },
});
</script>
