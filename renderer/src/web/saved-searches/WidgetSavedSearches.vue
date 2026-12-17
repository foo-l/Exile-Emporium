<template>
  <Widget
    :config="config"
    :removable="false"
    :inline-edit="false"
    move-handles="top-bottom"
  >
    <div
      class="widget-default-style flex w-[26rem] max-w-full flex-col p-2"
      style="max-height: 70vh"
    >
      <div class="text-center leading-4 text-gray-500">
        {{ t("saved_searches.name") }}
      </div>
      <div
        v-if="!config.searches.length"
        class="pt-1 text-center font-sans text-sm text-gray-500"
      >
        {{ t("saved_searches.empty") }}
      </div>
      <div v-else class="divide-y divide-gray-700 overflow-y-auto">
        <saved-search-row
          v-for="entry in config.searches"
          :key="entry.time"
          :entry="entry"
          @checked="(check) => checked(entry.time, check)"
          @remove="remove(entry.time)"
        />
      </div>
    </div>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, PropType, provide } from "vue";
import { useI18n } from "vue-i18n";
import Widget from "../overlay/Widget.vue";
import { WidgetSpec } from "../overlay/interfaces";
import { SavedSearchesWidget } from "./widget";
import SavedSearchRow from "./SavedSearchRow.vue";
import { withCheck, type SearchCheck } from "./saved-search";

export default defineComponent({
  widget: {
    type: "saved-searches",
    instances: "single",
    trNameKey: "saved_searches.name",
    initInstance: (): SavedSearchesWidget => {
      return {
        wmId: 0,
        wmType: "saved-searches",
        wmTitle: "{icon=fa-star}",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: [],
        anchor: {
          pos: "tl",
          x: 1,
          y: 25,
        },
        searches: [],
      };
    },
  } satisfies WidgetSpec,
  components: { Widget, SavedSearchRow },
  props: {
    config: {
      type: Object as PropType<SavedSearchesWidget>,
      required: true,
    },
  },
  setup(props) {
    const { t } = useI18n();
    // the built-in browser belongs to the price check window: links open outside
    provide<(url: string) => void>("builtin-browser", (url) =>
      window.open(url),
    );

    return {
      t,
      checked(time: number, check: SearchCheck) {
        props.config.searches = withCheck(props.config.searches, time, check);
      },
      remove(time: number) {
        props.config.searches = props.config.searches.filter(
          (s) => s.time !== time,
        );
      },
    };
  },
});
</script>
