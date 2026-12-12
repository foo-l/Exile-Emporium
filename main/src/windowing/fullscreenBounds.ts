import { screen, type Rectangle } from "electron";
import { OverlayController } from "electron-overlay-window";

/** A window as tall as its display is a fullscreen game or stream: it has no title bar. */
export function fillsDisplayHeight(bounds: Rectangle, display: Rectangle) {
  return bounds.y === display.y && bounds.height === display.height;
}

interface TitleBarCut {
  adjustBoundsForMacTitleBar: (bounds: Rectangle) => Rectangle;
}

/**
 * On macOS the library cuts the height of a title bar off every game window.
 * Over a fullscreen game that left the overlay 32 px lower and shorter than
 * the game, so everything placed from its size was off.
 */
export function keepFullscreenBounds() {
  const controller = OverlayController as unknown as TitleBarCut;
  const cut = controller.adjustBoundsForMacTitleBar.bind(controller);
  controller.adjustBoundsForMacTitleBar = (bounds) =>
    fillsDisplayHeight(bounds, screen.getDisplayMatching(bounds).bounds)
      ? bounds
      : cut(bounds);
}
