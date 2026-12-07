import type { ItemCopyMode } from "./types";

const ITEM_COPY_MODE_CONFIG_VERSION = 36;

export function getItemCopyMode(
  configVersion: number,
  value: unknown,
): ItemCopyMode {
  if (configVersion < ITEM_COPY_MODE_CONFIG_VERSION) return "advanced";
  if (value === "plain" || value === "advanced") return value;
  return "advanced";
}
