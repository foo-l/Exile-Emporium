import type { InjectionKey, Ref } from "vue";
import { type Config, shortcutActions } from "@/web/Config";

/**
 * The hotkeys that more than one action of this config uses. They are the
 * strings main compares when it registers the shortcuts, so a price check key
 * counts with its hold key ("Ctrl + Q").
 */
export function duplicateHotkeys(config: Config): Set<string> {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { shortcut } of shortcutActions(config)) {
    (seen.has(shortcut) ? duplicates : seen).add(shortcut);
  }
  return duplicates;
}

/** What `SettingsWindow` provides to the hotkey fields below it. */
export const DUPLICATE_HOTKEYS: InjectionKey<Ref<ReadonlySet<string>>> =
  Symbol("duplicate-hotkeys");
