import { screen, type BrowserWindow, type Rectangle } from "electron";
import { OverlayController } from "electron-overlay-window";

/** A window as tall as its display is a fullscreen game or stream: it has no title bar. */
export function fillsDisplayHeight(bounds: Rectangle, display: Rectangle) {
  return bounds.y === display.y && bounds.height === display.height;
}

interface MacOverlayLibrary {
  adjustBoundsForMacTitleBar: (bounds: Rectangle) => Rectangle;
  handleFullscreen: (isFullscreen: boolean) => Promise<void>;
  updateOverlayBounds: () => void;
  targetBounds: Rectangle;
  electronWindow?: BrowserWindow;
}

/**
 * On macOS the library cuts the height of a title bar off every game window.
 * Over a fullscreen game that left the overlay 32 px lower and shorter than
 * the game, so everything placed from its size was off.
 */
export function keepFullscreenBounds() {
  const controller = OverlayController as unknown as MacOverlayLibrary;
  const cut = controller.adjustBoundsForMacTitleBar.bind(controller);
  controller.adjustBoundsForMacTitleBar = (bounds) =>
    fillsDisplayHeight(bounds, screen.getDisplayMatching(bounds).bounds)
      ? bounds
      : cut(bounds);
  keepOverlayOnEverySpace(controller);
}

/**
 * macOS gives a full screen window a Space of its own. The library makes the
 * overlay visible there only while it believes the game is full screen, and
 * turns that off again for a game it found in a window. An overlay shown
 * before the game went full screen then stayed on the Space it was shown on:
 * a video or a game put in full screen after the app started had no overlay.
 * Here the overlay is visible on every Space and over full screen windows from
 * the first attach on, once (each call hides the window and the Dock icon for
 * a moment), and a full screen game gets the display it is on, not the primary.
 */
function keepOverlayOnEverySpace(controller: MacOverlayLibrary) {
  let visibleOnEverySpace: BrowserWindow | undefined;
  controller.handleFullscreen = async (isFullscreen) => {
    const window = controller.electronWindow;
    if (!window) return;
    if (visibleOnEverySpace !== window) {
      window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
      visibleOnEverySpace = window;
    }
    if (isFullscreen) {
      window.setBounds(
        screen.getDisplayMatching(controller.targetBounds).bounds,
      );
    } else {
      controller.updateOverlayBounds();
    }
  };
}
