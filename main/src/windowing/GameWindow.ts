import { desktopCapturer, systemPreferences } from "electron";
import type { BrowserWindow } from "electron";
import { EventEmitter } from "events";
import { OverlayController, AttachEvent } from "electron-overlay-window";
import type { GameWindowPort } from "../platform/GameServices";
import { detectHostEnvironmentFromSources } from "../../../ipc/HostEnvironment";

export class GameWindow extends EventEmitter implements GameWindowPort {
  private _isActive = false;
  private _isTracking = false;
  private windowTitle = "";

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

  attach(window: BrowserWindow | undefined, title: string) {
    this.windowTitle = title;
    if (!this._isTracking) {
      OverlayController.events.on("focus", () => {
        this.isActive = true;
      });
      OverlayController.events.on("blur", () => {
        this.isActive = false;
      });
      OverlayController.attachByTitle(window, title, {
        hasTitleBarOnMac: true,
      });
      this._isTracking = true;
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
