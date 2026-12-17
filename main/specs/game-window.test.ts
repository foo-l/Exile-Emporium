import type { DesktopCapturerSource } from "electron";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Only the APIs GameWindow may use. Any other Electron capture or permission
// call (askForMediaAccess, a capture stream) is undefined here and fails the
// test.
vi.mock("electron", () => ({
  BrowserWindow: { getAllWindows: vi.fn() },
  desktopCapturer: { getSources: vi.fn() },
  systemPreferences: { getMediaAccessStatus: vi.fn() },
}));

// The one process probe GameWindow runs: is a GeForce NOW client running?
const geforceNow = vi.hoisted(() => ({ running: false }));
vi.mock("child_process", () => ({
  execFile: vi.fn(
    (_file: string, _args: string[], done: (error: Error | null) => void) => {
      done(geforceNow.running ? null : new Error("no such process"));
    },
  ),
}));

vi.mock("electron-overlay-window", async () => {
  const { EventEmitter } = await import("events");
  return {
    OverlayController: {
      events: new EventEmitter(),
      attachByTitle: vi.fn(),
      targetBounds: { x: 0, y: 0, width: 800, height: 600 },
    },
  };
});

vi.mock("../src/windowing/fullscreenBounds", () => ({
  keepFullscreenBounds: vi.fn(),
}));

import { execFile } from "child_process";
import { BrowserWindow, desktopCapturer, systemPreferences } from "electron";
import { OverlayController } from "electron-overlay-window";
import { GameWindow } from "../src/windowing/GameWindow";
import type { Screenshot } from "../src/platform/GameServices";

const WIN = { id: 1 } as unknown as BrowserWindow;
const DEFAULT_TITLE = "Path of Exile 2";
const GEFORCE_NOW_TITLE = "Path of Exile 2 on GeForce NOW";
const OPTIONS = { hasTitleBarOnMac: true };
// A zero thumbnail size lists window titles without capturing their contents.
const TITLES_ONLY = {
  types: ["window"],
  thumbnailSize: { width: 0, height: 0 },
};
const realPlatform = process.platform;
const getSources = vi.mocked(desktopCapturer.getSources);
const attachByTitle = vi.mocked(OverlayController.attachByTitle);

function setPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

let nextHandle = 100;
// A thumbnail one pixel tall, a pixel per character of `content`.
function source(name: string, content = name, isEmpty = false) {
  return {
    id: `window:${nextHandle++}:0`,
    name,
    thumbnail: {
      isEmpty: () => isEmpty,
      getSize: () => ({ width: content.length, height: 1 }),
      toBitmap: () => Buffer.from(content.repeat(4)),
      toPNG: () => Buffer.from(`png of ${content}`),
    },
  } as unknown as DesktopCapturerSource;
}

// The content of the source the capture came from.
const captured = (shot: Screenshot) =>
  Buffer.from(shot.data).subarray(0, shot.width).toString();

async function attached(title: string) {
  const game = new GameWindow();
  await game.attach(WIN, title, false);
  return game;
}

beforeEach(() => {
  setPlatform("win32");
  geforceNow.running = false;
  vi.stubEnv("XDG_SESSION_TYPE", "");
  vi.stubEnv("WAYLAND_DISPLAY", "");
  vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue("granted");
  vi.mocked(BrowserWindow.getAllWindows).mockReturnValue([]);
  getSources.mockResolvedValue([]);
  OverlayController.events.removeAllListeners();
});

