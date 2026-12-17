import { execFile } from "child_process";
import { BrowserWindow, desktopCapturer, systemPreferences } from "electron";
import { EventEmitter } from "events";
import { OverlayController, AttachEvent } from "electron-overlay-window";
import type { GameWindowPort, Screenshot } from "../platform/GameServices";
import { keepFullscreenBounds } from "./fullscreenBounds";
import {
  detectHostEnvironmentFromSources,
  resolveGameWindowTarget,
} from "@ipc/HostEnvironment";
import type { GameVersion, GameWindowTarget } from "@ipc/HostEnvironment";
import { pollFor } from "@ipc/waitUntil";

const REDETECT_INTERVAL_MS = 5_000;

// A source id is window:<native id>:<n>; n is 1 for this process in
// desktopCapturer and 0 in getMediaSourceId, so compare the native ids.
function nativeWindowId(mediaSourceId: string) {
  return mediaSourceId.split(":")[1];
}

// The windows desktopCapturer lists, without this app's own: with a manual
// title such as "Exile" the overlay would otherwise match the game.
async function listOtherWindows(thumbnailSize: {
  width: number;
  height: number;
}) {
  const own = new Set(
    BrowserWindow.getAllWindows().map((window) =>
      nativeWindowId(window.getMediaSourceId()),
    ),
  );
  const sources = await desktopCapturer.getSources({
    types: ["window"],
    thumbnailSize,
  });
  return sources.filter((source) => !own.has(nativeWindowId(source.id)));
}

// Asks only whether a process with this exact name exists: no permission, no
// prompt, and nothing else about other programs is read.
async function isGeforceNowClientRunning() {
  return await new Promise<boolean>((resolve) => {
    execFile("/usr/bin/pgrep", ["-x", "GeForceNOW"], (error) => {
      resolve(!error);
    });
  });
}

function isLinuxWayland() {
  return (
    process.platform === "linux" &&
    (process.env.XDG_SESSION_TYPE?.toLowerCase() === "wayland" ||
      Boolean(process.env.WAYLAND_DISPLAY))
  );
}

export class GameWindow extends EventEmitter implements GameWindowPort {
  private _isActive = false;
  private _isTracking = false;
  private windowTitle = "";
  private targetResolution?: GameWindowTarget;
  private trackingPromise?: Promise<GameWindowTarget>;

  get bounds() {
    return OverlayController.targetBounds;
  }

  get isActive() {
    return this._isActive;
  }

  set isActive(active: boolean) {
    if (this.isActive !== active) {
      this._isActive = active;
      this.emit("active-change", this._isActive);
    }
  }

  /** False while no game window was found and detection is still running. */
  get isTracking() {
    return this._isTracking;
  }

  get uiSidebarWidth() {
    // sidebar is 370px at 800x600
    const ratio = 370 / 600;
    return Math.round(this.bounds.height * ratio);
  }

  async attach(
    window: BrowserWindow | undefined,
    title: string,
    allowWindowDiscovery: boolean,
  ): Promise<GameWindowTarget> {
    if (this.targetResolution) return this.targetResolution;
    if (this.trackingPromise) return await this.trackingPromise;

    this.trackingPromise = this.attachToTarget(
      window,
      title,
      allowWindowDiscovery,
    );
    try {
      return await this.trackingPromise;
    } finally {
      this.trackingPromise = undefined;
    }
  }

  private async attachToTarget(
    window: BrowserWindow | undefined,
    configuredTitle: string,
    allowWindowDiscovery: boolean,
  ): Promise<GameWindowTarget> {
    const target = await this.resolveTarget(
      configuredTitle,
      allowWindowDiscovery,
    );
    this.targetResolution = target;
    this.windowTitle = target.title;

    // The overlay library attaches to one exact title per process, so a guessed
    // title would miss a window that opens later under another name.
    // On Wayland every enumeration opens the portal picker: no polling there.
    if (target.resolution === "fallback" && !isLinuxWayland()) {
      void pollFor(async () => {
        const found = await this.resolveTarget("", allowWindowDiscovery);
        return found.resolution === "fallback" ? undefined : found;
      }, REDETECT_INTERVAL_MS).then((found) => {
        this.targetResolution = found;
        this.track(window, found.title);
        this.emit("target-change", found);
      });
    } else {
      this.track(window, target.title);
      if (
        target.resolution === "permission-required" &&
        !target.cloudProvider
      ) {
        this.watchForGeforceNow();
      }
    }
    return target;
  }

