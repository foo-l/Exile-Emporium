<template>
  <Widget
    :config="config"
    :removable="false"
    readonly
    move-handles="top-bottom"
  >
    <div
      class="widget-default-style flex w-[26rem] max-w-full flex-col p-2"
      style="max-height: 70vh"
    >
      <div class="text-center leading-4 text-gray-500">
        {{ t("saved_searches.name") }}
      </div>
      <ui-checkbox
        v-if="config.searches.length"
        v-model="allLeagues"
        class="self-end font-sans text-sm"
        >{{ t("saved_searches.all_leagues") }}</ui-checkbox
      >
      <div
        v-if="!config.searches.length"
        class="pt-1 text-center font-sans text-sm text-gray-500"
      >
        {{ t("saved_searches.empty") }}
      </div>
      <div
        v-else-if="!shown.length"
        class="pt-1 text-center font-sans text-sm text-gray-500"
      >
        {{ t("saved_searches.none_in_league") }}
      </div>
      <div v-else class="divide-y divide-gray-700 overflow-y-auto">
        <!-- one flat list: a row moved to another folder keeps its state -->
        <template v-for="(entry, i) in shown" :key="entry.time">
          <h3
            v-if="entry.folder && entry.folder !== shown[i - 1]?.folder"
            class="truncate pt-2 text-gray-400"
          >
            {{ entry.folder }}
          </h3>
          <saved-search-row
            :entry="entry"
            @checked="(check) => checked(entry.time, check)"
            @folder="(name) => move(entry.time, name)"
            @remove="remove(entry.time)"
          />
        </template>
      </div>
      <datalist id="saved-search-folders">
        <option v-for="name in folders" :key="name" :value="name" />
      </datalist>
      <div class="mt-2 flex items-start gap-1 font-sans text-sm">
        <button
          class="btn whitespace-nowrap"
          :disabled="!config.searches.length"
          @click="copy(JSON.stringify(config.searches))"
        >
          <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" />
          {{ t("saved_searches.export") }}
        </button>
        <textarea
          v-model="pasted"
          rows="1"
          spellcheck="false"
          :aria-label="t('saved_searches.paste')"
          :placeholder="t('saved_searches.paste')"
          class="min-w-0 flex-1 resize-none rounded bg-gray-900 px-2"
        />
        <button class="btn" :disabled="!pasted.trim()" @click="importPasted">
          {{ t("saved_searches.import") }}
        </button>
      </div>
      <div v-if="message" role="status" class="font-sans text-sm text-gray-400">
        {{ message }}
      </div>
    </div>
  </Widget>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, provide, shallowRef } from "vue";
import { useI18n } from "vue-i18n";
import { useLeagues } from "@/web/background/Leagues";
import { useCopyFeedback } from "@/web/settings/copy-feedback";
import Widget from "../overlay/Widget.vue";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import { WidgetSpec } from "../overlay/interfaces";
import { SavedSearchesWidget } from "./widget";
import SavedSearchRow from "./SavedSearchRow.vue";
import {
  SAVED_SEARCHES_MAX,
  folderNames,
  importSearches,
  shownSearches,
  withCheck,
  withFolder,
  type SearchCheck,
} from "./saved-search";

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
  components: { Widget, SavedSearchRow, UiCheckbox },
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

    const leagues = useLeagues();
    const allLeagues = shallowRef(false);
    const pasted = shallowRef("");
    const message = shallowRef("");

    function importPasted() {
      const result = importSearches(props.config.searches, pasted.value);
      if (!result) {
        message.value = t("saved_searches.import_invalid");
        return;
      }
      props.config.searches = result.list;
      pasted.value = "";
      message.value = [
        t("saved_searches.imported", [result.added]),
        result.left
          ? t("saved_searches.import_full", [result.left, SAVED_SEARCHES_MAX])
          : "",
      ].join(" ");
    }

    return {
      t,
      ...useCopyFeedback(),
      allLeagues,
      pasted,
      message,
      importPasted,
      shown: computed(() =>
        shownSearches(
          props.config.searches,
          leagues.selectedId.value,
          allLeagues.value,
        ),
      ),
      folders: computed(() => folderNames(props.config.searches)),
      move(time: number, name: string) {
        props.config.searches = withFolder(props.config.searches, time, name);
      },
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