afterEach(() => {
  setPlatform(realPlatform);
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("GameWindow detection never prompts for screen capture", () => {
  it.each(["not-determined", "denied"] as const)(
    "macOS with screen access %s lists no windows and attaches to the default title",
    async (status) => {
      setPlatform("darwin");
      vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue(status);
      const game = new GameWindow();

      await expect(game.attach(WIN, "", true)).resolves.toMatchObject({
        resolution: "permission-required",
      });
      await expect(game.detectHostEnvironment(true)).resolves.toEqual({
        platform: "macos",
      });
      expect(getSources).not.toHaveBeenCalled();
      expect(attachByTitle).toHaveBeenCalledWith(WIN, DEFAULT_TITLE, OPTIONS);
    },
  );

  it("host detection without enumeration lists no windows", async () => {
    await expect(
      new GameWindow().detectHostEnvironment(false),
    ).resolves.toEqual({ platform: "windows" });
    expect(getSources).not.toHaveBeenCalled();
  });

  it("host detection with enumeration reads window titles only", async () => {
    getSources.mockResolvedValue([source("GeForce NOW")]);
    await expect(new GameWindow().detectHostEnvironment(true)).resolves.toEqual(
      { platform: "windows", cloudProvider: "geforce-now" },
    );
    expect(getSources).toHaveBeenCalledWith(TITLES_ONLY);
  });

  it("Linux Wayland without window discovery lists no windows", async () => {
    setPlatform("linux");
    vi.stubEnv("XDG_SESSION_TYPE", "wayland");
    await expect(
      new GameWindow().attach(WIN, "", false),
    ).resolves.toMatchObject({ resolution: "unavailable" });
    expect(getSources).not.toHaveBeenCalled();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, DEFAULT_TITLE, OPTIONS);
  });

  it("Linux Wayland with discovery lists windows once and never polls", async () => {
    vi.useFakeTimers();
    setPlatform("linux");
    vi.stubEnv("WAYLAND_DISPLAY", "wayland-0");
    await expect(new GameWindow().attach(WIN, "", true)).resolves.toMatchObject(
      { resolution: "fallback" },
    );
    await vi.advanceTimersByTimeAsync(60_000);
    expect(getSources).toHaveBeenCalledOnce();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, DEFAULT_TITLE, OPTIONS);
  });

  it("a configured title attaches to it without listing windows", async () => {
    await expect(
      new GameWindow().attach(WIN, "Path of Exile 2", true),
    ).resolves.toMatchObject({
      title: "Path of Exile 2",
      resolution: "manual",
    });
    expect(getSources).not.toHaveBeenCalled();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, "Path of Exile 2", OPTIONS);
  });

  it("detects the game window once for concurrent and later attach calls", async () => {
    getSources.mockResolvedValue([
      source("Path of Exile 2"),
      source("Google Chrome"),
    ]);
    const game = new GameWindow();
    const [first, second] = await Promise.all([
      game.attach(WIN, "", true),
      game.attach(WIN, "", true),
    ]);
    await game.attach(WIN, "", true);

    expect(first).toEqual(second);
    expect(first).toMatchObject({
      title: "Path of Exile 2",
      gameVersion: "poe2",
      resolution: "detected",
    });
    expect(getSources).toHaveBeenCalledOnce();
    expect(getSources).toHaveBeenCalledWith(TITLES_ONLY);
    expect(attachByTitle).toHaveBeenCalledOnce();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, "Path of Exile 2", OPTIONS);
  });

  it("a failing window list resolves 'unavailable' and attaches to the default title", async () => {
    getSources.mockRejectedValue(new Error("no access"));
    await expect(new GameWindow().attach(WIN, "", true)).resolves.toMatchObject(
      { resolution: "unavailable" },
    );
    expect(attachByTitle).toHaveBeenCalledWith(WIN, DEFAULT_TITLE, OPTIONS);
  });

  it("with no game window, re-detects every 5 s and attaches once it appears", async () => {
    vi.useFakeTimers();
    const game = new GameWindow();
    const onTarget = vi.fn();
    game.on("target-change", onTarget);

    await expect(game.attach(WIN, "", true)).resolves.toMatchObject({
      resolution: "fallback",
    });
    expect(game.isTracking).toBe(false);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(getSources).toHaveBeenCalledOnce();
    getSources.mockResolvedValue([source("Path of Exile 2")]);
    await vi.advanceTimersByTimeAsync(1);

    expect(onTarget).toHaveBeenCalledOnce();
    expect(onTarget).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Path of Exile 2",
        resolution: "detected",
      }),
    );
    expect(attachByTitle).toHaveBeenCalledOnce();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, "Path of Exile 2", OPTIONS);
    expect(game.isTracking).toBe(true);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(getSources).toHaveBeenCalledTimes(2);
  });
});

