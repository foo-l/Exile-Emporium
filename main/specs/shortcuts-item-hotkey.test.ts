import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HostEnvironment } from "@ipc/HostEnvironment";
import type { ShortcutAction } from "@ipc/types";
import type { GameConfig } from "../src/host-files/GameConfig";
import type { OcrLog } from "../src/host-files/OcrLog";
import type {
  GameWindowPort,
  Picture,
  Screenshot,
} from "../src/platform/GameServices";
import type { ServerEvents } from "../src/server";

const hotkeys = vi.hoisted(() => ({
  registered: new Map<string, () => void>(),
  unregisterAllCalls: 0,
}));

// The system clipboard the real HostClipboard uses when a test passes no item text source.
const systemClipboard = vi.hoisted(() => {
  const fake = {
    text: "",
    readText: vi.fn(async () => fake.text),
    writeText: vi.fn(async (value: string) => {
      fake.text = value;
    }),
  };
  return fake;
});

// Only what Shortcuts uses; registered callbacks are kept so a test can press them.
vi.mock("electron", () => ({
  clipboard: systemClipboard,
  screen: { getCursorScreenPoint: () => ({ x: 10, y: 20 }) },
  globalShortcut: {
    register: (accelerator: string, callback: () => void) => {
      hotkeys.registered.set(accelerator, callback);
      return true;
    },
    unregister: (accelerator: string) => {
      hotkeys.registered.delete(accelerator);
    },
    unregisterAll: () => {
      hotkeys.registered.clear();
      hotkeys.unregisterAllCalls += 1;
    },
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
    T: 20,
    Enter: 28,
    F5: 63,
    F6: 64,
    F7: 65,
  },
}));

import { CLIPBOARD_READ_DELAY } from "@ipc/ClipboardReadDelay";
import { Shortcuts } from "../src/shortcuts/Shortcuts";
import { OcrStartError } from "../src/vision/OcrStartError";

const C = 46;
const ITEM = "Item Class: Ring\nRarity: Rare";
const PRICE_CHECK = "Ctrl+D";
const ITEM_CHECK = "Alt+D";
const CAPTURE: Screenshot = {
  width: 1,
  height: 1,
  data: new Uint8Array([1, 2, 3, 255]),
  toPNG: () => new Uint8Array([0x89]),
};
const PICTURE: Picture = {
  width: 1,
  height: 1,
  data: new Uint8Array([1, 2, 3, 255]),
};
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

