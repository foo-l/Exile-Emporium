import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLIPBOARD_READ_DELAY } from "../../ipc/ClipboardReadDelay";
import { HostClipboard } from "../src/shortcuts/HostClipboard";

const ITEM = "Item Class: Ring\nRarity: Rare";
const DELAY = CLIPBOARD_READ_DELAY.default;
const NO_ITEM = "No item text in the clipboard";
const realPlatform = process.platform;
const logger = { write: vi.fn() };
// What the system clipboard holds. Like Electron's, a write lands only when its promise resolves.
let text: string;
const clipboard = {
  readText: vi.fn(async () => text),
  writeText: vi.fn(async (value: string) => {
    await Promise.resolve();
    text = value;
  }),
};
// The game copies the hovered item when it gets the copy keys.
const pressCopyKeys = vi.fn(() => {
  text = ITEM;
});
const pressCopyKeysOverNothing = () => {};

function setPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

function createClipboard() {
  return new HostClipboard(logger as never, clipboard);
}

beforeEach(() => {
  vi.useFakeTimers();
  setPlatform("darwin");
  text = "saved text";
  logger.write.mockReset();
  clipboard.readText.mockClear();
  clipboard.writeText.mockClear();
  pressCopyKeys.mockClear();
});

afterEach(() => {
  setPlatform(realPlatform);
  vi.useRealTimers();
});

describe("HostClipboard reads the clipboard once per item press", () => {
  it("empties the clipboard, presses the copy keys, waits the read delay and reads once", async () => {
    const read = createClipboard().readItemText(pressCopyKeys);

    await vi.advanceTimersByTimeAsync(0);
    expect(clipboard.writeText.mock.calls).toEqual([[""]]);
    expect(pressCopyKeys).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(DELAY - 1);
    expect(clipboard.readText).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await expect(read).resolves.toBe(ITEM);
    expect(clipboard.readText).toHaveBeenCalledTimes(1);
    expect(clipboard.writeText).toHaveBeenCalledTimes(1);
  });

  it("presses the copy keys only after the empty text has landed", async () => {
    const read = createClipboard().readItemText(pressCopyKeys);
    await vi.advanceTimersByTimeAsync(DELAY);

    // Pressing before the write lands would let the write erase the copied item.
    await expect(read).resolves.toBe(ITEM);
  });

  it("with no item after the delay, reads once, logs and fails, even if an item arrives later", async () => {
    const read = createClipboard().readItemText(pressCopyKeysOverNothing);
    const rejected = expect(read).rejects.toThrow(NO_ITEM);

    await vi.advanceTimersByTimeAsync(DELAY);
    await rejected;
    text = ITEM;
    await vi.advanceTimersByTimeAsync(1000);

    expect(clipboard.readText).toHaveBeenCalledTimes(1);
    expect(logger.write).toHaveBeenCalledExactlyOnceWith(
      `warn [ClipboardPoller] No item text found ${DELAY} ms after the copy keys (clipboard length: 0).`,
    );
  });

  it("never returns an item left from an earlier copy and never writes it back", async () => {
    text = ITEM;
    const read = createClipboard().readItemText(pressCopyKeysOverNothing);
    const rejected = expect(read).rejects.toThrow(NO_ITEM);

    await vi.advanceTimersByTimeAsync(DELAY);
    await rejected;
    expect(clipboard.readText).toHaveBeenCalledTimes(1);
    expect(clipboard.writeText.mock.calls).toEqual([[""]]);
  });

  it("a second press during the delay shares the first read and sends no copy keys", async () => {
    const hostClipboard = createClipboard();
    const first = hostClipboard.readItemText(pressCopyKeys);
    const second = hostClipboard.readItemText(pressCopyKeys);

    await vi.advanceTimersByTimeAsync(DELAY);
    await expect(first).resolves.toBe(ITEM);
    await expect(second).resolves.toBe(ITEM);
    expect(pressCopyKeys).toHaveBeenCalledTimes(1);
    expect(clipboard.readText).toHaveBeenCalledTimes(1);
  });

  it.each([
    [10, CLIPBOARD_READ_DELAY.min],
    [300, 300],
    [5000, CLIPBOARD_READ_DELAY.max],
    [Number.NaN, DELAY],
  ])(
    "updateDelay(%s) reads %i ms after the copy keys",
    async (delay, after) => {
      const hostClipboard = createClipboard();
      hostClipboard.updateDelay(delay);
      const read = hostClipboard.readItemText(pressCopyKeys);

      await vi.advanceTimersByTimeAsync(after - 1);
      expect(clipboard.readText).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await expect(read).resolves.toBe(ITEM);
    },
  );

  it.each([
    ["an item", ITEM],
    ["other text", "saved text"],
  ])(
    "on Linux, writes a marker over %s and never accepts the marker",
    async (_, before) => {
      setPlatform("linux");
      vi.setSystemTime(1_700_000_000_000);
      text = before;
      const read = createClipboard().readItemText(pressCopyKeysOverNothing);
      const rejected = expect(read).rejects.toThrow(NO_ITEM);

      await vi.advanceTimersByTimeAsync(DELAY);
      await rejected;
      expect(clipboard.writeText.mock.calls).toEqual([
        ["__EE2_FORCE_EMPTY_1700000000000"],
      ]);
      expect(clipboard.readText).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["ru", "Класс предмета: "],
    ["fr", "Classe d'objet: "],
    ["de", "Gegenstandsklasse: "],
    ["pt", "Classe do Item: "],
    ["es", "Clase de objeto: "],
    ["th", "ชนิดไอเทม: "],
    ["ko", "아이템 종류: "],
    ["cmn-Hant", "物品種類: "],
    ["cmn-Hans", "物品类别: "],
    ["ja", "アイテムクラス: "],
  ])("accepts an item copied from the %s client", async (_, firstLine) => {
    const read = createClipboard().readItemText(() => {
      text = `${firstLine}Ring`;
    });

    await vi.advanceTimersByTimeAsync(DELAY);
    await expect(read).resolves.toBe(`${firstLine}Ring`);
  });

  it("rejects 'Item Class:' without the space after the colon", async () => {
    const read = createClipboard().readItemText(() => {
      text = "Item Class:Ring";
    });
    const rejected = expect(read).rejects.toThrow(NO_ITEM);

    await vi.advanceTimersByTimeAsync(DELAY);
    await rejected;
  });

  it("logs the item length only with logKeys on", async () => {
    const hostClipboard = createClipboard();
    hostClipboard.updateOptions(true);
    const read = hostClipboard.readItemText(pressCopyKeys);

    await vi.advanceTimersByTimeAsync(DELAY);
    await read;
    expect(logger.write).toHaveBeenCalledExactlyOnceWith(
      `debug [ClipboardPoller] Received item text (${ITEM.length} characters).`,
    );
  });

  it("starts a fresh read on the next press after readText throws", async () => {
    const hostClipboard = createClipboard();
    clipboard.readText.mockRejectedValueOnce(new Error("clipboard busy"));
    const failed = hostClipboard.readItemText(pressCopyKeys);
    const rejected = expect(failed).rejects.toThrow("clipboard busy");
    await vi.advanceTimersByTimeAsync(DELAY);
    await rejected;

    const retry = hostClipboard.readItemText(pressCopyKeys);
    await vi.advanceTimersByTimeAsync(DELAY);
    await expect(retry).resolves.toBe(ITEM);
    expect(clipboard.readText).toHaveBeenCalledTimes(2);
  });
});