describe("GameWindow on macOS without screen access finds GeForce NOW by its process", () => {
  beforeEach(() => {
    setPlatform("darwin");
    vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue(
      "not-determined",
    );
  });

  it("attaches to the GeForce NOW game window when the client is running", async () => {
    geforceNow.running = true;
    const game = new GameWindow();

    await expect(game.attach(WIN, "", true)).resolves.toMatchObject({
      title: GEFORCE_NOW_TITLE,
      cloudProvider: "geforce-now",
      resolution: "permission-required",
    });
    await expect(game.detectHostEnvironment(true)).resolves.toEqual({
      platform: "macos",
      cloudProvider: "geforce-now",
    });
    expect(execFile).toHaveBeenCalledWith(
      "/usr/bin/pgrep",
      ["-x", "GeForceNOW"],
      expect.any(Function),
    );
    expect(getSources).not.toHaveBeenCalled();
    expect(attachByTitle).toHaveBeenCalledWith(WIN, GEFORCE_NOW_TITLE, OPTIONS);
  });

  it("asks for a restart when the client starts later and the overlay never attached", async () => {
    vi.useFakeTimers();
    const game = new GameWindow();
    const onRestart = vi.fn();
    game.on("restart-needed", onRestart);

    await game.attach(WIN, "", true);
    expect(attachByTitle).toHaveBeenCalledWith(WIN, DEFAULT_TITLE, OPTIONS);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(onRestart).not.toHaveBeenCalled();
    geforceNow.running = true;
    await vi.advanceTimersByTimeAsync(5_000);

    expect(onRestart).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(onRestart).toHaveBeenCalledOnce();
  });

  it("asks for no restart once the overlay has attached to the game's own window", async () => {
    vi.useFakeTimers();
    const game = new GameWindow();
    const onRestart = vi.fn();
    game.on("restart-needed", onRestart);

    await game.attach(WIN, "", true);
    OverlayController.events.emit("attach", { hasAccess: true });
    geforceNow.running = true;
    await vi.advanceTimersByTimeAsync(30_000);

    expect(onRestart).not.toHaveBeenCalled();
  });

  it("runs no process probe with a configured title, with screen access, or on another system", async () => {
    geforceNow.running = true;
    await new GameWindow().attach(WIN, "My Game", true);
    vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue(
      "granted",
    );
    await new GameWindow().attach(WIN, "", true);
    setPlatform("win32");
    vi.mocked(systemPreferences.getMediaAccessStatus).mockReturnValue("denied");
    await new GameWindow().attach(WIN, "", true);

    expect(execFile).not.toHaveBeenCalled();
  });
});

describe("GameWindow never picks the app's own windows", () => {
  // desktopCapturer ends the id of a window of this process with :1,
  // getMediaSourceId with :0; the native window id in the middle is the same.
  const overlay = {
    getMediaSourceId: () => "window:42:0",
  } as unknown as BrowserWindow;
  const own = (name: string) => ({
    ...source(name, "overlay"),
    id: "window:42:1",
  });

  beforeEach(() => {
    vi.mocked(BrowserWindow.getAllWindows).mockReturnValue([overlay]);
  });

  it("OCR with the manual title 'Exile' reads the game, not the overlay named after the app", async () => {
    const game = await attached("Exile");
    getSources.mockResolvedValue([
      own("Exile Emporium"),
      source("Path of Exile 2", "game"),
    ]);
    expect(captured(await game.captureScreenshot())).toBe("game");
  });

  it("detection does not count an own window titled like the game", async () => {
    getSources.mockResolvedValue([
      own("Path of Exile 2"),
      source("Path of Exile 2"),
    ]);
    await expect(new GameWindow().attach(WIN, "", true)).resolves.toMatchObject(
      { title: "Path of Exile 2", resolution: "detected" },
    );
  });

  it("host detection does not read own window titles", async () => {
    getSources.mockResolvedValue([own("GeForce NOW")]);
    await expect(new GameWindow().detectHostEnvironment(true)).resolves.toEqual(
      { platform: "windows" },
    );
  });
});

