import { computed, shallowRef } from "vue";
import { createGlobalState } from "@vueuse/core";
import type { LootFilterRead } from "@ipc/types";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { parseFilter } from "./parse-filter";

/** The loot filter file the main process read, null until it has answered. */
export const useLootFilter = createGlobalState(() => {
  const file = shallowRef<LootFilterRead | null>(null);
  Host.onEvent("MAIN->CLIENT::loot-filter", (read) => {
    file.value = read;
  });

  return {
    error: computed(() => file.value?.error),
    filter: computed(() =>
      file.value && file.value.error === undefined
        ? parseFilter(file.value.text)
        : null,
    ),
    /** Asks for the file, which is sent only when it is another than the one held here. */
    refresh() {
      if (!AppConfig().lootFilterPath) return;
      Host.sendEvent({
        name: "CLIENT->MAIN::read-loot-filter",
        payload: { have: file.value?.stamp ?? null },
      });
    },
  };
});
