import type { ItemCopyMode } from "../../../ipc/types";
import { getItemCopyModifiers } from "../../../ipc/CopyChord";
import type { GameInputPort } from "../platform/GameServices";

export type CopyKeyCode = (key: string) => number;

export function pressKeysToCopyItemText(
  pressedModKeys: string[] = [],
  showModsKey: string,
  itemCopyMode: ItemCopyMode,
  input: GameInputPort,
  keyCode: CopyKeyCode,
  isMac: boolean,
) {
  let keys = getItemCopyModifiers(itemCopyMode, showModsKey);
  if (!isMac) {
    // On non-Mac platforms, don't toggle keys that are already being pressed.
    keys = keys.filter((key) => !pressedModKeys.includes(key));
  }

  for (const key of keys) {
    input.keyToggle(keyCode(key), "down");
  }

  input.keyTap(keyCode("C"));

  // Game sometimes drops key-up events, so enforce release after the copy.
  setTimeout(() => {
    for (const key of [...keys].reverse()) {
      input.keyToggle(keyCode(key), "up");
    }
  }, 10);
}
