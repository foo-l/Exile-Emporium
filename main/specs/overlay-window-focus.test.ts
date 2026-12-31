import { EventEmitter } from "events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameWindowPort } from "../src/platform/GameServices";
import { createFakeServer } from "./fake-server";

// what the overlay library and Electron do to the window, without either
const state = vi.hoisted(() => ({ visible: false }));

vi.mock("electron", () => ({
  BrowserWindow: class {
    webContents = { on: vi.fn(), setWindowOpenHandler: vi.fn() };
    setMenu = vi.fn();
    setAlwaysOnTop = vi.fn();
    isVisible = () => state.visible;
    hide = () => {
      state.visible = false;
    };
    showInactive = () => {
      state.visible = true;
    };
  },
  Menu: { buildFromTemplate: vi.fn() },
  dialog: {},
  shell: {},
}));

vi.mock("electron-overlay-window", async () => {
  const { EventEmitter } = await import("events");
  return {
    OVERLAY_WINDOW_OPTS: {},
    OverlayController: {
      events: new EventEmitter(),
      activateOverlay: vi.fn(),
      focusTarget: vi.fn(),
    },
  };
});

import { OverlayController } from "electron-overlay-window";
import { OverlayWindow } from "../src/windowing/OverlayWindow";

/** The game window as `GameWindow` is: its state changes tell the overlay. */
class FakeGameWindow extends EventEmitter {
  private active = false;
  bounds = { x: 0, y: 0, width: 1920, height: 1080 };
  uiSidebarWidth = 0;
  get isActive() {
    return this.active;
  }
  set isActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    this.emit("active-change", active);
  }
  attach = vi.fn(async () => ({}) as never);
  onAttach = vi.fn();
}

/** The library shows the window on every focus of the game, as its own listener does. */
async function gameGetsTheFocus(game: FakeGameWindow) {
  state.visible = true;
  game.isActive = true;
  OverlayController.events.emit("focus");
  await Promise.resolve();
}

async function overlayWith(hideOverlayOnBlur: boolean) {
  process.env.STATIC = "static";
  const fake = createFakeServer();
  const game = new FakeGameWindow();
  const overlay = new OverlayWindow(
    fake.server,
    fake.logger,
    game as unknown as GameWindowPort,
  );
  await overlay.updateOpts("Shift + Space", "", hideOverlayOnBlur, false);
  return { fake, game, overlay };
}

describe("the overlay window with 'hide when not needed' on", () => {
  beforeEach(() => {
    state.visible = false;
    OverlayController.events.removeAllListeners();
  });

  it("is hidden again when the game gets the focus back after a price check and no widget is shown", async () => {
    const { fake, game, overlay } = await overlayWith(true);
    fake.emit("OVERLAY->MAIN::render-state", { shouldShow: false });

    // a price check takes the focus, and closing it gives the focus back
    overlay.assertOverlayActive();
    expect(state.visible).toBe(true);
    overlay.assertGameActive();
    expect(state.visible).toBe(false);

    // the game's own focus event arrives later: the state did not change
    await gameGetsTheFocus(game);

    expect(state.visible).toBe(false);
  });

  it("stays visible on that focus while a widget is shown", async () => {
    const { fake, game } = await overlayWith(true);
    fake.emit("OVERLAY->MAIN::render-state", { shouldShow: true });

    await gameGetsTheFocus(game);

    expect(state.visible).toBe(true);
  });
});

describe("the overlay window with that option off", () => {
  beforeEach(() => {
    state.visible = false;
    OverlayController.events.removeAllListeners();
  });

  it("is left as the library shows it", async () => {
    const { fake, game } = await overlayWith(false);
    fake.emit("OVERLAY->MAIN::render-state", { shouldShow: false });

    await gameGetsTheFocus(game);

    expect(state.visible).toBe(true);
  });
});
