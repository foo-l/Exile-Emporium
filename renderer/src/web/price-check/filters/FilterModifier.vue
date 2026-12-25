<template>
  <div :class="$style['filter']">
    <div v-if="showSourceInfo" :class="$style['mods']">
      <div class="py-1 pl-5" v-for="(source, idx) of filter.sources" :key="idx">
        <source-info :source="source" :filter="filter" />
      </div>
    </div>
    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex items-baseline justify-between pb-px">
        <stat-search
          v-if="changing"
          class="mr-1"
          :taken="taken"
          :first="tag"
          :label="t('filters.stat_change')"
          @pick="changeStat"
          @cancel="stopChanging"
        />
        <button
          v-else
          ref="nameBtn"
          class="flex min-w-0 items-baseline text-left"
          @click="toggleFilter"
          type="button"
        >
          <i
            class="w-5"
            :class="{
              'far fa-square text-gray-500': isDisabled,
              'fas fa-check-square': !isDisabled,
            }"
          ></i>
          <div
            class="search-text relative mr-1 flex min-w-0 flex-1"
            style="line-height: 1rem"
          >
            <span class="truncate"
              ><item-modifier-text
                :text="showShortText ? shortText : text"
                :roll="rollValue"
            /></span>
            <span class="search-text-full whitespace-pre-wrap"
              ><item-modifier-text :text="text" :roll="rollValue"
            /></span>
          </div>
        </button>
        <div class="flex items-baseline gap-x-1">
          <div
            v-if="showAugmentNotice"
            :class="$style['qualityLabel']"
            class="self-center"
          >
            <img
              :src="
                showAugmentNotice === '%NOT_FOUND%'
                  ? '/images/404.png'
                  : showAugmentNotice
              "
              class="h-5 min-h-5 w-5 min-w-5"
            />
          </div>
          <div v-if="showQ20Notice" :class="$style['qualityLabel']">
            {{ t("item.prop_quality", [calcQuality]) }}
          </div>
          <div class="flex gap-x-px">
            <input
              :class="$style['rollInput']"
              :placeholder="t('min')"
              :min="roll?.bounds?.min"
              :max="roll?.bounds?.max"
              :step="changeStep"
              type="number"
              v-if="showInputs"
              ref="inputMinEl"
              v-model.number="inputMin"
              @focus="inputFocus($event, 'min')"
              @mousedown.right.prevent="clearInput($event, 'min')"
              @mousewheel.stop
            />
            <input
              :class="$style['rollInput']"
              :placeholder="t('max')"
              :min="roll?.bounds?.min"
              :max="roll?.bounds?.max"
              :step="changeStep"
              type="number"
              v-if="showInputs"
              ref="inputMaxEl"
              v-model.number="inputMax"
              @focus="inputFocus($event, 'max')"
              @mousedown.right.prevent="clearInput($event, 'max')"
              @mousewheel.stop
            />
          </div>
        </div>
      </div>
      <div class="flex">
        <div class="flex w-5 items-start">
          <ui-popover
            v-if="isHidden"
            tag-name="div"
            class="flex"
            :trigger="popoverTrigger"
            placement="right-start"
            boundary="#price-window"
          >
            <template #target>
              <span class="cursor-pointer text-xs leading-none text-gray-600">
                <i
                  class="fas fa-eye-slash"
                  :class="{ 'faa-ring': !isDisabled }"
                ></i>
              </span>
            </template>
            <template #content>
              <div style="max-width: 18.5rem">{{ hiddenReason }}</div>
            </template>
          </ui-popover>
          <span
            v-else-if="affix"
            class="text-xs leading-none text-gray-500"
            :title="affixTitle"
            >{{ t(`filters.affix_${affix}`) }}</span
          >
        </div>

        <div class="flex flex-1 flex-col gap-1">
          <div class="flex flex-1 items-start gap-x-2">
            <span v-if="showTag" :class="[$style['tag'], $style[`tag-${tag}`]]"
              >{{ t(`filters.tag_${tag.replace("-", "_")}`)
              }}{{
                filter.sources.length > 1 ? ` x ${filter.sources.length}` : null
              }}</span
            >
            <filter-modifier-tiers :filter="filter" :item="item" />
            <filter-modifier-item-has-empty
              :filter="filter"
              v-if="tradeId === 'item.has_empty_modifier'"
            />
            <ui-popover
              v-if="canHaveRule"
              tag-name="button"
              type="button"
              trigger="click"
              placement="bottom-start"
              boundary="#price-window"
              class="px-0.5 text-xs leading-none hover:text-gray-300"
              :class="
                rule ? 'text-gray-300' : [$style['quick'], 'text-gray-500']
              "
              :title="ruleTitle"
              :aria-label="ruleTitle"
            >
              <template #target><i class="fas fa-thumbtack"></i></template>
              <template #content>
                <div class="flex flex-col items-start">
                  <button
                    v-for="choice of ruleChoices"
                    :key="choice.text"
                    type="button"
                    class="px-1 text-left"
                    :class="{ 'font-bold': choice.active }"
                    :aria-pressed="choice.active"
                    @click="setRule(choice.rule)"
                  >
                    {{ choice.text }}
                  </button>
                  <button
                    v-if="rule"
                    type="button"
                    class="px-1 text-left"
                    @click="forgetRule"
                  >
                    {{ t("filters.rule_forget") }}
                  </button>
                </div>
              </template>
            </ui-popover>
            <!-- a button of its own, on the line that shows with the pointer: a click on the stat's text still only ticks it -->
            <button
              v-if="canChange"
              type="button"
              class="px-0.5 text-xs leading-none text-gray-500 hover:text-gray-300"
              :class="$style['quick']"
              :title="t('filters.stat_change')"
              :aria-label="t('filters.stat_change')"
              @click="changing = true"
            >
              <i class="fas fa-exchange-alt"></i>
            </button>
          </div>
          <filter-modifier-item-is-elemental
            :filter="filter"
            v-if="tradeId === 'item.elemental_dps'"
          />
        </div>

        <stat-roll-slider
          v-if="roll && roll.bounds"
          class="mr-4"
          style="width: 12.5rem"
          v-model="sliderValue"
          :roll="roll.value"
          :dp="roll.dp"
          :bounds="roll.bounds"
        />
        <div
          class="flex items-start gap-x-1"
          :class="{ 'justify-end': roll?.quick?.side === 'max' }"
          style="width: calc(2 * 3rem + 1px)"
        >
          <button
            v-for="choice of quickValues"
            :key="choice.kind"
            type="button"
            class="-my-px rounded border px-0.5 font-sans text-xs leading-none hover:text-gray-300"
            :class="[
              $style['quick'],
              choice.lit
                ? [$style['quick-lit'], 'border-gray-500 text-gray-300']
                : 'border-transparent text-gray-500',
            ]"
            :title="
              t(
                choice.lit
                  ? 'filters.quick_lit'
                  : `filters.quick_${choice.kind}`,
              )
            "
            :aria-pressed="choice.lit ? 'true' : undefined"
            @click="pickQuick(choice)"
          >
            {{ choice.value }}
          </button>
        </div>
      </div>
    </div>
    <div class="flex flex-col">
      <modifier-anointment :filter="filter" v-if="filter.oils" />
    </div>
    <div
      v-if="position != null"
      :class="$style['position']"
      role="img"
      :title="t('filters.tier_position', [position])"
    >
      <div :style="{ width: `${position}%` }"></div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, ref, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import UiPopover from "@/web/ui/Popover.vue";
