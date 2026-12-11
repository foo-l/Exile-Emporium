export interface ReadyKey {
  /** translation key of what the shortcut does */
  label: string;
  shortcut: string;
}

/** The shortcuts the "ready" card names; a key that is not set is left out. */
export function readyKeys(
  overlayKey: string,
  priceCheckKey: string | null,
  priceCheckHold: string,
): ReadyKey[] {
  const keys: ReadyKey[] = [];
  if (overlayKey)
    keys.push({ label: "settings.overlay", shortcut: overlayKey });
  // the same composition getConfigForHost registers
  if (priceCheckKey) {
    keys.push({
      label: "price_check.name",
      shortcut: `${priceCheckHold} + ${priceCheckKey}`,
    });
  }
  return keys;
}