describe("GameWindow.captureScreenshot", () => {
  it("returns the window whose title contains the configured title, sized to the game", async () => {
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([
      source("Google Chrome"),
      source("Path of Exile 2", "game"),
    ]);
    expect(captured(await game.captureScreenshot())).toBe("game");
    expect(getSources).toHaveBeenCalledWith({
      types: ["window"],
      thumbnailSize: { width: 800, height: 600 },
    });
  });

  it("returns the pixels with their size, and a PNG only when asked", async () => {
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([source("Path of Exile 2", "game")]);
    const shot = await game.captureScreenshot();

    expect(shot).toMatchObject({ width: 4, height: 1 });
    expect(shot.data).toHaveLength(16);
    expect(Buffer.from(shot.toPNG()).toString()).toBe("png of game");
  });

  it("throws when the pixels do not fill the size of the capture", async () => {
    const game = await attached("Path of Exile 2");
    const window = source("Path of Exile 2", "game");
    window.thumbnail.getSize = () => ({ width: 8, height: 2 });
    getSources.mockResolvedValue([window]);
    await expect(game.captureScreenshot()).rejects.toThrow(
      "The capture has 16 bytes, not 8x2 pixels",
    );
  });

  it("throws on Windows when no window matches", async () => {
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([source("Google Chrome")]);
    await expect(game.captureScreenshot()).rejects.toThrow(
      "Could not capture the configured game window",
    );
  });

  it("uses the only window on Linux when none matches", async () => {
    setPlatform("linux");
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([source("Portal selection", "picked")]);
    expect(captured(await game.captureScreenshot())).toBe("picked");
  });

  it("throws when the matching window has an empty thumbnail", async () => {
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([source("Path of Exile 2", "", true)]);
    await expect(game.captureScreenshot()).rejects.toThrow(
      "Could not capture the configured game window",
    );
  });

  it("returns the game, not a browser tab named after it", async () => {
    const game = await attached("Path of Exile 2");
    getSources.mockResolvedValue([
      source("Path of Exile 2 - Trade - Google Chrome", "chrome"),
      source("Path of Exile 2", "game"),
    ]);
    expect(captured(await game.captureScreenshot())).toBe("game");
  });
});

describe("GameWindow overlay events", () => {
  it("follows focus and blur, emitting active-change once per change", async () => {
    const game = await attached("Path of Exile 2");
    const onActive = vi.fn();
    game.on("active-change", onActive);

    OverlayController.events.emit("focus");
    OverlayController.events.emit("focus");
    OverlayController.events.emit("blur");

    expect(onActive.mock.calls).toEqual([[true], [false]]);
    expect(game.isActive).toBe(false);
  });

  it("passes hasAccess from attach events and scales the sidebar to the game height", () => {
    const game = new GameWindow();
    const onAttach = vi.fn();
    game.onAttach(onAttach);
    OverlayController.events.emit("attach", { hasAccess: false });

    expect(onAttach).toHaveBeenCalledWith(false, "unknown");
    expect(game.uiSidebarWidth).toBe(370);
  });

  it("tells the attach callback which game the window belongs to", async () => {
    getSources.mockResolvedValue([source("Path of Exile")]);
    const game = await attached("");
    const onAttach = vi.fn();
    game.onAttach(onAttach);
    OverlayController.events.emit("attach", { hasAccess: true });

    expect(onAttach).toHaveBeenCalledWith(true, "poe1");
  });
});
