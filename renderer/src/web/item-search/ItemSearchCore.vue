<template>
  <div class="rounded bg-gray-800">
    <div class="flex gap-x-1 p-1">
      <input
        type="text"
        :placeholder="t(':input')"
        class="flex-1 rounded bg-gray-900 px-1"
        v-model="searchValue"
      />
      <button
        v-if="showClear"
        @click="$emit('clear-selected-items')"
        class="btn"
      >
        <i class="fas fa-times" /> {{ t(":reset") }}
      </button>
    </div>
    <div class="mb-px1 flex gap-x-2 px-2 py-1">
      <span>{{ t(":heist_target") }}</span>
      <div class="flex gap-x-1">
        <button
          :class="{ border: typeFilter === 'gem' }"
          class="rounded bg-gray-900 px-2"
          @click="typeFilter = 'gem'"
        >
          {{ t(":target_gem") }}
        </button>
        <button
          :class="{ border: typeFilter === 'unique' }"
          class="rounded bg-gray-900 px-2"
          @click="typeFilter = 'unique'"
        >
          {{ t(":target_unique") }}
        </button>
        <button
          :class="{ border: typeFilter === 'base_item' }"
          class="rounded bg-gray-900 px-2"
          @click="typeFilter = 'base_item'"
        >
          {{ t(":target_base_item") }}
        </button>
      </div>
    </div>
    <div class="flex flex-col">
      <div v-for="item in results || []" :key="item.name">
        <div class="flex" :class="$style.itemWrapper">
          <div class="flex h-8 w-8 items-center justify-center">
            <img
              :src="
                item.icon === '%NOT_FOUND%' || item.icon === ''
                  ? '/images/404.png'
                  : item.icon
              "
              class="max-h-full max-w-full overflow-hidden"
            />
          </div>
          <div>
            <div class="flex h-8 items-center px-1">
              {{ item.name }}{{ item.unique ? ` ${item.unique.base}` : "" }}
            </div>
            <div class="flex gap-x-1">
              <button @click="selectItem(item)">
                {{ t("Select") }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div v-if="tooShort" class="max-w-xs p-8 text-center">
        <i class="fas fa-search" /> {{ t(":too_short") }}
      </div>
      <div v-else-if="results === false" class="max-w-xs p-8 text-center">
        <i class="fas fa-search" /> {{ t(":too_many_") }}
      </div>
      <div v-else-if="!results.length" class="max-w-xs p-8 text-center">
        <i class="fas fa-exclamation-triangle" /> {{ t(":not_found") }}
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, shallowRef } from "vue";
import {
  BaseType,
  GEM_NS_NAMES,
  ITEM_NS_NAMES,
  UNIQUE_NS_NAMES,
} from "@/assets/data";
import { useI18nNs } from "@/web/i18n";
import { findItems, withPrice } from "./search";

export default defineComponent({
  name: "ItemSearchCore",
  emits: ["select-item", "clear-selected-items"],
  props: {
    showClear: {
      type: Boolean,
      default: false,
    },
  },

  setup(props, ctx) {
    const searchValue = shallowRef("");
    const typeFilter = shallowRef<"gem" | "unique" | "base_item">("base_item");
    const results = computed(() => {
      if (typeFilter.value === "gem") {
        return findItems({
          search: searchValue.value,
          namespace: "GEM",
          itemNames: GEM_NS_NAMES,
        });
      } else if (typeFilter.value === "unique") {
        return findItems({
          search: searchValue.value,
          namespace: "UNIQUE",
          itemNames: UNIQUE_NS_NAMES,
        });
      } else {
        return findItems({
          search: searchValue.value,
          namespace: "ITEM",
          itemNames: ITEM_NS_NAMES,
        });
      }
    });

    const tooShort = computed(() => searchValue.value.trim().length < 3);

    function selectItem(item: BaseType) {
      ctx.emit("select-item", withPrice(item));
      searchValue.value = "";
    }

    const { t } = useI18nNs("item_search");
    return { t, searchValue, typeFilter, results, tooShort, selectItem };
  },
});
</script>

<style lang="postcss" module>
.itemWrapper {
  @apply pl-1 pt-1;
  overflow: hidden;

  &:hover {
    background: linear-gradient(
      to left,
      theme("colors.gray.800"),
      theme("colors.gray.900")
    );
  }

  button {
    @apply px-1;
    @apply rounded;
    @apply text-gray-400;
    @apply bg-gray-700;
  }
}
</style>