async function setup({
  ocrOn = false,
  actions = [priceCheck()],
  chatKey = "Enter",
  consoleStream = false,
  gamepadPriceCheck = true,
  realClipboard = false,
  ocrLog = undefined as Pick<OcrLog, "record"> | undefined,
} = {}) {
  const input = { keyTap: vi.fn(), keyToggle: vi.fn() };
  const readItemText = vi
    .fn<(pressCopyKeys: () => void) => Promise<string>>()
    .mockImplementation(async (pressCopyKeys) => {
      pressCopyKeys();
      throw new Error("no item");
    });
  const captureScreenshot = vi.fn(async (): Promise<Screenshot> => CAPTURE);
  const detectHostEnvironment = vi.fn(async (_windows: boolean) => HOST);
  const ocr = {
    readItemCode: vi.fn(
      async (_capture: Screenshot): Promise<string | undefined> => undefined,
    ),
    recognizeText: vi.fn(async (_capture: Screenshot, _lang: string) => [
      "line1",
      "line2",
    ]),
    findHeistGems: vi.fn(),
    updateOptions: vi.fn(async (_lang: string) => {}),
  };
  const sendEventTo = vi.fn<ServerEvents["sendEventTo"]>();
  const write = vi.fn<(message: string) => void>();
  const overlay = {
    toggleActiveState: vi.fn(),
    assertOverlayActive: vi.fn(),
    wasUsedRecently: true,
  };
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
  const clientEvents = new Map<string, (payload: never) => void>();
  const shortcuts = await Shortcuts.create(
    { write } as never,
    overlay as never,
    gameWindow,
    { showModsKey: "Alt" } as GameConfig,
    {
      onEventAnyClient: (name, cb) => {
        clientEvents.set(name, cb as (payload: never) => void);
      },
      sendEventTo,
    },
    realClipboard
      ? { input, ocr, ocrLog }
      : { input, itemTextSource: { readItemText }, ocr, ocrLog },
  );
  // main.ts passes a fresh config object each time; updateActions appends to it.
  const configure = (ocrEnabled: boolean) =>
    shortcuts.updateActions(
      [...actions],
      false,
      false,
      "en",
      "advanced",
      ocrEnabled,
      "de",
      chatKey,
      consoleStream,
      gamepadPriceCheck,
    );
  const shortcutsWithoutConsole = () =>
    shortcuts.updateActions(
      [...actions],
      false,
      false,
      "en",
      "advanced",
      ocrOn,
      "de",
      chatKey,
      false,
      gamepadPriceCheck,
    );
  const emitActive = (isActive: boolean) => {
    for (const listener of activeListeners) listener(isActive);
  };
  const setActive = async (isActive: boolean) => {
    gameWindow.isActive = isActive;
    emitActive(isActive);
    await new Promise<void>((resolve) => process.nextTick(resolve));
  };
  configure(ocrOn);
  await setActive(true);

  const press = async (accelerator = PRICE_CHECK) => {
    const callback = hotkeys.registered.get(accelerator);
    if (!callback) throw new Error(`${accelerator} is not registered`);
    callback();
    await vi.advanceTimersByTimeAsync(0);
  };
  const pressController = async () => {
    clientEvents.get("OVERLAY->MAIN::gamepad-price-check")!(undefined as never);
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
    shortcuts,
    input,
    readItemText,
    captureScreenshot,
    detectHostEnvironment,
    ocr,
    sendEventTo,
    write,
    overlay,
    gameWindow,
    configure,
    shortcutsWithoutConsole,
    emitActive,
    setActive,
    press,
    pressController,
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
    hotkeys.unregisterAllCalls = 0;
    setPlatform("win32");
    systemClipboard.text = "saved text";
    systemClipboard.readText.mockClear();
    systemClipboard.writeText.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    setPlatform(realPlatform);
  });

  it("registers hotkeys only while the game window stays active", async () => {
    const h = await setup();
    expect([...hotkeys.registered.keys()]).toEqual([PRICE_CHECK]);

    await h.setActive(false);
    expect(hotkeys.unregisterAllCalls).toBe(1);
    expect(hotkeys.registered.size).toBe(0);

    // The window lost focus again before the next tick: nothing is registered.
    h.emitActive(true);
    h.gameWindow.isActive = false;
    await new Promise<void>((resolve) => process.nextTick(resolve));
    expect(hotkeys.registered.size).toBe(0);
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

    // the language of the item read, so that the press that reads does not load it
    expect(h.ocr.updateOptions).toHaveBeenCalledWith("de");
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
    expect(h.ocr.recognizeText).toHaveBeenCalledExactlyOnceWith(CAPTURE, "de");
    expect(h.itemTexts()).toEqual([pressAgain, reading, draft]);
    expect(h.overlay.assertOverlayActive).toHaveBeenCalledTimes(1);
    expect(h.write).toHaveBeenCalledWith(
      expect.stringMatching(
        /^info \[Shortcuts\] Screen read: capture \d+ ms, recognition \d+ ms, \d+ lines$/,
      ),
    );
  });

  it("names the record of a screen read in the draft and in the log", async () => {
    const ocrLog = {
      record: vi.fn(async () => ({
        id: "ocr-1",
        screenshot: "/data/ocr-log/ocr-1.png",
      })),
    };
    const h = await setup({ ocrOn: true, ocrLog });
    await h.press();
    await vi.advanceTimersByTimeAsync(10_000);

    await h.press();

    expect(ocrLog.record).toHaveBeenCalledExactlyOnceWith(
      CAPTURE,
      ["line1", "line2"],
      "de",
    );
    expect(h.itemTexts()[2]).toEqual({ ...draft, ocrLogId: "ocr-1" });
    expect(h.write).toHaveBeenCalledWith(
      expect.stringContaining("saved in /data/ocr-log/ocr-1.png"),
    );
  });

  // A fake read that settles 500 ms after the press, later than the real one.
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
    let finishCapture!: (capture: Screenshot) => void;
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

    finishCapture(CAPTURE);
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

  it("sends the text of a QR code as a copied item and recognizes nothing", async () => {
    const ocrLog = { record: vi.fn(async () => undefined) };
    const h = await setup({ ocrOn: true, ocrLog });
    h.ocr.readItemCode.mockResolvedValueOnce(ITEM);
    await h.press();
    await h.press();

    expect(h.itemTexts()).toEqual([
      pressAgain,
      reading,
      // the window opens after the key is up, so it has to take the focus
      { ...BASE, clipboard: ITEM, fromScreen: true },
    ]);
    expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
    expect(h.readItemText).toHaveBeenCalledTimes(1);
    expect(h.ocr.recognizeText).not.toHaveBeenCalled();
    expect(ocrLog.record).not.toHaveBeenCalled();
    expect(h.write).toHaveBeenCalledWith(
      expect.stringMatching(
        /^info \[Shortcuts\] Screen read: capture \d+ ms, item text from a QR code in \d+ ms$/,
      ),
    );

    await h.press();
    expect(h.readItemText).toHaveBeenCalledTimes(2);
  });

  it("recognizes the screen when a QR code holds other text than an item", async () => {
    const h = await setup({ ocrOn: true });
    h.ocr.readItemCode.mockResolvedValueOnce("36% increased Damage (rune)");
    await h.press();
    await h.press();

    expect(h.ocr.recognizeText).toHaveBeenCalledTimes(1);
    expect(h.itemTexts()).toEqual([pressAgain, reading, draft]);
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

  it("a screen read whose text reader cannot start sends reader-failed", async () => {
    const h = await setup({ ocrOn: true });
    h.ocr.recognizeText.mockRejectedValueOnce(
      new OcrStartError(new Error("no tesseract")),
    );
    await h.press();
    await h.press();

    expect(h.itemTexts().at(-1)).toEqual({
      ...BASE,
      clipboard: "",
      ocrDraft: true,
      ocrError: "reader-failed",
    });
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

  // GGG's developer policy: the clipboard is read at most once per key press.
  it("a press over an item empties the clipboard, sends the copy keys, then reads it once", async () => {
    const h = await setup({ realClipboard: true });
    h.input.keyTap.mockImplementation((key: number) => {
      if (key === C) systemClipboard.text = ITEM;
    });

    await h.press();
    await vi.advanceTimersByTimeAsync(CLIPBOARD_READ_DELAY.default);

    expect(systemClipboard.writeText.mock.calls).toEqual([[""]]);
    expect(systemClipboard.readText).toHaveBeenCalledTimes(1);
    expect(h.itemTexts()).toEqual([{ ...BASE, clipboard: ITEM }]);
  });

  it("a failed press reads the clipboard once and the next press reads only the screen", async () => {
    const h = await setup({ ocrOn: true, realClipboard: true });

    await h.press();
    await vi.advanceTimersByTimeAsync(CLIPBOARD_READ_DELAY.default);
    expect(systemClipboard.readText).toHaveBeenCalledTimes(1);
    expect(h.copyChordSent()).toBe(true);
    expect(h.itemTexts()).toEqual([pressAgain]);

    await h.press();

    expect(systemClipboard.readText).toHaveBeenCalledTimes(1);
    expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
    expect(h.itemTexts()).toEqual([pressAgain, reading, draft]);
  });

  it.each([
    [true, true, 1],
    [true, false, 0],
    [false, true, 0],
  ])(
    "focusOverlay %s with the overlay used recently %s focuses it %i times",
    async (focusOverlay, usedRecently, focused) => {
      const h = await setup({ actions: [priceCheck(focusOverlay)] });
      h.overlay.wasUsedRecently = usedRecently;
      h.readItemText.mockResolvedValue("Rarity: Rare");

      await h.press();

      expect(h.overlay.assertOverlayActive).toHaveBeenCalledTimes(focused);
    },
  );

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

  it("never registers hotkeys the game reserves", async () => {
    const reserved = ["Ctrl + Alt + C", "Ctrl + C", "Enter", "T", "Ctrl + T"];
    const h = await setup({
      actions: reserved.map((shortcut) => ({
        shortcut,
        action: { type: "trigger-event", target: "x" },
      })),
      chatKey: "T",
    });

    expect(hotkeys.registered.size).toBe(0);
    for (const shortcut of reserved) {
      expect(h.write).toHaveBeenCalledWith(
        `error [Shortcuts] Hotkey "${shortcut}" reserved by the game will not be registered.`,
      );
    }
  });

  it("drops a duplicated hotkey unless one of its actions toggles the overlay", async () => {
    const h = await setup({
      actions: [
        {
          shortcut: "F5",
          action: { type: "copy-item", target: "price-check" },
        },
        { shortcut: "F5", action: { type: "toggle-overlay" } },
        { shortcut: "F6", action: { type: "trigger-event", target: "x" } },
        { shortcut: "F6", action: { type: "stash-search", text: "x" } },
      ],
    });

    expect([...hotkeys.registered.keys()]).toEqual(["F5"]);
    await h.press("F5");
    expect(h.overlay.toggleActiveState).toHaveBeenCalledTimes(1);
    expect(h.readItemText).not.toHaveBeenCalled();
    expect(h.write).toHaveBeenCalledWith(
      'error [Shortcuts] It is not possible to use the same hotkey "F6" for multiple actions.',
    );
  });

  const heistGems: ShortcutAction = {
    shortcut: "F7",
    action: { type: "ocr-text", target: "heist-gems" },
  };

  it("a heist-gems press with OCR on captures the screen and sends the gem names", async () => {
    const h = await setup({ ocrOn: true, actions: [heistGems] });
    h.ocr.findHeistGems.mockResolvedValueOnce({
      elapsed: 5,
      recognized: [{ text: "Gem", confidence: 90 }],
    });

    await h.press("F7");

    expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
    expect(h.ocr.findHeistGems).toHaveBeenCalledExactlyOnceWith(CAPTURE, "en");
    expect(h.sendEventTo).toHaveBeenCalledExactlyOnceWith("last-active", {
      name: "MAIN->CLIENT::ocr-text",
      payload: {
        target: "heist-gems",
        pressTime: Date.now(),
        ocrTime: 5,
        paragraphs: ["Gem"],
        error: undefined,
      },
    });
  });

  it("a heist-gems press whose OCR fails to start logs why and sends reader-failed", async () => {
    const h = await setup({ ocrOn: true, actions: [heistGems] });
    h.ocr.findHeistGems.mockRejectedValueOnce(
      new OcrStartError(new Error("no tesseract")),
    );

    await h.press("F7");

    expect(h.write).toHaveBeenCalledWith(
      "warn [Shortcuts] Heist gem screen read failed: OcrStartError: OCR worker failed to start: Error: no tesseract",
    );
    expect(h.sendEventTo).toHaveBeenCalledWith(
      "last-active",
      expect.objectContaining({
        payload: expect.objectContaining({ error: "reader-failed" }),
      }),
    );
  });

  // The renderer sends this hotkey only with OCR on; main checks again.
  it.each([
    ["OCR off", false],
    ["OCR switched off", true],
  ])("a heist-gems press with %s reads nothing", async (_, ocrOn) => {
    const h = await setup({ ocrOn, actions: [heistGems] });
    h.configure(false);

    await h.press("F7");

    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.ocr.findHeistGems).not.toHaveBeenCalled();
    expect(h.sendEventTo).not.toHaveBeenCalled();
  });

  it("logs a warning when loading the OCR language fails", async () => {
    const h = await setup();
    h.ocr.updateOptions.mockRejectedValueOnce(new Error("no model"));

    h.configure(true);
    await vi.advanceTimersByTimeAsync(0);

    expect(h.write).toHaveBeenCalledWith(
      expect.stringMatching(/^warn \[Shortcuts\] .*no model/),
    );
  });

  it("a failure after a good copy is not taken for a failed copy", async () => {
    const h = await setup({ ocrOn: true });
    h.readItemText.mockResolvedValue("Rarity: Rare");
    h.overlay.assertOverlayActive.mockImplementationOnce(() => {
      throw new Error("no overlay");
    });

    await h.press();
    await h.press();

    expect(h.itemTexts()).not.toContainEqual(pressAgain);
    expect(h.readItemText).toHaveBeenCalledTimes(2);
    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.write).toHaveBeenCalledWith(
      expect.stringMatching(/^error \[Shortcuts\] .*no overlay/),
    );
  });

  describe("on a console stream", () => {
    const chat: ShortcutAction = {
      shortcut: "F5",
      action: { type: "paste-in-chat", text: "/hideout", send: true },
    };
    const stash: ShortcutAction = {
      shortcut: "F6",
      action: { type: "stash-search", text: "x" },
    };

    it("the first press reads only the screen and sends no key", async () => {
      const h = await setup({ ocrOn: true, consoleStream: true });

      await h.press();

      expect(h.input.keyTap).not.toHaveBeenCalled();
      expect(h.input.keyToggle).not.toHaveBeenCalled();
      expect(h.readItemText).not.toHaveBeenCalled();
      expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
      expect(h.itemTexts()).toEqual([reading, draft]);
    });

    it("every press reads the screen again", async () => {
      const h = await setup({ ocrOn: true, consoleStream: true });

      await h.press();
      await h.press();

      expect(h.captureScreenshot).toHaveBeenCalledTimes(2);
      expect(h.readItemText).not.toHaveBeenCalled();
    });

    it("with OCR off a press suggests OCR and reads nothing", async () => {
      const h = await setup({ consoleStream: true });

      await h.press();

      expect(h.input.keyTap).not.toHaveBeenCalled();
      expect(h.input.keyToggle).not.toHaveBeenCalled();
      expect(h.readItemText).not.toHaveBeenCalled();
      expect(h.captureScreenshot).not.toHaveBeenCalled();
      expect(h.detectHostEnvironment).not.toHaveBeenCalled();
      expect(h.itemTexts()).toEqual([suggestion]);
    });

    it("the other hotkeys that type into the game send no key and leave the clipboard", async () => {
      const h = await setup({
        ocrOn: true,
        consoleStream: true,
        realClipboard: true,
        actions: [itemCheck, chat, stash],
      });

      await h.press(ITEM_CHECK);
      await h.press("F5");
      await h.press("F6");
      await vi.advanceTimersByTimeAsync(5_000);

      expect(h.input.keyTap).not.toHaveBeenCalled();
      expect(h.input.keyToggle).not.toHaveBeenCalled();
      expect(systemClipboard.writeText).not.toHaveBeenCalled();
      expect(systemClipboard.readText).not.toHaveBeenCalled();
      expect(h.captureScreenshot).not.toHaveBeenCalled();
      expect(h.itemTexts()).toEqual([]);
    });

    it("the same chat hotkey types again once the setting is off", async () => {
      const h = await setup({ consoleStream: true, actions: [chat] });
      await h.press("F5");
      expect(h.input.keyTap).not.toHaveBeenCalled();

      h.shortcutsWithoutConsole();
      await h.setActive(false);
      await h.setActive(true);
      await h.press("F5");
      await vi.advanceTimersByTimeAsync(5_000);

      expect(h.input.keyTap).toHaveBeenCalled();
    });
  });

  describe("controller button", () => {
    it("copies once, holding Ctrl itself and releasing no hotkey key", async () => {
      const h = await setup({ actions: [] });

      await h.pressController();

      expect(h.readItemText).toHaveBeenCalledTimes(1);
      expect(h.input.keyToggle.mock.calls[0]).toEqual([29, "down"]);
      expect(h.copyChordSent()).toBe(true);
    });

    it("does nothing while the game window is not active", async () => {
      const h = await setup();
      await h.setActive(false);

      await h.pressController();

      expect(h.readItemText).not.toHaveBeenCalled();
      expect(h.input.keyToggle).not.toHaveBeenCalled();
      expect(h.itemTexts()).toEqual([]);
    });

    it("does nothing while the setting holds no button", async () => {
      const h = await setup({ gamepadPriceCheck: false });

      await h.pressController();

      expect(h.readItemText).not.toHaveBeenCalled();
      expect(h.itemTexts()).toEqual([]);
    });

    it("on a console stream reads the screen once and sends no key", async () => {
      const h = await setup({ consoleStream: true, ocrOn: true });

      await h.pressController();

      expect(h.captureScreenshot).toHaveBeenCalledTimes(1);
      expect(h.readItemText).not.toHaveBeenCalled();
      expect(h.input.keyTap).not.toHaveBeenCalled();
      expect(h.input.keyToggle).not.toHaveBeenCalled();
      expect(h.itemTexts().at(-1)).toMatchObject({
        target: "price-check",
        ocrDraft: true,
        focusOverlay: false,
      });
    });
  });
});