import StatRollSlider from "../../ui/StatRollSlider.vue";
import ItemModifierText from "../../ui/ItemModifierText.vue";
import ModifierAnointment from "./FilterModifierAnointment.vue";
import FilterModifierItemHasEmpty from "./FilterModifierItemHasEmpty.vue";
import FilterModifierTiers from "./FilterModifierTiers.vue";
import { AppConfig } from "@/web/Config";
import {
  ItemCategory,
  itemIsModifiable,
  ItemRarity,
  ParsedItem,
} from "@/parser";
import { FilterTag, StatFilter, INTERNAL_TRADE_IDS } from "./interfaces";
import SourceInfo from "./SourceInfo.vue";
import FilterModifierItemIsElemental from "./FilterModifierItemIsElemental.vue";
import { CLIENT_STRINGS as _$ } from "@/assets/data";
import { affixOf, tierPosition } from "./tier-detail";
import { PriceCheckWidget } from "@/web/overlay/widgets";
import { pickChoice, quickChoices, type QuickChoice } from "./quick-rolls";
import {
  addTickRule,
  forgetTickRules,
  takesTickRule,
  tickRuleOf,
  type TickRule,
} from "./tick-rules";
import { useTickRuleText } from "./tick-rule-text";
import StatSearch from "./StatSearch.vue";
import { canChangeStat, type StatChoice } from "./stat-search";

