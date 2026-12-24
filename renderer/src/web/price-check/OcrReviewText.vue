<template>
  <div class="flex min-h-0 grow flex-col gap-1">
    <label for="ocr-review-text">{{ t("app.ocr_text") }}</label>
    <div
      class="flex min-h-24 grow flex-col overflow-y-auto rounded bg-gray-900"
    >
      <div class="relative shrink-0 grow py-2 font-mono">
        <!-- each row repeats its line unseen, so that a mark stays beside a line that wraps -->
        <div v-for="(row, i) in rows" :key="i" class="flex">
          <span class="w-8 shrink-0 text-center">
            <button
              v-if="row.mark?.mark === 'check' && row.mark.inBody"
              v-show="row.isFirst"
              type="button"
              class="w-6 rounded bg-gray-700 text-orange-300"
              :title="t('app.ocr_mark_check')"
              :aria-label="t('app.ocr_mark_suggest', [row.mark.text])"
              :aria-expanded="openMark === row.mark"
              @click="openMark = openMark === row.mark ? null : row.mark"
            >
              <i class="fas fa-question" aria-hidden="true"></i>
            </button>
            <i
              v-else-if="row.mark"
              role="img"
              class="fas"
              :class="
                row.mark.mark === 'sure'
                  ? 'fa-check text-gray-500'
                  : 'fa-question text-orange-300'
              "
              :title="t(`app.ocr_mark_${row.mark.mark}`)"
              :aria-label="t(`app.ocr_mark_${row.mark.mark}`)"
            ></i>
          </span>
          <span
            class="invisible min-w-0 flex-1 whitespace-pre-wrap break-words pr-2"
            aria-hidden="true"
            >{{ row.line || "\u200b" }}</span
          >
        </div>
        <textarea
          id="ocr-review-text"
          v-model="text"
          class="absolute inset-y-0 left-8 resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent py-2 pr-2 font-mono"
          style="width: calc(100% - 2rem)"
        />
      </div>
    </div>
    <div v-if="openMark" class="shrink-0 rounded bg-gray-900 p-2">
      <div class="text-gray-400">
        {{ t(suggestions.length ? "app.ocr_nearest" : "app.ocr_nearest_none") }}
      </div>
      <button
        v-for="suggestion in suggestions"
        :key="suggestion"
        type="button"
        class="block w-full whitespace-pre-line rounded px-1 text-left hover:bg-gray-700"
        @click="choose(suggestion)"
      >
        {{ suggestion }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { type LineMark, nearestModifiers, replaceLines } from "@/parser";

const props = defineProps<{ marks: LineMark[] }>();
const emit = defineEmits<{ confirm: [line: string] }>();
const text = defineModel<string>({ required: true });

const { t } = useI18n();

const rows = computed(() => {
  const marks = new Map(
    props.marks.flatMap((mark) => mark.at.map((at) => [at, mark] as const)),
  );
  return text.value.split("\n").map((line, i) => {
    const mark = marks.get(i);
    return { line, mark, isFirst: mark?.at[0] === i };
  });
});

const openMark = shallowRef<LineMark | null>(null);
const suggestions = computed(() =>
  openMark.value ? nearestModifiers(openMark.value.text) : [],
);
// its line may have moved
watch(
  () => props.marks,
  () => {
    openMark.value = null;
  },
);

function choose(suggestion: string) {
  if (!openMark.value) return;
  text.value = replaceLines(text.value, openMark.value.at, suggestion);
  emit("confirm", suggestion);
}
</script>
