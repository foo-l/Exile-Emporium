import { describe, expect, it } from "vitest";
import { NextPressScreenRead } from "../src/shortcuts/NextPressScreenRead";

const OCR_ON = true;
const OCR_OFF = false;

function failedCopy(ocrEnabled = OCR_ON) {
  const next = new NextPressScreenRead(1000, 5000);
  expect(next.press(0, ocrEnabled)).toBe("clipboard");
  next.clipboardRead(false, ocrEnabled, 0);
  return next;
}

describe("NextPressScreenRead", () => {
  it("reads the clipboard before any failure", () => {
    expect(new NextPressScreenRead().press(0, OCR_ON)).toBe("clipboard");
  });

  it("reads the screen on the next press after a failed copy", () => {
    expect(failedCopy().press(1000, OCR_ON)).toBe("screen");
  });

  it("goes back to the clipboard after a successful screen read", () => {
    const next = failedCopy();
    next.press(10, OCR_ON);
    next.screenRead(true, 20);
    expect(next.press(30, OCR_ON)).toBe("clipboard");
  });

  it("retries the screen on the press after a failed screen read", () => {
    const next = failedCopy();
    next.press(10, OCR_ON);
    next.screenRead(false, 20);
    expect(next.press(30, OCR_ON)).toBe("screen");
  });

  it("ignores presses while the screen read runs", () => {
    const next = failedCopy();
    next.press(10, OCR_ON);
    expect(next.press(20, OCR_ON)).toBe("busy");
  });

  it("stops waiting for a screen read that never finishes", () => {
    const next = failedCopy();
    next.press(10, OCR_ON);
    expect(next.press(5010, OCR_ON)).toBe("clipboard");
  });

  it("forgets the failure once the wait is over", () => {
    expect(failedCopy().press(1001, OCR_ON)).toBe("clipboard");
  });

  it("forgets the failure after a successful copy", () => {
    const next = failedCopy();
    next.clipboardRead(true, OCR_ON, 10);
    expect(next.press(20, OCR_ON)).toBe("clipboard");
  });

  it("never reads the screen with OCR off", () => {
    expect(failedCopy(OCR_OFF).press(10, OCR_ON)).toBe("clipboard");
    const next = failedCopy();
    expect(next.press(10, OCR_OFF)).toBe("clipboard");
    expect(next.press(20, OCR_ON)).toBe("clipboard");
  });

  it("reads the screen on every press of a console stream", () => {
    const next = new NextPressScreenRead(1000, 5000);
    expect(next.press(0, OCR_ON, true)).toBe("screen");
    expect(next.press(10, OCR_ON, true)).toBe("busy");
    next.screenRead(true, 20);
    expect(next.press(30, OCR_ON, true)).toBe("screen");
  });

  it("reads the clipboard on a console stream press with OCR off", () => {
    expect(new NextPressScreenRead().press(0, OCR_OFF, true)).toBe("clipboard");
  });
});