export default defineComponent({
  components: {
    ItemModifierText,
    ModifierAnointment,
    FilterModifierItemHasEmpty,
    FilterModifierTiers,
    SourceInfo,
    StatRollSlider,
    UiPopover,
    FilterModifierItemIsElemental,
    StatSearch,
  },
  emits: ["submit", "change-stat"],
  props: {
    filter: {
      type: Object as PropType<StatFilter>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    showSources: {
      type: Boolean,
      required: true,
    },
    // the trade ids of the rows in the list, for the stat search
    taken: {
      type: Object as PropType<ReadonlySet<string>>,
      required: true,
    },
  },
  setup(props, ctx) {
    const showTag = computed(
      () =>
        props.filter.tag !== FilterTag.Property &&
        props.filter.tradeId[0] !== "item.has_empty_modifier" &&
        props.item.info.refName !== "Chronicle of Atzoatl" &&
        props.item.info.refName !== "Mirrored Tablet" &&
        props.item.info.refName !== "Filled Coffin" &&
        !(
          props.item.rarity === ItemRarity.Unique &&
          (props.filter.tag === FilterTag.Explicit ||
            props.filter.tag === FilterTag.Pseudo)
        ),
    );

    const showAugmentNotice = computed(() => {
      if (props.filter.editorAdded) {
        return props.filter.editorAdded.icon;
      }
      return false;
    });

    const showQ20Notice = computed(() => {
      return (
        [
          "item.armour",
          "item.evasion_rating",
          "item.energy_shield",
          "item.total_dps",
          "item.physical_dps",
        ].includes(props.filter.tradeId[0]) && itemIsModifiable(props.item)
      );
    });

    const calcQuality = computed(() => Math.max(20, props.item.quality || 0));

    const inputMinEl = ref<HTMLInputElement | null>(null);
    const inputMaxEl = ref<HTMLInputElement | null>(null);

    const sliderValue = computed<Array<number | "" | undefined>>({
      get() {
        const roll = props.filter.roll!;
        return [roll.min, roll.max];
      },
      set(value) {
        if (typeof value[0] === "number") {
          props.filter.roll!.min = value[0];
          nextTick(() => {
            inputMinEl.value!.focus();
          });
        } else if (typeof value[1] === "number") {
          props.filter.roll!.max = value[1];
          nextTick(() => {
            inputMaxEl.value!.focus();
          });
        }
        props.filter.disabled = false;
      },
    });

    function inputFocus(e: FocusEvent, type: "min" | "max") {
      const target = e.target as HTMLInputElement;
      const fill = props.filter.roll!.default[type];
      // a stat from the search has no value of the item to start from
      if (target.value === "" && !Number.isNaN(fill)) {
        props.filter.roll![type] = fill;
        nextTick(() => {
          target.select();
        });
      } else {
        target.select();
      }
      props.filter.disabled = false;
    }

    function clearInput(e: MouseEvent, which: "min" | "max") {
      const target = e.target as HTMLInputElement;

      if (which === "min") {
        inputMin.value = "";
      } else {
        inputMax.value = "";
      }

      target.focus();
    }

    function toggleFilter(e: MouseEvent) {
      if (e.detail === 0) {
        ctx.emit("submit");
      } else {
        props.filter.disabled = !props.filter.disabled;
      }
    }

    const text = computed(() => {
      if (
        !(INTERNAL_TRADE_IDS as readonly string[]).includes(
          props.filter.tradeId[0],
        )
      ) {
        return props.filter.text;
      } else {
        return t(props.filter.tradeId[0], ["#", "#"]);
      }
    });

    const inputMin = computed({
      // this can be undefined
      get(): number | "" {
        return props.filter.roll!.min!;
      },
      set(value: "" | number) {
        props.filter.roll!.min = value;
      },
    });
    const inputMax = computed({
      // this can be undefined
      get(): number | "" {
        return props.filter.roll!.max!;
      },
      set(value: "" | number) {
        props.filter.roll!.max = value;
      },
    });

    const { t } = useI18n();

    // the picks live in the saved config, so Settings can clear them
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const showInputs = computed(
      () => props.filter.roll != null && !props.filter.oils,
    );
    const quickValues = computed(() =>
      showInputs.value
        ? quickChoices(props.filter, props.item, widget.value.statRollChoices)
        : [],
    );

    function pickQuick(choice: QuickChoice) {
      widget.value.statRollChoices = pickChoice(
        props.filter,
        choice,
        widget.value.statRollChoices,
      );
    }

    const ruleText = useTickRuleText();
    const rule = computed(() =>
      tickRuleOf(
        widget.value.tickRules,
        props.filter.statRef,
        props.item.category,
      ),
    );
    const ruleChoices = computed(() => {
      const { category } = props.item;
      const choices: Array<Pick<TickRule, "action" | "category">> = [
        ...(category ? [{ action: "tick" as const, category }] : []),
        { action: "tick", category: null },
        { action: "untick", category: null },
      ];
      return choices.map((choice) => ({
        rule: { ...choice, stat: props.filter.statRef },
        text: ruleText(choice),
        active:
          rule.value?.action === choice.action &&
          rule.value.category === choice.category,
      }));
    });

    function setRule(picked: TickRule) {
      widget.value.tickRules = addTickRule(
        widget.value.tickRules,
        picked,
        props.item.category,
      );
      props.filter.disabled = picked.action === "untick";
    }

    function forgetRule() {
      widget.value.tickRules = forgetTickRules(
        widget.value.tickRules,
        props.filter.statRef,
        props.item.category,
      );
    }

    const changing = ref(false);
    const nameBtn = ref<HTMLButtonElement | null>(null);

    return {
      t,
      changing,
      nameBtn,
      // after Escape the focus goes back into the row; the change button itself shows only with it
      stopChanging(byKey: boolean) {
        changing.value = false;
        if (byKey) nextTick(() => nameBtn.value?.focus());
      },
      canChange: computed(() => canChangeStat(props.filter)),
      changeStat(choice: StatChoice) {
        ctx.emit("change-stat", choice);
      },
      // NaN: a stat from the search without a value of the item prints "#"
      rollValue: computed(() => {
        const value = props.filter.roll?.value;
        return Number.isNaN(value) ? undefined : value;
      }),
      rule,
      canHaveRule: computed(() => takesTickRule(props.filter)),
      ruleTitle: computed(() =>
        rule.value
          ? t("filters.rule_active", [ruleText(rule.value)])
          : t("filters.rule_menu"),
      ),
      ruleChoices,
      setRule,
      forgetRule,
      quickValues,
      pickQuick,
      showTag,
      showAugmentNotice,
      showQ20Notice,
      calcQuality,
      inputMinEl,
      inputMaxEl,
      sliderValue,
      inputMin,
      inputMax,
      tag: computed(() => props.filter.tag),
      changeStep: computed(() => (props.filter.roll!.dp ? 0.01 : 1)),
      showInputs,
      fontSize: computed(() => AppConfig().fontSize),
      popoverTrigger: computed(() =>
        AppConfig().largeControls ? "click" : undefined,
      ),
      isDisabled: computed(() => props.filter.disabled),
      position: computed(() => tierPosition(props.filter, props.item)),
      affix: computed(() => affixOf(props.filter)),
      affixTitle: computed(() =>
        affixOf(props.filter) === "prefix"
          ? _$.PREFIX_MODIFIER
          : _$.SUFFIX_MODIFIER,
      ),
      shortText: computed(() => {
        if (
          props.item.category === ItemCategory.Jewel &&
          props.item.info.refName.startsWith("Time-Lost")
        ) {
          const raw = text.value;
          const templates = [
            _$.TIMELESS_SMALL_PASSIVES,
            _$.TIMELESS_NOTABLE_PASSIVES,
          ];
          for (const template of templates) {
            const escaped = template.replace("{0}", "(.*)");
            const regex = new RegExp("^" + escaped + "$");
            const match = raw.match(regex);
            if (match) return match[1];
          }
        } else if (text.value.startsWith(_$.GRANTS_SKILL)) {
          return text.value.slice(_$.GRANTS_SKILL.length);
        }
        return text.value;
      }),
      text,
      roll: computed(() => props.filter.roll),
      isHidden: computed(() => props.filter.hidden != null),
      hiddenReason: computed(() => t(props.filter.hidden!)),
      showSourceInfo: computed(
        () =>
          props.showSources &&
          props.filter.sources.length &&
          (props.filter.option == null ||
            (props.filter.tradeId &&
              props.filter.tradeId.length > 0 &&
              props.filter.tradeId[0] === "item.elemental_dps")) &&
          (props.filter.tag === FilterTag.Pseudo ||
            props.filter.sources.length >= 2 ||
            props.filter.sources[0].modifier.info.name != null ||
            props.filter.sources[0].modifier.info.tier != null ||
            props.filter.sources[0].modifier.info.rank != null),
      ),
      inputFocus,
      clearInput,
      toggleFilter,
      showShortText: computed(
        () =>
          (props.item.category === ItemCategory.Jewel &&
            props.item.info.refName.startsWith("Time-Lost")) ||
          text.value.startsWith(_$.GRANTS_SKILL),
      ),
      tradeId: computed(() => {
        if (props.filter.tradeId.length > 0) {
          return props.filter.tradeId[0];
        }
      }),
    };
  },
});
</script>

<style lang="postcss" module>
.filter {
  @apply py-2;
  @apply border-b border-gray-700;
  display: flex;
  position: relative;
}

/* under the text, so it costs no contrast; taller than its bar for the hover */
.position {
  @apply absolute inset-x-0 bottom-0 flex h-2 items-end;

  > div {
    @apply bg-gray-500;
    height: 2px;
  }
}

.rollInput {
  @apply bg-gray-900;
  @apply text-gray-300;
  @apply text-center;
  @apply w-12;
  @apply px-1;
  @apply border border-transparent;

  &:first-child {
    @apply rounded-l;
  }
  &:last-child {
    @apply rounded-r;
  }

  &::placeholder {
    @apply text-gray-500;
    font-size: 0.8125rem;
  }

  /* &:not(:placeholder-shown) { @apply border-gray-600; } */

  &:focus {
    @apply border-gray-500;
    cursor: none;
  }
}

.qualityLabel {
  @apply text-gray-500;
  @apply border border-gray-700;
  @apply rounded;
  @apply px-2;
  @apply text-center;
}

.mods {
  @apply border-b-4 border-gray-500;
  background: linear-gradient(
    to bottom,
    theme("colors.gray.800"),
    theme("colors.gray.900")
  );
  @apply -mx-4 px-4;
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 10;
}

.filter:not(:hover) > .mods {
  display: none;
}

/* the values and the rule button show with the pointer or focus in the row, so nothing moves */
.quick {
  visibility: hidden;
}
.filter:hover .quick,
.filter:focus-within .quick,
.quick-lit {
  visibility: visible;
}
/* with large controls a row would be twice as tall: its second line takes room only while the row is in use */
:global(.large-controls)
  .filter:not(:hover):not(:focus-within)
  .quick:not(.quick-lit) {
  display: none;
}

.tag {
  @apply px-1;
  @apply rounded;
  @apply text-xs;
  line-height: 1;
}
.tag-variant {
  @apply bg-yellow-700 text-yellow-100;
}
.tag-eldritch {
  background: linear-gradient(
    to right,
    theme("colors.red.700"),
    theme("colors.blue.700")
  );
}
.tag-explicit-shaper,
.tag-explicit-elder,
.tag-explicit-crusader,
.tag-explicit-hunter,
.tag-explicit-redeemer,
.tag-explicit-warlord,
.tag-explicit-delve,
.tag-explicit-veiled,
.tag-explicit-incursion {
  display: flex;
  align-items: center;
  @apply -mx-1 gap-x-0.5 pl-0.5 text-gray-500;
  text-shadow: 0 0 4px theme("colors.gray.900");

  &::before {
    background-size: contain;
    @apply -my-5 h-5 w-5;
    content: "";
  }
}
.tag-explicit-shaper::before {
  background-image: url("/images/influence-Shaper.png");
}
.tag-explicit-elder::before {
  background-image: url("/images/influence-Elder.png");
}
.tag-explicit-crusader::before {
  background-image: url("/images/influence-Crusader.png");
}
.tag-explicit-hunter::before {
  background-image: url("/images/influence-Hunter.png");
}
.tag-explicit-redeemer::before {
  background-image: url("/images/influence-Redeemer.png");
}
.tag-explicit-warlord::before {
  background-image: url("/images/influence-Warlord.png");
}
.tag-explicit-delve::before {
  background-image: url("/images/delve.png");
}
.tag-explicit-veiled::before {
  background-image: url("/images/veiled.png");
}
.tag-explicit-incursion::before {
  background-image: url("/images/incursion.png");
}

.tag-corrupted {
  @apply bg-red-700 text-red-100;
}
.tag-fractured {
  @apply bg-yellow-400 text-black;
}
.tag-crafted,
.tag-synthesised,
.tag-rune {
  @apply bg-blue-600 text-blue-100;
}
.tag-skill,
.tag-implicit,
.tag-explicit {
  @apply -mx-1 text-gray-500;
  text-shadow: 0 0 4px theme("colors.gray.900");
}
.tag-scourge {
  @apply bg-orange-600 text-white;
}
.tag-enchant {
  @apply bg-purple-600 text-purple-100;
}
.tag-pseudo {
  @apply bg-gray-700 text-gray-300;
}

.tag-added-rune {
  @apply relative overflow-hidden text-blue-100;

  background: repeating-linear-gradient(
    45deg,
    #3182ce,
    #3182ce 8px,
    #1a4773 8px,
    #1a4773 16px
  );
}
.tag-sanctum {
  @apply border;
}
.tag-desecrated {
  @apply bg-green-900 text-green-100;
}
.tag-mutated {
  @apply bg-rose-900 text-yellow-100;
}

.tag-not {
  @apply bg-black text-orange-400;
}
</style>

<style lang="postcss">
.search-text-full {
  position: absolute;
  left: 0px;
  right: 0px;
  top: 0px;
  padding-bottom: 1px;
  z-index: 10;

  .search-text:not(:hover) & {
    display: none;
  }

  .search-text:hover & {
    @apply bg-gray-700;
  }
}

.truncate-start {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  direction: rtl;
}
.truncate-start:after {
  position: absolute;
  left: 0px;
  content: "...";
}
</style>
