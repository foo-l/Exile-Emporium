import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const clipboard = {
  readText: vi.fn<() => Promise<string>>(),
  writeText: vi.fn<(text: string) => Promise<void>>(),
};

import { HostClipboard } from "../src/shortcuts/HostClipboard";

describe("HostClipboard with asynchronous Electron clipboard methods", () => {
  beforeEach(() => {
    clipboard.readText.mockReset();
    clipboard.writeText.mockReset();
    clipboard.writeText.mockResolvedValue();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("awaits clipboard reads while polling for copied item text", async () => {
    clipboard.readText
      .mockResolvedValueOnce("previous clipboard text")
      .mockResolvedValueOnce("Item Class: Ring\nRarity: Rare");

    const logger = { write: vi.fn() };
    const hostClipboard = new HostClipboard(logger as never, clipboard);
    hostClipboard.updateOptions(true, false);

    const firstRead = hostClipboard.readItemText();
    const concurrentRead = hostClipboard.readItemText();

    await expect(firstRead).resolves.toBe("Item Class: Ring\nRarity: Rare");
    await expect(concurrentRead).resolves.toBe(
      "Item Class: Ring\nRarity: Rare",
    );
    expect(clipboard.readText).toHaveBeenCalledTimes(2);
    expect(clipboard.writeText).toHaveBeenCalledWith("previous clipboard text");
  });

  it("waits for async writes before typing and restores the clipboard", async () => {
    clipboard.readText.mockResolvedValue("saved clipboard text");

    const logger = { write: vi.fn() };
    const hostClipboard = new HostClipboard(logger as never, clipboard);
    hostClipboard.updateOptions(true, false);

    hostClipboard.restoreShortly(async (host) => {
      await host.writeText("message to paste");
    });

    await vi.waitFor(() => {
      expect(clipboard.writeText).toHaveBeenCalledWith("message to paste");
    });
    await vi.waitFor(() => {
      expect(clipboard.writeText).toHaveBeenCalledWith("saved clipboard text");
    });
  });
});

describe("HostClipboard never returns a stale item", () => {
  const ITEM = "Item Class: Ring\nRarity: Rare";
  const realPlatform = process.platform;
  const logger = { write: vi.fn() };
  // What the system clipboard holds; the game "copies" by assigning to it.
  let text: string;

  function setPlatform(platform: NodeJS.Platform) {
    Object.defineProperty(process, "platform", { value: platform });
  }

  function createClipboard(restoreClipboard: boolean) {
    const hostClipboard = new HostClipboard(logger as never, clipboard);
    hostClipboard.updateOptions(restoreClipboard, false);
    return hostClipboard;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    setPlatform("darwin");
    text = "";
    logger.write.mockReset();
    clipboard.readText.mockReset().mockImplementation(async () => text);
    clipboard.writeText.mockReset().mockImplementation(async (value) => {
      text = value;
    });
  });

  afterEach(() => {
    setPlatform(realPlatform);
    vi.useRealTimers();
  });

  it("clears an item left from an earlier copy and times out instead of returning it", async () => {
    text = ITEM;
    const read = createClipboard(true).readItemText();
    const rejected = expect(read).rejects.toThrow(
      "Reading clipboard timed out",
    );

    await vi.advanceTimersByTimeAsync(0);
    expect(clipboard.writeText.mock.calls).toEqual([[""]]);
    expect(clipboard.readText).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(600);
    await rejected;
    expect(clipboard.writeText).not.toHaveBeenCalledWith(ITEM);
  });

  it.each([
    ["an item", ITEM],
    ["other text", "saved text"],
  ])(
    "on Linux, first writes a marker over %s and never accepts the marker",
    async (_, before) => {
      setPlatform("linux");
      vi.setSystemTime(1_700_000_000_000);
      text = before;
      const read = createClipboard(false).readItemText();
      const rejected = expect(read).rejects.toThrow(
        "Reading clipboard timed out",
      );

      await vi.advanceTimersByTimeAsync(600);
      await rejected;
      expect(clipboard.writeText.mock.calls).toEqual([
        ["__EE2_FORCE_EMPTY_1700000000000"],
      ]);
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
    text = "saved text";
    const read = createClipboard(false).readItemText();
    text = `${firstLine}Ring`;

    await vi.advanceTimersByTimeAsync(48);
    await expect(read).resolves.toBe(`${firstLine}Ring`);
  });

  it("rejects 'Item Class:' without the space after the colon", async () => {
    const read = createClipboard(false).readItemText();
    const rejected = expect(read).rejects.toThrow(
      "Reading clipboard timed out",
    );
    text = "Item Class:Ring";

    await vi.advanceTimersByTimeAsync(600);
    await rejected;
  });

  it.each([
    [true, 1],
    [false, 0],
  ])(
    "with restoreClipboard %s, writes the saved text back %i times after 500 ms with no item",
    async (restoreClipboard, restores) => {
      text = "saved text";
      const read = createClipboard(restoreClipboard).readItemText();
      const rejected = expect(read).rejects.toThrow(
        "Reading clipboard timed out",
      );

      await vi.advanceTimersByTimeAsync(500);
      expect(logger.write).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(100);
      await rejected;
      expect(logger.write).toHaveBeenCalledWith(
        expect.stringContaining("No item text found after 528ms"),
      );
      expect(
        clipboard.writeText.mock.calls.filter(
          ([value]) => value === "saved text",
        ),
      ).toHaveLength(restores);
    },
  );

  it("starts a fresh poll after readText throws during a poll", async () => {
    const hostClipboard = createClipboard(false);
    clipboard.readText
      .mockResolvedValueOnce("saved text")
      .mockRejectedValueOnce(new Error("clipboard busy"));
    const failed = hostClipboard.readItemText();
    const rejected = expect(failed).rejects.toThrow("clipboard busy");
    await vi.advanceTimersByTimeAsync(48);
    await rejected;

    const retry = hostClipboard.readItemText();
    expect(hostClipboard.isPolling).toBe(true);
    text = ITEM;
    await vi.advanceTimersByTimeAsync(48);
    await expect(retry).resolves.toBe(ITEM);
    expect(clipboard.readText).toHaveBeenCalledTimes(4);
  });

  it("drops game input while a restore is pending, even with restoreClipboard off", async () => {
    const hostClipboard = createClipboard(false);
    const first = vi.fn();
    const throttled = vi.fn();
    const later = vi.fn();

    hostClipboard.restoreShortly(first);
    await vi.advanceTimersByTimeAsync(0);
    hostClipboard.restoreShortly(throttled);
    await vi.advanceTimersByTimeAsync(120);
    hostClipboard.restoreShortly(later);
    await vi.advanceTimersByTimeAsync(0);

    expect(first).toHaveBeenCalledTimes(1);
    expect(throttled).not.toHaveBeenCalled();
    expect(later).toHaveBeenCalledTimes(1);
    expect(clipboard.writeText).not.toHaveBeenCalled();
  });
});