describe("Shortcuts pasted picture", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hotkeys.registered.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("reads the picture like a screen read, without capture or OCR log", async () => {
    const ocrLog = { record: vi.fn() };
    const h = await setup({ ocrOn: true, ocrLog });

    expect(h.shortcuts.pictureRefusal()).toBeUndefined();
    expect(h.shortcuts.readPastedPicture(PICTURE)).toBe("started");
    // one at a time
    expect(h.shortcuts.pictureRefusal()).toBe("busy");
    expect(h.shortcuts.readPastedPicture(PICTURE)).toBe("busy");
    await vi.advanceTimersByTimeAsync(0);

    expect(h.ocr.recognizeText).toHaveBeenCalledExactlyOnceWith(PICTURE, "de");
    expect(h.captureScreenshot).not.toHaveBeenCalled();
    expect(h.readItemText).not.toHaveBeenCalled();
    expect(ocrLog.record).not.toHaveBeenCalled();
    expect(h.itemTexts()).toMatchObject([
      { ocrNotice: "reading-picture" },
      { clipboard: "line1\nline2", ocrDraft: true, target: "price-check" },
    ]);
    expect(h.shortcuts.readPastedPicture(PICTURE)).toBe("started");
  });

  it("says that the picture could not be read", async () => {
    const h = await setup({ ocrOn: true });
    h.ocr.recognizeText.mockRejectedValueOnce(new Error("bad"));

    h.shortcuts.readPastedPicture(PICTURE);
    await vi.advanceTimersByTimeAsync(0);

    expect(h.itemTexts()[1]).toMatchObject({ ocrError: "picture-failed" });
  });

  it("reads nothing while OCR is off", async () => {
    const h = await setup();

    expect(h.shortcuts.pictureRefusal()).toBe("ocr-off");
    expect(h.shortcuts.readPastedPicture(PICTURE)).toBe("ocr-off");
    expect(h.ocr.recognizeText).not.toHaveBeenCalled();
    expect(h.itemTexts()).toEqual([]);
  });
});
