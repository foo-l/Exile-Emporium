import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UpdateInfo } from "../../ipc/types";
import type { ServerEvents } from "../src/server";

vi.mock("electron-updater", async () => {
  const { EventEmitter } = await import("node:events");
  class FakeUpdater extends EventEmitter {
    autoDownload = true;
    quitAndInstall = vi.fn();
    // Like electron-updater: a found update starts a download when autoDownload is on.
    // On macOS that download fails, because the release has no zip for MacUpdater.
    checkForUpdates = vi.fn(async () => {
      this.emit("checking-for-update");
      this.emit("update-available", { version: "9.9.9" });
      if (this.autoDownload && process.platform === "darwin") {
        this.emit("error", new Error("ZIP file not provided"));
      }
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
  const updater = new AppUpdater(server);
  const states = () =>
    sendEventTo.mock.calls.map(([, event]) => event.payload as UpdateInfo);
  return { updater, states };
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

  it("on macOS, shows a found update as a manual download, not an error", () => {
    setPlatform("darwin");
    const { updater, states } = createUpdater();
    expect(autoUpdater.autoDownload).toBe(false);
    expect(updater.noAutoUpdatesReason).toBe("not-supported");

    updater.checkAtStartup();

    expect(states()).toEqual([
      { state: "checking-for-update" },
      {
        state: "update-available",
        version: "9.9.9",
        noDownloadReason: "not-supported",
      },
    ]);
  });

  it.each(["win32", "linux"] as const)(
    "on %s, downloads a found update",
    (platform) => {
      setPlatform(platform);
      const { updater } = createUpdater();
      expect(autoUpdater.autoDownload).toBe(true);
      expect(updater.noAutoUpdatesReason).toBeNull();
    },
  );

  it("does not download for the Windows portable build", () => {
    setPlatform("win32");
    vi.stubEnv("PORTABLE_EXECUTABLE_DIR", "C:\\EE2");
    const { updater } = createUpdater();
    expect(autoUpdater.autoDownload).toBe(false);
    expect(updater.noAutoUpdatesReason).toBe("not-supported");
  });

  it("does not download when started with --no-updates", () => {
    setPlatform("linux");
    process.argv = [...realArgv, "--no-updates"];
    const { updater } = createUpdater();
    expect(autoUpdater.autoDownload).toBe(false);
    expect(updater.noAutoUpdatesReason).toBe("disabled-by-flag");
  });
});