  // The overlay library keeps the one title it was started with, so a GeForce
  // NOW client that starts after the app needs a restart of the app.
  // shortcut: a client left open beside the game's own macOS window also
  // restarts the app while that window has not been focused yet; drop this
  // once the library can match more than one title.
  private watchForGeforceNow() {
    let attached = false;
    OverlayController.events.once("attach", () => {
      attached = true;
    });
    void pollFor(
      async () =>
        attached || (await isGeforceNowClientRunning()) ? true : undefined,
      REDETECT_INTERVAL_MS,
    ).then(() => {
      if (!attached) this.emit("restart-needed");
    });
  }

  private async resolveTarget(
    configuredTitle: string,
    allowWindowDiscovery: boolean,
  ): Promise<GameWindowTarget> {
    const detection = await this.getWindowTitlesForDetection(
      configuredTitle,
      allowWindowDiscovery,
    );
    return resolveGameWindowTarget(
      configuredTitle,
      detection.sourceTitles,
      detection.status,
      detection.geforceNowRunning,
    );
  }

  private track(window: BrowserWindow | undefined, title: string) {
    if (this._isTracking) return;
    this.windowTitle = title;
    OverlayController.events.on("focus", () => {
      this.isActive = true;
    });
    OverlayController.events.on("blur", () => {
      this.isActive = false;
    });
    if (process.platform === "darwin") keepFullscreenBounds();
    OverlayController.attachByTitle(window, title, {
      hasTitleBarOnMac: true,
    });
    this._isTracking = true;
  }

  private async getWindowTitlesForDetection(
    configuredTitle: string,
    allowWindowDiscovery: boolean,
  ): Promise<{
    sourceTitles: string[];
    status: "available" | "permission-required" | "unavailable";
    geforceNowRunning?: boolean;
  }> {
    if (configuredTitle.trim()) {
      return { sourceTitles: [], status: "available" };
    }

    const macScreenAccessGranted =
      process.platform !== "darwin" ||
      systemPreferences.getMediaAccessStatus("screen") === "granted";
    if (!macScreenAccessGranted) {
      return {
        sourceTitles: [],
        status: "permission-required",
        geforceNowRunning: await isGeforceNowClientRunning(),
      };
    }
    if (isLinuxWayland() && !allowWindowDiscovery) {
      return { sourceTitles: [], status: "unavailable" };
    }

    try {
      const sources = await listOtherWindows({ width: 0, height: 0 });
      return {
        sourceTitles: sources.map((source) => source.name),
        status: "available",
      };
    } catch {
      return { sourceTitles: [], status: "unavailable" };
    }
  }

  onAttach(
    cb: (hasAccess: boolean | undefined, gameVersion: GameVersion) => void,
  ) {
    OverlayController.events.on("attach", (e: AttachEvent) => {
      cb(e.hasAccess, this.targetResolution?.gameVersion ?? "unknown");
    });
  }

  async captureScreenshot(): Promise<Screenshot> {
    const sources = await listOtherWindows({
      width: Math.max(1, this.bounds.width),
      height: Math.max(1, this.bounds.height),
    });
    const configuredTitle = this.windowTitle.trim().toLocaleLowerCase();
    const matches = configuredTitle
      ? sources.filter((candidate) =>
          candidate.name.toLocaleLowerCase().includes(configuredTitle),
        )
      : [];
    const source =
      // A browser tab can contain the game's title; the game's own window has exactly it.
      matches.find(
        (candidate) => candidate.name.toLocaleLowerCase() === configuredTitle,
      ) ??
      matches[0] ??
      (process.platform === "linux" && sources.length === 1
        ? sources[0]
        : undefined);
    if (!source || source.thumbnail.isEmpty()) {
      throw new Error("Could not capture the configured game window");
    }

    const { thumbnail } = source;
    const { width, height } = thumbnail.getSize();
    // Skia's order, blue first, on Windows, macOS and Linux. Colours are
    // premultiplied, which changes only pixels that are not opaque, such as
    // the rounded corners of a macOS window.
    const data = thumbnail.toBitmap();
    if (data.length !== width * height * 4) {
      throw new Error(
        `The capture has ${data.length} bytes, not ${width}x${height} pixels`,
      );
    }
    return { width, height, data, toPNG: () => thumbnail.toPNG() };
  }

  async detectHostEnvironment(enumerateWindows: boolean) {
    const mayEnumerate =
      enumerateWindows &&
      (process.platform !== "darwin" ||
        systemPreferences.getMediaAccessStatus("screen") === "granted");
    const sources = mayEnumerate
      ? // Titles only: a zero size skips capturing window contents.
        await listOtherWindows({ width: 0, height: 0 })
      : [];
    return detectHostEnvironmentFromSources(
      process.platform,
      this.windowTitle,
      sources.map((source) => source.name),
    );
  }
}
