import { describe, expect, it, vi } from "vitest";

const DISPLAY = { x: 0, y: 0, width: 1920, height: 1080 };

vi.mock("electron", () => ({
  screen: { getDisplayMatching: () => ({ bounds: DISPLAY }) },
}));
vi.mock("electron-overlay-window", () => ({
  OverlayController: {
    macTitleBarHeight: 32,
    adjustBoundsForMacTitleBar(bounds: { y: number; height: number }) {
      return {
        ...bounds,
        y: bounds.y + this.macTitleBarHeight,
        height: bounds.height - this.macTitleBarHeight,
      };
    },
  },
}));

import { OverlayController } from "electron-overlay-window";
import { keepFullscreenBounds } from "../src/windowing/fullscreenBounds";

describe("the overlay bounds on macOS", () => {
  const adjust = (bounds: typeof DISPLAY) =>
    (
      OverlayController as unknown as {
        adjustBoundsForMacTitleBar(b: typeof DISPLAY): typeof DISPLAY;
      }
    ).adjustBoundsForMacTitleBar(bounds);

  it("keeps the bounds of a fullscreen game and still clears the title bar of a window", () => {
    keepFullscreenBounds();

    expect(adjust(DISPLAY)).toEqual(DISPLAY);
    expect(adjust({ x: 100, y: 50, width: 1280, height: 752 })).toEqual({
      x: 100,
      y: 82,
      width: 1280,
      height: 720,
    });
  });
});
