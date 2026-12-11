import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HostEnvironment } from "../../ipc/HostEnvironment";
import type { ShortcutAction } from "../../ipc/types";
import type { GameConfig } from "../src/host-files/GameConfig";
import type { GameWindowPort } from "../src/platform/GameServices";
import type { ServerEvents } from "../src/server";

const hotkeys = vi.hoisted(() => ({
  registered: new Map<string, () => void>(),
}));

// Only what Shortcuts uses; registered callbacks are kept so a test can press them.
vi.mock("electron", () => ({
  clipboard: {},
  screen: { getCursorScreenPoint: () => ({ x: 10, y: 20 }) },
  globalShortcut: {
    register: (accelerator: string, callback: () => void) => {
      hotkeys.registered.set(accelerator, callback);
      return true;
    },
    unregister: (accelerator: string) => {
      hotkeys.registered.delete(accelerator);
    },
    unregisterAll: () => hotkeys.registered.clear(),
  },
}));

vi.mock("uiohook-napi", () => ({
  uIOhook: { on: () => {}, addListener: () => {}, removeListener: () => {} },
  // shortcut: key subset, add keys when a test binds another
  UiohookKey: {
    Ctrl: 29,
    Alt: 56,
    C: 46,
    D: 32,
    Enter: 28,
  },
}));

import { Shortcuts } from "../src/shortcuts/Shortcuts";

const C = 46;
const PRICE_CHECK = "Ctrl+D";
const ITEM_CHECK = "Alt+D";
const PNG = new Uint8Array([1, 2, 3]);
const HOST: HostEnvironment = { platform: "windows" };
const BASE = {
  target: "price-check",
  position: { x: 10, y: 20 },
  focusOverlay: true,
};
const pressAgain = { ...BASE, clipboard: "", ocrNotice: "press-again" };
const reading = { ...BASE, clipboard: "", ocrNotice: "reading" };
const draft = { ...BASE, clipboard: "line1\nline2", ocrDraft: true };
const suggestion = { ...BASE, clipboard: "", ocrSuggestion: true };

const priceCheck = (focusOverlay = true): ShortcutAction => ({
  shortcut: "Ctrl + D",
  action: { type: "copy-item", target: "price-check", focusOverlay },
});
const itemCheck: ShortcutAction = {
  shortcut: "Alt + D",
  action: { type: "copy-item", target: "item-check" },
};

async function setup({ ocrOn = false, actions = [priceCheck()] } = {}) {
  const input = { keyTap: vi.fn(), keyToggle: vi.fn() };
  const readItemText = vi
    .fn<() => Promise<string>>()
    .mockRejectedValue(new Error("no item"));
  const captureScreenshot = vi.fn(async (): Promise<Uint8Array> => PNG);
  const detectHostEnvironment = vi.fn(async (_windows: boolean) => HOST);
  const ocr = {
    recognizeText: vi.fn(async (_png: Uint8Array, _lang: string) => [
      "line1",
      "line2",
    ]),
    findHeistGems: vi.fn(),
    updateOptions: vi.fn(async (_lang: string) => {}),
  };
  const sendEventTo = vi.fn<ServerEvents["sendEventTo"]>();
  const write = vi.fn<(message: string) => void>();
  const overlay = { assertOverlayActive: vi.fn(), wasUsedRecently: true };
  const activeListeners: Array<(isActive: boolean) => void> = [];
  const gameWindow: GameWindowPort = {
    bounds: { x: 0, y: 0, width: 1920, height: 1080 },
    isActive: false,
    uiSidebarWidth: 0,
    on: (_event, listener) => {
      activeListeners.push(listener);
      return gameWindow;
    },
    attach: vi.fn(),
    onAttach: vi.fn(),
    captureScreenshot,
    detectHostEnvironment,
  };
  const shortcuts = await Shortcuts.create(
    { write } as never,
    overlay as never,
    gameWindow,
    { showModsKey: "Alt" } as GameConfig,
    { onEventAnyClient: () => {}, sendEventTo },
    { input, itemTextSource: { readItemText }, ocr },
  );
  // main.ts passes a fresh config object each time; updateActions appends to it.
  const configure = (ocrEnabled: boolean) =>
    shortcuts.updateActions(
      [...actions],
      false,
      false,
      false,
      "en",
      "advanced",
      ocrEnabled,
      "de",
      "Enter",
    );
  configure(ocrOn);
  gameWindow.isActive = true;
  for (const listener of activeListeners) listener(true);
  await new Promise<void>((resolve) => process.nextTick(resolve));

  const press = async (accelerator = PRICE_CHECK) => {
    const callback = hotkeys.registered.get(accelerator);
    if (!callback) throw new Error(`${accelerator} is not registered`);
    callback();
    await vi.advanceTimersByTimeAsync(0);
  };
  const itemTexts = () =>
    sendEventTo.mock.calls.flatMap(([, event]) =>
      event.name === "MAIN->CLIENT::item-text" ? [event.payload] : [],
    );
  const copyChordSent = () =>
    input.keyTap.mock.calls.some(([key]) => key === C) ||
    input.keyToggle.mock.calls.some(([, toggle]) => toggle === "down");

  return {
    input,
    readItemText,
    captureScreenshot,
    detectHostEnvironment,
    ocr,
    sendEventTo,
    write,
    overlay,
    configure,
    press,
    itemTexts,
    copyChordSent,
  };
}

