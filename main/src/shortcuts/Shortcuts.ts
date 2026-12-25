import { clipboard, screen, globalShortcut } from "electron";
import { uIOhook, UiohookKey, UiohookWheelEvent } from "uiohook-napi";
import { isModKey, KeyToElectron, mergeTwoHotkeys } from "@ipc/KeyToCode";
import { getItemCopyModifiers } from "@ipc/CopyChord";
import { pressKeysToCopyItemText } from "./CopyInput";
import { guardHookListener } from "./guardHookListener";
import { NextPressScreenRead } from "./NextPressScreenRead";
import { typeInChat, stashSearch } from "./text-box";
import { WidgetAreaTracker } from "../windowing/WidgetAreaTracker";
import { HostClipboard, isPoeItem } from "./HostClipboard";
import { OcrWorker } from "../vision/link-main";
import { OcrStartError } from "../vision/OcrStartError";
import type { ItemCopyMode, OcrErrorKind, ShortcutAction } from "@ipc/types";
import type { Logger } from "../RemoteLogger";
import type { OverlayWindow } from "../windowing/OverlayWindow";
import type { GameConfig } from "../host-files/GameConfig";
import type { OcrLog } from "../host-files/OcrLog";
import type { ServerEvents } from "../server";
import type {
  GameInputPort,
  GamePlatformPorts,
  GameWindowPort,
  ItemTextSource,
  Picture,
  Screenshot,
} from "../platform/GameServices";

type UiohookKeyT = keyof typeof UiohookKey;
type OcrLogPort = Pick<OcrLog, "record">;
type OcrPort = Pick<
  OcrWorker,
  "updateOptions" | "findHeistGems" | "readItemCode" | "recognizeText"
>;
const UiohookToName = Object.fromEntries(
  Object.entries(UiohookKey).map(([k, v]) => [v, k]),
);

export class Shortcuts {
  private actions: ShortcutAction[] = [];
  private stashScroll = false;
  private logKeys = false;
  private itemCopyMode: ItemCopyMode = "plain";
  private screenOcrEnabled = false;
  private consoleStream = false;
  private gamepadPriceCheck = false;
  private ocrLog?: OcrLogPort;
  private nextPressScreenRead = new NextPressScreenRead();
  // shortcut: a hung OCR job refuses pictures until a restart; time it out if that happens
  private readingPicture = false;
  private appOcrLanguage = "en";
  private screenOcrLanguage = "en";
  private chatKey = "Enter";
  private areaTracker: WidgetAreaTracker;
  private clipboard: HostClipboard;
  private gameInput: GameInputPort;
  private itemTextSource: ItemTextSource;

  static async create(
    logger: Logger,
    overlay: OverlayWindow,
    poeWindow: GameWindowPort,
    gameConfig: GameConfig,
    server: ServerEvents,
    ports: Partial<Pick<GamePlatformPorts, "input" | "itemTextSource">> & {
      ocr?: OcrPort;
      ocrLog?: OcrLogPort;
    } = {},
  ) {
    const ocrWorker = ports.ocr ?? new OcrWorker();
    const shortcuts = new Shortcuts(
      logger,
      overlay,
      poeWindow,
      gameConfig,
      server,
      ocrWorker,
      ports,
    );
    return shortcuts;
  }

