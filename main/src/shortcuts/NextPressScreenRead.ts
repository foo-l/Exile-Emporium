/** What one press of the price-check hotkey reads. */
export type PressRead = "clipboard" | "screen" | "busy";

/**
 * Decides what each press of the price-check hotkey reads. GGG's developer
 * policy allows one screen or clipboard read per manual key press, so after a
 * failed copy with OCR on, the next press reads the screen instead.
 */
export class NextPressScreenRead {
  private armedAt: number | undefined;
  private readingSince: number | undefined;

  constructor(
    // The press-again notice in app_i18n.json states this wait.
    private readonly waitMs = 15_000,
    // shortcut: a hung OCR job blocks price-check presses this long; cancel it in the worker if that happens
    private readonly readTimeoutMs = 60_000,
  ) {}

  press(now: number, ocrEnabled: boolean): PressRead {
    if (
      this.readingSince !== undefined &&
      now - this.readingSince < this.readTimeoutMs
    ) {
      return "busy";
    }
    const armed =
      ocrEnabled &&
      this.armedAt !== undefined &&
      now - this.armedAt <= this.waitMs;
    this.armedAt = undefined;
    this.readingSince = armed ? now : undefined;
    return armed ? "screen" : "clipboard";
  }

  /** A copy finished. With OCR on, a failure makes the next press read the screen. */
  clipboardRead(ok: boolean, ocrEnabled: boolean, now: number): void {
    this.armedAt = !ok && ocrEnabled ? now : undefined;
  }

  /** A screen read finished. A failure lets the next press retry it. */
  screenRead(ok: boolean, now: number): void {
    this.readingSince = undefined;
    this.armedAt = ok ? undefined : now;
  }
}
