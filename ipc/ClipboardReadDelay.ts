// Milliseconds between the item copy keys and the one clipboard read of the press.
export const CLIPBOARD_READ_DELAY = { default: 150, min: 50, max: 1000 };

export function clampClipboardReadDelay(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return CLIPBOARD_READ_DELAY.default;
  }
  return Math.min(
    Math.max(Math.round(value), CLIPBOARD_READ_DELAY.min),
    CLIPBOARD_READ_DELAY.max,
  );
}
