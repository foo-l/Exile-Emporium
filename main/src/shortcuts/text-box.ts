import { uIOhook, UiohookKey as Key } from "uiohook-napi";
import process from "process";
import type { HostClipboard } from "./HostClipboard";
import type { OverlayWindow } from "../windowing/OverlayWindow";
import type { GameInputPort } from "../platform/GameServices";

const PLACEHOLDER_LAST = "@last";
const AUTO_CLEAR = [
  "#", // Global
  "%", // Party
  "@", // Whisper
  "$", // Trade
  "&", // Guild
  "/", // Command
];

// Proton focuses the chat box late; keys sent right after Enter reach the game.
const LINUX_CHAT_FOCUS_DELAY = 150;

export function typeInChat(
  text: string,
  send: boolean,
  clipboard: HostClipboard,
  input: GameInputPort = uIOhook,
  platform: string = process.platform,
  chatKey: number = Key.Enter,
) {
  clipboard.throttleClipboardInput(async (clipboard) => {
    const modifiers = platform === "darwin" ? [Key.Meta] : [Key.Ctrl];
    const chatFocused = async () => {
      if (platform !== "linux") return;
      await new Promise((resolve) =>
        setTimeout(resolve, LINUX_CHAT_FOCUS_DELAY),
      );
    };

    if (text.startsWith(PLACEHOLDER_LAST)) {
      text = text.slice(`${PLACEHOLDER_LAST} `.length);
      await clipboard.writeText(text);
      input.keyTap(chatKey, modifiers);
      await chatFocused();
    } else if (text.endsWith(PLACEHOLDER_LAST)) {
      text = text.slice(0, -PLACEHOLDER_LAST.length);
      await clipboard.writeText(text);
      input.keyTap(chatKey, modifiers);
      await chatFocused();
      input.keyTap(Key.Home);
      // press twice to focus input when using controller
      input.keyTap(Key.Home);
      input.keyTap(Key.Delete);
    } else {
      await clipboard.writeText(text);
      input.keyTap(chatKey);
      await chatFocused();
      if (!AUTO_CLEAR.includes(text[0])) {
        input.keyTap(Key.A, modifiers);
      }
    }

    input.keyTap(Key.V, modifiers);

    if (send) {
      input.keyTap(Key.Enter);
      // A command can change zone; reopening chat then types into the loading game.
      if (platform === "linux" && text.startsWith("/")) return;
      // restore the last chat
      input.keyTap(chatKey);
      input.keyTap(Key.ArrowUp);
      input.keyTap(Key.ArrowUp);
      input.keyTap(Key.Escape);
    }
  });
}

export function stashSearch(
  text: string,
  clipboard: HostClipboard,
  overlay: OverlayWindow,
  input: GameInputPort = uIOhook,
) {
  clipboard.throttleClipboardInput(async (clipboard) => {
    overlay.assertGameActive();
    await clipboard.writeText(text);
    input.keyTap(Key.F, [Key.Ctrl]);

    input.keyTap(Key.V, [process.platform === "darwin" ? Key.Meta : Key.Ctrl]);
    input.keyTap(Key.Enter);
  });
}