  private constructor(
    private logger: Logger,
    private overlay: OverlayWindow,
    private poeWindow: GameWindowPort,
    private gameConfig: GameConfig,
    private server: ServerEvents,
    private ocrWorker: OcrPort,
    ports: Partial<Pick<GamePlatformPorts, "input" | "itemTextSource">> & {
      ocrLog?: OcrLogPort;
    },
  ) {
    this.ocrLog = ports.ocrLog;
    this.areaTracker = new WidgetAreaTracker(server, overlay, logger);
    this.clipboard = new HostClipboard(logger, clipboard);
    const input = ports.input ?? uIOhook;
    // A console stream client turns keys into controller buttons (C is
    // Triangle in chiaki-ng), so no key is ever sent to such a window.
    this.gameInput = {
      keyTap: (key, modifiers) => {
        if (!this.consoleStream) input.keyTap(key, modifiers);
      },
      keyToggle: (key, toggle) => {
        if (!this.consoleStream) input.keyToggle(key, toggle);
      },
    };
    this.itemTextSource = ports.itemTextSource ?? this.clipboard;

    this.poeWindow.on("active-change", (isActive) => {
      process.nextTick(() => {
        if (isActive === this.poeWindow.isActive) {
          if (isActive) {
            this.register();
          } else {
            this.unregister();
          }
        }
      });
    });

    this.server.onEventAnyClient("CLIENT->MAIN::user-action", (e) => {
      if (e.action === "stash-search" && !this.consoleStream) {
        stashSearch(e.text, this.clipboard, this.overlay, this.gameInput);
      }
    });

    // The overlay saw the chosen controller button go down: the price check
    // hotkey's function, only while its hotkeys would be registered.
    this.server.onEventAnyClient("OVERLAY->MAIN::gamepad-price-check", () => {
      if (!this.gamepadPriceCheck || !this.poeWindow.isActive) return;
      this.runAction({
        type: "copy-item",
        target: "price-check",
        focusOverlay: false,
      });
    });

    const guard = <E>(listener: (e: E) => void) =>
      guardHookListener(this.logger, "Shortcuts", listener);

    uIOhook.on(
      "keydown",
      guard((e) => {
        if (!this.logKeys) return;
        const pressed = eventToString(e);
        this.logger.write(`debug [Shortcuts] Keydown ${pressed}`);
      }),
    );
    uIOhook.on(
      "keyup",
      guard((e) => {
        if (!this.logKeys) return;
        this.logger.write(
          `debug [Shortcuts] Keyup ${
            UiohookToName[e.keycode] || "not_supported_key"
          }`,
        );
      }),
    );

    uIOhook.on(
      "wheel",
      guard((e) => {
        if (!e.ctrlKey || !this.poeWindow.isActive || !this.stashScroll) return;

        if (!isStashArea(e, this.poeWindow)) {
          if (e.rotation > 0) {
            this.gameInput.keyTap(UiohookKey.ArrowRight);
          } else if (e.rotation < 0) {
            this.gameInput.keyTap(UiohookKey.ArrowLeft);
          }
        }
      }),
    );
  }

  private async captureAndRecognizeHeistGems(
    target: string,
    pressTime: number,
  ) {
    try {
      const screenshot = await this.poeWindow.captureScreenshot();
      const result = await this.ocrWorker.findHeistGems(
        screenshot,
        this.appOcrLanguage,
      );
      this.server.sendEventTo("last-active", {
        name: "MAIN->CLIENT::ocr-text",
        payload: {
          target,
          pressTime,
          ocrTime: result.elapsed,
          paragraphs: result.recognized.map((paragraph) => paragraph.text),
          error: result.recognized.length ? undefined : "no-text",
        },
      });
    } catch (error) {
      this.logger.write(
        `warn [Shortcuts] Heist gem screen read failed: ${String(error)}`,
      );
      this.server.sendEventTo("last-active", {
        name: "MAIN->CLIENT::ocr-text",
        payload: {
          target,
          pressTime,
          ocrTime: Date.now() - pressTime,
          paragraphs: [],
          error: screenReadErrorKind(error),
        },
      });
    }
  }

  /** Why a picture would not be read now. */
  pictureRefusal(): "busy" | "ocr-off" | undefined {
    if (!this.screenOcrEnabled) return "ocr-off";
    return this.readingPicture ? "busy" : undefined;
  }

