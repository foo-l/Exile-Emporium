// Pixels of the root font size of the interface. Every other size is a rem.
export const FONT_SIZE = { default: 16, min: 10, max: 30 };

export function clampFontSize(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return FONT_SIZE.default;
  }
  return Math.min(Math.max(Math.round(value), FONT_SIZE.min), FONT_SIZE.max);
}
