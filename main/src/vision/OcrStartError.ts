/** The OCR worker did not start: the screen capture is not at fault. */
export class OcrStartError extends Error {
  constructor(reason: unknown) {
    super(`OCR worker failed to start: ${String(reason)}`);
    this.name = "OcrStartError";
  }
}