  /** A picture the player pasted or dropped: no key press and no screen read. */
  readPastedPicture(picture: Picture): "started" | "busy" | "ocr-off" {
    const refusal = this.pictureRefusal();
    if (refusal) return refusal;
    this.readingPicture = true;
    const position = screen.getCursorScreenPoint();
    this.sendOcrNotice("price-check", position, true, "reading-picture");
    void this.captureAndSendItemText(
      position,
      "price-check",
      true,
      picture,
    ).finally(() => {
      this.readingPicture = false;
    });
    return "started";
  }

  updateDelay(delay: number) {
    this.clipboard.updateDelay(delay);
  }

  updateActions(
    actions: ShortcutAction[],
    stashScroll: boolean,
    logKeys: boolean,
    language: string,
    itemCopyMode: ItemCopyMode,
    screenOcrEnabled: boolean,
    screenOcrLanguage: string,
    chatKey: string,
    consoleStream: boolean,
    gamepadPriceCheck: boolean,
  ) {
    this.consoleStream = consoleStream;
    this.gamepadPriceCheck = gamepadPriceCheck;
    this.chatKey = chatKey in UiohookKey ? chatKey : "Enter";
    this.stashScroll = stashScroll;
    this.logKeys = logKeys;
    this.itemCopyMode = itemCopyMode;
    this.screenOcrEnabled = screenOcrEnabled;
    this.appOcrLanguage = language === "ru" ? "ru" : "en";
    this.screenOcrLanguage = screenOcrLanguage;
    this.clipboard.updateOptions(logKeys);
    // Heist gem recognition remains tied to the app language. Item OCR may use
    // its independent language override; it is the common read, so its
    // language is loaded ahead of the press. With OCR off nothing is
    // recognized, so the worker is not started.
    if (screenOcrEnabled) {
      this.ocrWorker
        .updateOptions(this.screenOcrLanguage)
        .catch((error: unknown) => {
          this.logger.write(
            `warn [Shortcuts] Could not load the OCR language "${this.screenOcrLanguage}": ${String(error)}`,
          );
        });
    }

    // Upstream dropped this reservation when it stopped sending the show-mods
    // key. The fork's "advanced" copy mode still sends it, so keep it reserved.
    const copyItemShortcut = mergeTwoHotkeys(
      "Ctrl + C",
      this.gameConfig.showModsKey,
    );
    if (copyItemShortcut !== "Ctrl + C") {
      actions.push({
        shortcut: copyItemShortcut,
        action: { type: "test-only" },
      });
    }

    const allShortcuts = new Set([
      "Ctrl + C",
      "Ctrl + V",
      "Ctrl + A",
      "Ctrl + F",
      "Ctrl + Enter",
      "Home",
      "Delete",
      "Enter",
      "ArrowUp",
      "ArrowRight",
      "ArrowLeft",
      copyItemShortcut,
      this.chatKey,
      `Ctrl + ${this.chatKey}`,
    ]);

    for (const action of actions) {
      if (
        allShortcuts.has(action.shortcut) &&
        action.action.type !== "test-only"
      ) {
        this.logger.write(
          `error [Shortcuts] Hotkey "${action.shortcut}" reserved by the game will not be registered.`,
        );
      }
    }
    actions = actions.filter((action) => !allShortcuts.has(action.shortcut));

    const duplicates = new Set<string>();
    for (const action of actions) {
      if (allShortcuts.has(action.shortcut)) {
        this.logger.write(
          `error [Shortcuts] It is not possible to use the same hotkey "${action.shortcut}" for multiple actions.`,
        );
        duplicates.add(action.shortcut);
      } else {
        allShortcuts.add(action.shortcut);
      }
    }
    this.actions = actions.filter(
      (action) =>
        !duplicates.has(action.shortcut) ||
        action.action.type === "toggle-overlay",
    );
  }

