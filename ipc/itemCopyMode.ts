import type { ItemCopyMode } from "./types";

const ITEM_COPY_MODE_CONFIG_VERSION = 36;

// Plain Ctrl + C unless a config saved since the setting exists chose the
// show-mods chord: upstream sends plain Ctrl + C since 133d9fc8.
export function getItemCopyMode(
  configVersion: number,
  value: unknown,
): ItemCopyMode {
  return configVersion >= ITEM_COPY_MODE_CONFIG_VERSION && value === "advanced"
    ? "advanced"
    : "plain";
}
