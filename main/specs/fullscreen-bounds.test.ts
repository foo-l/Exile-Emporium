import { describe, expect, it, vi } from "vitest";

const DISPLAY = { x: 0, y: 0, width: 1920, height: 1080 };

vi.mock("electron", () => ({
  screen: { getDisplayMatching: () => ({ bounds: DISPLAY }) },
}));
vi.mock("electron-overlay-window", () => ({
  OverlayController: {
    macTitleBarHeight: 32,
    targetBounds: { x: 0, y: 0, width: 1920, height: 1080 },
    electronWindow: {
      setVisibleOnAllWorkspaces: vi.fn(),
      setBounds: vi.fn(),
    },
    updateOverlayBounds: vi.fn(),
    // the library's own version turns it off again when the game leaves full screen
    handleFullscreen: vi.fn(),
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

describe("the overlay on the Spaces of macOS", () => {
  type Fake = {
    handleFullscreen(isFullscreen: boolean): Promise<void>;
    electronWindow: {
      setVisibleOnAllWorkspaces: ReturnType<typeof vi.fn>;
      setBounds: ReturnType<typeof vi.fn>;
    };
    updateOverlayBounds: ReturnType<typeof vi.fn>;
  };
  const controller = OverlayController as unknown as Fake;

  it("shows over full screen Spaces whether or not the game is full screen when it attaches", async () => {
    keepFullscreenBounds();
    const { setVisibleOnAllWorkspaces, setBounds } = controller.electronWindow;

    await controller.handleFullscreen(false);
    await controller.handleFullscreen(true);
    await controller.handleFullscreen(false);

    // never turned off, and set once: every call hides the window and the Dock icon for a moment
    expect(setVisibleOnAllWorkspaces).toHaveBeenCalledTimes(1);
    expect(setVisibleOnAllWorkspaces).toHaveBeenCalledWith(true, {
      visibleOnFullScreen: true,
    });
    // full screen: the display of the game, not the primary one
    expect(setBounds).toHaveBeenCalledWith(DISPLAY);
    // windowed again: the bounds of the game window
    expect(controller.updateOverlayBounds).toHaveBeenCalledTimes(2);
  });
});