  /**
   * The one function of a press, from a registered hotkey or the controller.
   * `heldModKeys` are the keys the player holds down, none for a controller.
   */
  private runAction(action: ShortcutAction["action"], heldModKeys?: string[]) {
    // These would type into the stream, or wait for a copy that cannot
    // come; without them the clipboard is not touched either.
    if (
      this.consoleStream &&
      (action.type === "paste-in-chat" ||
        action.type === "stash-search" ||
        (action.type === "copy-item" && action.target !== "price-check"))
    ) {
      return;
    }

    if (action.type === "toggle-overlay") {
      this.areaTracker.removeListeners();
      this.overlay.toggleActiveState();
    } else if (action.type === "paste-in-chat") {
      typeInChat(
        action.text,
        action.send,
        this.clipboard,
        this.gameInput,
        process.platform,
        UiohookKey[this.chatKey as UiohookKeyT],
      );
    } else if (action.type === "trigger-event") {
      this.server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::widget-action",
        payload: { target: action.target },
      });
    } else if (action.type === "stash-search") {
      stashSearch(action.text, this.clipboard, this.overlay, this.gameInput);
    } else if (action.type === "copy-item") {
      const pressPosition = screen.getCursorScreenPoint();

      const pressRead =
        action.target === "price-check"
          ? this.nextPressScreenRead.press(
              Date.now(),
              this.screenOcrEnabled,
              this.consoleStream,
            )
          : "clipboard";
      if (pressRead === "busy") return;
      if (pressRead === "screen") {
        // This press reads the screen only: no copy keys, no clipboard.
        this.sendOcrNotice(
          action.target,
          pressPosition,
          Boolean(action.focusOverlay),
          "reading",
        );
        void this.captureAndSendItemText(
          pressPosition,
          action.target,
          Boolean(action.focusOverlay),
        ).then((ok) => {
          this.nextPressScreenRead.screenRead(ok, Date.now());
        });
        return;
      }
      if (this.consoleStream) {
        // OCR is off, and a console has no item text to copy.
        this.sendOcrSuggestion(
          action.target,
          pressPosition,
          Boolean(action.focusOverlay),
        );
        return;
      }

      if (this.logKeys) {
        const modifiers = getItemCopyModifiers(
          this.itemCopyMode,
          this.gameConfig.showModsKey,
        );
        const copyChord = `${modifiers.join(" + ")} + C${
          this.itemCopyMode === "plain" ? " (plain copy)" : ""
        }`;
        this.logger.write(`debug [Shortcuts] Item copy chord: ${copyChord}`);
      }

      this.itemTextSource
        .readItemText(() => {
          pressKeysToCopyItemText(
            heldModKeys,
            this.gameConfig.showModsKey,
            this.itemCopyMode,
            this.gameInput,
            (key) => UiohookKey[key as UiohookKeyT],
            process.platform === "darwin",
          );
        })
        .then(
          (clipboard) => {
            this.nextPressScreenRead.clipboardRead(
              true,
              this.screenOcrEnabled,
              Date.now(),
            );
            this.areaTracker.removeListeners();
            this.server.sendEventTo("last-active", {
              name: "MAIN->CLIENT::item-text",
              payload: {
                target: action.target,
                clipboard,
                position: pressPosition,
                focusOverlay: Boolean(action.focusOverlay),
              },
            });
            if (action.focusOverlay && this.overlay.wasUsedRecently) {
              this.overlay.assertOverlayActive();
            }
          },
          () => {
            if (action.target !== "price-check") return;
            this.nextPressScreenRead.clipboardRead(
              false,
              this.screenOcrEnabled,
              Date.now(),
            );
            if (this.screenOcrEnabled) {
              this.sendOcrNotice(
                action.target,
                pressPosition,
                Boolean(action.focusOverlay),
                "press-again",
              );
            } else {
              void this.poeWindow
                .detectHostEnvironment(
                  this.screenOcrEnabled || process.platform !== "linux",
                )
                .then((hostEnvironment) => {
                  this.sendOcrSuggestion(
                    action.target,
                    pressPosition,
                    Boolean(action.focusOverlay),
                    hostEnvironment,
                  );
                })
                .catch(() => {
                  this.sendOcrSuggestion(
                    action.target,
                    pressPosition,
                    Boolean(action.focusOverlay),
                  );
                });
            }
          },
        )
        .catch((error: unknown) => {
          this.logger.write(
            `error [Shortcuts] Item hotkey failed: ${String(error)}`,
          );
        });
    } else if (
      action.type === "ocr-text" &&
      action.target === "heist-gems" &&
      // The renderer sends this hotkey only with OCR on; check again.
      this.screenOcrEnabled
    ) {
      const pressTime = Date.now();
      void this.captureAndRecognizeHeistGems(action.target, pressTime);
    }
  }

  private register() {
    for (const entry of this.actions) {
      const isOk = globalShortcut.register(
        shortcutToElectron(entry.shortcut),
        () => {
          if (this.logKeys) {
            this.logger.write(
              `debug [Shortcuts] Action type: ${entry.action.type}`,
            );
          }

          if (entry.keepModKeys) {
            const nonModKey = entry.shortcut
              .split(" + ")
              .filter((key) => !isModKey(key))[0];
            this.gameInput.keyToggle(
              UiohookKey[nonModKey as UiohookKeyT],
              "up",
            );
          } else {
            entry.shortcut
              .split(" + ")
              .reverse()
              .forEach((key) => {
                this.gameInput.keyToggle(UiohookKey[key as UiohookKeyT], "up");
              });
          }

          this.runAction(
            entry.action,
            entry.keepModKeys
              ? entry.shortcut.split(" + ").filter((key) => isModKey(key))
              : undefined,
          );
        },
      );

      if (!isOk) {
        this.logger.write(
          `error [Shortcuts] Failed to register a shortcut "${entry.shortcut}". It is already registered by another application.`,
        );
      }

      if (entry.action.type === "test-only") {
        globalShortcut.unregister(shortcutToElectron(entry.shortcut));
      }
    }
  }

  private async captureAndSendItemText(
    position: { x: number; y: number },
    target: string,
    focusOverlay: boolean,
    // read instead of the game window
    picture?: Picture,
  ): Promise<boolean> {
    try {
      const started = performance.now();
      const screenshot = picture ?? (await this.poeWindow.captureScreenshot());
      const captured = performance.now();
      // the code is looked for on the screen only; a pasted picture is read as text
      const codeText = picture
        ? undefined
        : await this.ocrWorker.readItemCode(screenshot);
      // any page can show a code: one with other text counts as none
      const itemText = codeText && isPoeItem(codeText) ? codeText : undefined;
      const read =
        itemText === undefined
          ? await this.recognizeItemText(screenshot, started, captured)
          : { clipboard: itemText, fromScreen: true };
      if (!read) {
        this.sendOcrFailure(target, position, focusOverlay, "no-text");
        return false;
      }
      if (itemText !== undefined) {
        this.logger.write(
          `info [Shortcuts] Screen read: capture ${Math.round(captured - started)} ms, item text from a QR code in ${Math.round(performance.now() - captured)} ms`,
        );
      }
      this.areaTracker.removeListeners();
      this.server.sendEventTo("last-active", {
        name: "MAIN->CLIENT::item-text",
        payload: {
          target,
          ...read,
          position,
          focusOverlay,
        },
      });
      if (focusOverlay && this.overlay.wasUsedRecently) {
        this.overlay.assertOverlayActive();
      }
      return true;
    } catch (error) {
      this.logger.write(
        `warn [Shortcuts] Experimental screen OCR fallback failed: ${String(error)}`,
      );
      this.sendOcrFailure(
        target,
        position,
        focusOverlay,
        picture && !(error instanceof OcrStartError)
          ? "picture-failed"
          : screenReadErrorKind(error),
      );
      return false;
    }
  }

  /** The text recognized in the capture; undefined when there is none. */
  private async recognizeItemText(
    screenshot: Screenshot | Picture,
    started: number,
    captured: number,
  ) {
    const isPicture = !screenshot.toPNG;
    const paragraphs = await this.ocrWorker.recognizeText(
      screenshot,
      this.screenOcrLanguage,
    );
    // the record is of screen reads only
    const kept = isPicture
      ? undefined
      : await this.ocrLog?.record(
          screenshot,
          paragraphs,
          this.screenOcrLanguage,
        );
    const recognition = `recognition ${Math.round(performance.now() - captured)} ms, ${paragraphs.length} lines`;
    this.logger.write(
      isPicture
        ? `info [Shortcuts] Picture read: ${recognition}`
        : `info [Shortcuts] Screen read: capture ${Math.round(captured - started)} ms, ${recognition}${kept ? `, saved in ${kept.screenshot}` : ""}`,
    );
    if (!paragraphs.length) return undefined;
    return {
      clipboard: paragraphs.join("\n"),
      ocrDraft: true,
      ...(kept ? { ocrLogId: kept.id } : {}),
    };
  }

  private sendOcrNotice(
    target: string,
    position: { x: number; y: number },
    focusOverlay: boolean,
    ocrNotice: "press-again" | "reading" | "reading-picture",
  ) {
    this.server.sendEventTo("last-active", {
      name: "MAIN->CLIENT::item-text",
      payload: { target, clipboard: "", ocrNotice, position, focusOverlay },
    });
  }

  private sendOcrFailure(
    target: string,
    position: { x: number; y: number },
    focusOverlay: boolean,
    ocrError: OcrErrorKind,
  ) {
    this.server.sendEventTo("last-active", {
      name: "MAIN->CLIENT::item-text",
      payload: {
        target,
        clipboard: "",
        ocrDraft: true,
        ocrError,
        position,
        focusOverlay,
      },
    });
  }

  private sendOcrSuggestion(
    target: string,
    position: { x: number; y: number },
    focusOverlay: boolean,
    hostEnvironment?: import("@ipc/HostEnvironment").HostEnvironment,
  ) {
    this.server.sendEventTo("last-active", {
      name: "MAIN->CLIENT::item-text",
      payload: {
        target,
        clipboard: "",
        ocrSuggestion: true,
        hostEnvironment,
        position,
        focusOverlay,
      },
    });
  }

  private unregister() {
    globalShortcut.unregisterAll();
  }
}

