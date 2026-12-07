import { desktopCapturer, systemPreferences } from "electron";
import type { BrowserWindow } from "electron";
import { EventEmitter } from "events";
import { OverlayController, AttachEvent } from "electron-overlay-window";
import type { GameWindowPort } from "../platform/GameServices";
import {
  detectHostEnvironmentFromSources,
  resolveGameWindowTarget,
} from "../../../ipc/HostEnvironment";
import type { GameWindowTarget } from "../../../ipc/HostEnvironment";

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
    const detection = await this.getWindowTitlesForDetection(
      configuredTitle,
      allowWindowDiscovery,
    );
    const target = resolveGameWindowTarget(
      configuredTitle,
      detection.sourceTitles,
      detection.status,
    );
    this.windowTitle = target.title;

    if (!this._isTracking) {
      OverlayController.events.on("focus", () => {
        this.isActive = true;
      });
      OverlayController.events.on("blur", () => {
        this.isActive = false;
      });
      OverlayController.attachByTitle(window, target.title, {
        hasTitleBarOnMac: true,
      });
      this._isTracking = true;
    }

    this.targetResolution = target;
    return target;
  }

  private async getWindowTitlesForDetection(
    configuredTitle: string,
    allowWindowDiscovery: boolean,
  ): Promise<{
    sourceTitles: string[];
    status: "available" | "permission-required" | "unavailable";
  }> {
    if (configuredTitle.trim()) {
      return { sourceTitles: [], status: "available" };
    }

    const macScreenAccessGranted =
      process.platform !== "darwin" ||
      systemPreferences.getMediaAccessStatus("screen") === "granted";
    const isLinuxWayland =
      process.platform === "linux" &&
      (process.env.XDG_SESSION_TYPE?.toLowerCase() === "wayland" ||
        Boolean(process.env.WAYLAND_DISPLAY));

    if (!macScreenAccessGranted || (isLinuxWayland && !allowWindowDiscovery)) {
      return {
        sourceTitles: [],
        status: !macScreenAccessGranted ? "permission-required" : "unavailable",
      };
    }

    try {
      const sources = await desktopCapturer.getSources({
        types: ["window"],
        thumbnailSize: { width: 0, height: 0 },
      });
      return {
        sourceTitles: sources.map((source) => source.name),
        status: "available",
      };
    } catch {
      return { sourceTitles: [], status: "unavailable" };
    }
  }

  onAttach(cb: (hasAccess: boolean | undefined) => void) {
    OverlayController.events.on("attach", (e: AttachEvent) => {
      cb(e.hasAccess);
    });
  }

  async captureScreenshot() {
    const sources = await desktopCapturer.getSources({
      types: ["window"],
      thumbnailSize: {
        width: Math.max(1, this.bounds.width),
        height: Math.max(1, this.bounds.height),
      },
    });
    const configuredTitle = this.windowTitle.trim().toLocaleLowerCase();
    const source =
      (configuredTitle
        ? sources.find((candidate) =>
            candidate.name.toLocaleLowerCase().includes(configuredTitle),
          )
        : undefined) ??
      (process.platform === "linux" && sources.length === 1
        ? sources[0]
        : undefined);
    if (!source || source.thumbnail.isEmpty()) {
      throw new Error("Could not capture the configured game window");
    }

    return source.thumbnail.toPNG();
  }

  async detectHostEnvironment(enumerateWindows: boolean) {
    const mayEnumerate =
      enumerateWindows &&
      (process.platform !== "darwin" ||
        systemPreferences.getMediaAccessStatus("screen") === "granted");
    const sources = mayEnumerate
      ? await desktopCapturer.getSources({
          types: ["window"],
          thumbnailSize: { width: 1, height: 1 },
        })
      : [];
    return detectHostEnvironmentFromSources(
      process.platform,
      this.windowTitle,
      sources.map((source) => source.name),
    );
  }
}