const realPlatform = process.platform;
const setPlatform = (value: NodeJS.Platform) =>
  Object.defineProperty(process, "platform", { value });

describe("Shortcuts item hotkey", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hotkeys.registered.clear();
    setPlatform("win32");
  });

  afterEach(() => {
    vi.useRealTimers();
    setPlatform(realPlatform);
  });

  it("with OCR off, a failed copy suggests OCR and never reads the screen", async () => {
    const h = await setup();

    await h.press();
    await h.press();

    expect(h.readItemText).toHaveBeenCalledTimes(2);
    expect(h.copyChordSent()).toBe(true);
    expect(h.itemTexts()).toEqual([
      { ...suggestion, hostEnvironment: HOST },
      { ...suggestion, hostEnvironment: HOST },
    ]);
    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.ocr.recognizeText).not.toHaveBeenCalled();
    expect(h.ocr.updateOptions).not.toHaveBeenCalled();
  });

  it.each([
    ["linux", false],
    ["win32", true],
    ["darwin", true],
  ] as const)(
    "on %s the OCR suggestion asks detectHostEnvironment(%s)",
    async (platform, enumerateWindows) => {
      setPlatform(platform);
      const h = await setup();

      await h.press();

      // false on Linux: enumerating windows there can open the Wayland portal picker.
      expect(h.detectHostEnvironment).toHaveBeenCalledExactlyOnceWith(
        enumerateWindows,
      );
    },
  );

  it("still suggests OCR when host detection fails", async () => {
    const h = await setup();
    h.detectHostEnvironment.mockRejectedValueOnce(new Error("no session"));

    await h.press();

    expect(h.itemTexts()).toEqual([suggestion]);
    expect(h.itemTexts()[0].hostEnvironment).toBeUndefined();
  });

  it("with OCR on, a failed copy asks for another press and captures nothing", async () => {
    const h = await setup({ ocrOn: true });

    await h.press();

    expect(h.ocr.updateOptions).toHaveBeenCalledWith("en");
    expect(h.itemTexts()).toEqual([pressAgain]);
    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.ocr.recognizeText).not.toHaveBeenCalled();
    expect(h.detectHostEnvironment).not.toHaveBeenCalled();
  });

  it("the next press within 15 s reads only the screen", async () => {
    const h = await setup({ ocrOn: true });
    await h.press();
    await vi.advanceTimersByTimeAsync(10_000);
    h.input.keyTap.mockClear();
    h.input.keyToggle.mockClear();

    await h.press();

    expect(h.copyChordSent()).toBe(false);
    expect(h.readItemText).toHaveBeenCalledTimes(1);
    expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
    expect(h.ocr.recognizeText).toHaveBeenCalledExactlyOnceWith(PNG, "de");
    expect(h.itemTexts()).toEqual([pressAgain, reading, draft]);
    expect(h.overlay.assertOverlayActive).toHaveBeenCalledTimes(1);
  });

  // The real HostClipboard gives up about 500 ms after the press.
  it.each([
    [15_000, "the screen"],
    [15_001, "the clipboard"],
  ])(
    "a press %i ms after a failed copy settles reads %s",
    async (afterSettle, source) => {
      const h = await setup({ ocrOn: true });
      h.readItemText.mockImplementationOnce(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("no item")), 500),
          ),
      );
      await h.press();
      await vi.advanceTimersByTimeAsync(500);
      expect(h.itemTexts()).toEqual([pressAgain]);

      await vi.advanceTimersByTimeAsync(afterSettle);
      await h.press();

      const screen = source === "the screen";
      expect(h.captureScreenshot).toHaveBeenCalledTimes(screen ? 1 : 0);
      expect(h.readItemText).toHaveBeenCalledTimes(screen ? 1 : 2);
    },
  );

  it("ignores presses while a screen read runs", async () => {
    const h = await setup({ ocrOn: true });
    let finishCapture!: (png: Uint8Array) => void;
    h.captureScreenshot.mockReturnValueOnce(
      new Promise((resolve) => (finishCapture = resolve)),
    );
    await h.press();
    await h.press();
    h.input.keyTap.mockClear();
    h.input.keyToggle.mockClear();

    await h.press();

    expect(h.copyChordSent()).toBe(false);
    expect(h.readItemText).toHaveBeenCalledTimes(1);
    expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
    expect(h.itemTexts()).toEqual([pressAgain, reading]);

    finishCapture(PNG);
    await vi.advanceTimersByTimeAsync(0);
    expect(h.itemTexts()).toEqual([pressAgain, reading, draft]);
    await h.press();
    expect(h.readItemText).toHaveBeenCalledTimes(2);
  });

  it("retries the screen on the next press when the read finds no text", async () => {
    const h = await setup({ ocrOn: true });
    h.ocr.recognizeText.mockResolvedValueOnce([]);
    await h.press();
    await h.press();
    expect(h.itemTexts()).toEqual([
      pressAgain,
      reading,
      { ...BASE, clipboard: "", ocrDraft: true, ocrError: "no-text" },
    ]);

    await h.press();

    expect(h.captureScreenshot).toHaveBeenCalledTimes(2);
    expect(h.readItemText).toHaveBeenCalledTimes(1);
    expect(h.itemTexts().at(-1)).toEqual(draft);
  });

  it("logs a failed capture and retries the screen on the next press", async () => {
    const h = await setup({ ocrOn: true });
    h.captureScreenshot.mockRejectedValueOnce(new Error("denied"));
    await h.press();
    await h.press();
    expect(h.itemTexts().at(-1)).toEqual({
      ...BASE,
      clipboard: "",
      ocrDraft: true,
      ocrError: "capture-failed",
    });
    expect(h.write).toHaveBeenCalledExactlyOnceWith(
      "warn [Shortcuts] Experimental screen OCR fallback failed: Error: denied",
    );

    await h.press();

    expect(h.captureScreenshot).toHaveBeenCalledTimes(2);
    expect(h.readItemText).toHaveBeenCalledTimes(1);
  });

  it("sends a copied item and keeps reading the clipboard", async () => {
    const h = await setup({ ocrOn: true });
    h.readItemText.mockResolvedValue("Rarity: Rare");

    await h.press();
    await h.press();

    expect(h.sendEventTo).toHaveBeenCalledWith("last-active", {
      name: "MAIN->CLIENT::item-text",
      payload: { ...BASE, clipboard: "Rarity: Rare" },
    });
    expect(h.readItemText).toHaveBeenCalledTimes(2);
    expect(h.captureScreenshot).not.toHaveBeenCalled();
  });

  it("a successful item-check copy cancels the pending screen read", async () => {
    const h = await setup({ ocrOn: true, actions: [priceCheck(), itemCheck] });
    await h.press();
    h.readItemText.mockResolvedValueOnce("Rarity: Rare");
    await h.press(ITEM_CHECK);

    await h.press();

    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.readItemText).toHaveBeenCalledTimes(3);
  });

  it("a failed item-check copy sends nothing and does not arm a screen read", async () => {
    const h = await setup({ ocrOn: true, actions: [priceCheck(), itemCheck] });

    await h.press(ITEM_CHECK);
    expect(h.sendEventTo).not.toHaveBeenCalled();
    await h.press();

    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.itemTexts()).toEqual([pressAgain]);
  });

  it("reads the clipboard when OCR is switched off after a failed copy", async () => {
    const h = await setup({ ocrOn: true });
    await h.press();
    h.configure(false);

    await h.press();

    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.readItemText).toHaveBeenCalledTimes(2);
    expect(h.itemTexts()).toEqual([
      pressAgain,
      { ...suggestion, hostEnvironment: HOST },
    ]);
  });
});
