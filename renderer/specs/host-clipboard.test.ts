import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const clipboard = {
  readText: vi.fn<() => Promise<string>>(),
  writeText: vi.fn<(text: string) => Promise<void>>(),
};

import { HostClipboard } from "../../main/src/shortcuts/HostClipboard";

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

    await expect(firstRead).resolves.toBe(
      "Item Class: Ring\nRarity: Rare",
    );
    await expect(concurrentRead).resolves.toBe("Item Class: Ring\nRarity: Rare");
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
