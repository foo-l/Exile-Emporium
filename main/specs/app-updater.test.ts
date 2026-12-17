import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UpdateInfo } from "@ipc/types";
import type { Logger } from "../src/RemoteLogger";
import type { ServerEvents } from "../src/server";

vi.mock("electron-updater", async () => {
  const { EventEmitter } = await import("node:events");
  class FakeUpdater extends EventEmitter {
    autoDownload = true;
    quitAndInstall = vi.fn();
    checkForUpdates = vi.fn(async () => {
      this.emit("checking-for-update");
      this.emit("update-available", { version: "9.9.9" });
    });
  }
  return { autoUpdater: new FakeUpdater() };
});

import { autoUpdater } from "electron-updater";
import { AppUpdater } from "../src/AppUpdater";

const realPlatform = process.platform;
const realArgv = process.argv;

function setPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

// Builds an AppUpdater on a fake server and returns every state it broadcast.
function createUpdater() {
  const sendEventTo = vi.fn<ServerEvents["sendEventTo"]>();
  const server: ServerEvents = { onEventAnyClient: vi.fn(), sendEventTo };
  const logger = { write: vi.fn() };
  const updater = new AppUpdater(server, logger as unknown as Logger);
  const states = () =>
    sendEventTo.mock.calls.map(([, event]) => event.payload as UpdateInfo);
  return { updater, states, logger };
}

describe("AppUpdater", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    autoUpdater.removeAllListeners();
    autoUpdater.autoDownload = true;
    vi.stubEnv("PORTABLE_EXECUTABLE_DIR", "");
  });

  afterEach(() => {
    setPlatform(realPlatform);
    process.argv = realArgv;
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it.each(["darwin", "win32", "linux"] as const)(
    "on %s, keeps auto-download on",
    (platform) => {
      setPlatform(platform);
      const { updater, states } = createUpdater();
      expect(autoUpdater.autoDownload).toBe(true);
      expect(updater.noAutoUpdatesReason).toBeNull();

      updater.checkAtStartup();

      expect(states()).toEqual([
        { state: "checking-for-update" },
        { state: "update-available", version: "9.9.9", noDownloadReason: null },
      ]);
    },
  );

  it("writes why a check or a download failed to the log", () => {
    const { states, logger } = createUpdater();
    autoUpdater.emit("error", new Error("net::ERR_TIMED_OUT"));
    expect(states()).toEqual([
      { state: "error", checkedAt: expect.any(Number) },
    ]);
    expect(logger.write).toHaveBeenCalledWith(
      "warn [AppUpdater] net::ERR_TIMED_OUT",
    );
  });

  it("does not download for the Windows portable build", () => {
    setPlatform("win32");
    vi.stubEnv("PORTABLE_EXECUTABLE_DIR", "C:\\EE2");
    const { updater } = createUpdater();
    expect(autoUpdater.autoDownload).toBe(false);
    expect(updater.noAutoUpdatesReason).toBe("not-supported");
  });

  it("does not download when started with --no-updates", () => {
    setPlatform("darwin");
    process.argv = [...realArgv, "--no-updates"];
    const { updater } = createUpdater();
    expect(autoUpdater.autoDownload).toBe(false);
    expect(updater.noAutoUpdatesReason).toBe("disabled-by-flag");
  });
});