describe("HostClipboard.throttleClipboardInput", () => {
  it("lets the input await its clipboard write and never reads the clipboard", async () => {
    const typed = vi.fn();
    createClipboard().throttleClipboardInput(async (host) => {
      await host.writeText("message to paste");
      typed(text);
    });

    await vi.advanceTimersByTimeAsync(1000);
    expect(typed).toHaveBeenCalledExactlyOnceWith("message to paste");
    expect(clipboard.writeText.mock.calls).toEqual([["message to paste"]]);
    expect(clipboard.readText).not.toHaveBeenCalled();
  });

  it("drops game input for 120 ms after the last input ran", async () => {
    const hostClipboard = createClipboard();
    const first = vi.fn();
    const throttled = vi.fn();
    const later = vi.fn();

    hostClipboard.throttleClipboardInput(first);
    await vi.advanceTimersByTimeAsync(0);
    hostClipboard.throttleClipboardInput(throttled);
    await vi.advanceTimersByTimeAsync(120);
    hostClipboard.throttleClipboardInput(later);
    await vi.advanceTimersByTimeAsync(0);

    expect(first).toHaveBeenCalledTimes(1);
    expect(throttled).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledTimes(1);
    expect(clipboard.readText).not.toHaveBeenCalled();
  });

  it("logs a failed input and accepts input again 120 ms later", async () => {
    const hostClipboard = createClipboard();
    const later = vi.fn();

    hostClipboard.throttleClipboardInput(async () => {
      throw new Error("busy");
    });
    await vi.advanceTimersByTimeAsync(120);
    hostClipboard.throttleClipboardInput(later);
    await vi.advanceTimersByTimeAsync(0);

    expect(logger.write).toHaveBeenCalledExactlyOnceWith(
      "warn [ClipboardPoller] Could not prepare clipboard text for game input.",
    );
    expect(later).toHaveBeenCalledTimes(1);
  });
});