function screenReadErrorKind(error: unknown): OcrErrorKind {
  return error instanceof OcrStartError ? "reader-failed" : "capture-failed";
}

function isStashArea(
  mouse: UiohookWheelEvent,
  poeWindow: GameWindowPort,
): boolean {
  if (
    !poeWindow.bounds ||
    mouse.x > poeWindow.bounds.x + poeWindow.uiSidebarWidth
  )
    return false;

  return (
    mouse.y > poeWindow.bounds.y + (poeWindow.bounds.height * 154) / 1600 &&
    mouse.y < poeWindow.bounds.y + (poeWindow.bounds.height * 1192) / 1600
  );
}

function eventToString(e: {
  keycode: number;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}) {
  const { ctrlKey, shiftKey, altKey } = e;

  let code = UiohookToName[e.keycode];
  if (!code) return "not_supported_key";

  if (code === "Shift" || code === "Alt" || code === "Ctrl") return code;

  if (ctrlKey && shiftKey && altKey) code = `Ctrl + Shift + Alt + ${code}`;
  else if (shiftKey && altKey) code = `Shift + Alt + ${code}`;
  else if (ctrlKey && shiftKey) code = `Ctrl + Shift + ${code}`;
  else if (ctrlKey && altKey) code = `Ctrl + Alt + ${code}`;
  else if (altKey) code = `Alt + ${code}`;
  else if (ctrlKey) code = `Ctrl + ${code}`;
  else if (shiftKey) code = `Shift + ${code}`;

  return code;
}

function shortcutToElectron(shortcut: string) {
  return shortcut
    .split(" + ")
    .map((k) => KeyToElectron[k as keyof typeof KeyToElectron])
    .join("+");
}
