import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../main/node_modules/uiohook-napi", () => ({
  uIOhook: {},
  UiohookKey: {
    Enter: 1,
    Ctrl: 2,
    Meta: 3,
    V: 4,
    A: 5,
    Home: 6,
    Delete: 7,
    ArrowUp: 8,
    Escape: 9,
    F: 10,
  },
}));

import { typeInChat } from "../../main/src/shortcuts/text-box";

const ENTER = 1;
const CTRL = 2;
const V = 4;
const A = 5;
const ARROW_UP = 8;
const ESCAPE = 9;
const CHAT_KEY = 42;

function setup() {
  const taps: number[] = [];
  const chords: number[][] = [];
  const input = {
    keyTap: (key: number, modifiers: number[] = []) => {
      taps.push(key);
      chords.push([...modifiers, key]);
    },
    keyToggle: vi.fn(),
  };
  const clipboard = {
    restoreShortly: (cb: (c: unknown) => Promise<void>) =>
      void cb({ writeText: async () => {} }),
  };
  return { taps, chords, input, clipboard: clipboard as never };
}

describe("typeInChat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("pastes immediately and restores the last chat on Windows", async () => {
    const { taps, input, clipboard } = setup();
    typeInChat("/hideout", true, clipboard, input, "win32");
    await vi.advanceTimersByTimeAsync(0);
    expect(taps).toEqual([ENTER, V, ENTER, ENTER, ARROW_UP, ARROW_UP, ESCAPE]);
  });

  it("waits for chat focus on Linux before pasting", async () => {
    const { taps, input, clipboard } = setup();
    typeInChat("hello", true, clipboard, input, "linux");
    await vi.advanceTimersByTimeAsync(149);
    expect(taps).toEqual([ENTER]);
    await vi.advanceTimersByTimeAsync(1);
    expect(taps).toEqual([
      ENTER,
      A,
      V,
      ENTER,
      ENTER,
      ARROW_UP,
      ARROW_UP,
      ESCAPE,
    ]);
  });

  it("does not reopen chat after a command on Linux", async () => {
    const { taps, input, clipboard } = setup();
    typeInChat("/hideout", true, clipboard, input, "linux");
    await vi.advanceTimersByTimeAsync(150);
    expect(taps).toEqual([ENTER, V, ENTER]);
  });

  it("opens chat with the configured key and still sends with Enter", async () => {
    const { taps, input, clipboard } = setup();
    typeInChat("/hideout", true, clipboard, input, "win32", CHAT_KEY);
    await vi.advanceTimersByTimeAsync(0);
    expect(taps).toEqual([
      CHAT_KEY,
      V,
      ENTER,
      CHAT_KEY,
      ARROW_UP,
      ARROW_UP,
      ESCAPE,
    ]);
  });

  it("opens the reply to the last whisper with the configured key", async () => {
    const { chords, input, clipboard } = setup();
    typeInChat("@last ty", true, clipboard, input, "win32", CHAT_KEY);
    await vi.advanceTimersByTimeAsync(0);
    expect(chords.slice(0, 3)).toEqual([[CTRL, CHAT_KEY], [CTRL, V], [ENTER]]);
  });
});
