import type {
  IpcEvent,
  IpcEventPayload,
  UpdateInfo,
  HostState,
} from "@ipc/types";
import { trimLogHistory } from "@ipc/LogHistory";
import { shallowRef } from "vue";
import Sockette from "sockette";

class HostTransport {
  private evBus = new EventTarget();
  private socket!: Sockette;
  // sockette gives no access to the socket's state, so it is followed here
  private connected = false;
  private hasOpened = false;
  private reconnectListeners: Array<() => void> = [];
  logs = shallowRef("");
  version = shallowRef("0.0.00000");
  updateInfo = shallowRef<UpdateInfo>({ state: "initial" });

  async init() {
    this.onEvent("MAIN->CLIENT::log-entry", (entry) => {
      this.logs.value = trimLogHistory(
        entry.replace ? entry.message : this.logs.value + entry.message,
      );
    });
    this.onEvent("MAIN->CLIENT::updater-state", (info) => {
      this.updateInfo.value = info;
    });
    await new Promise((resolve) => {
      this.socket = new Sockette(`ws://${window.location.host}/events`, {
        onmessage: (e) => {
          this.selfDispatch(JSON.parse(e.data));
        },
        onopen: (e) => {
          this.connected = true;
          if (this.hasOpened) this.reconnectListeners.forEach((cb) => cb());
          this.hasOpened = true;
          resolve(e);
        },
        onclose: () => {
          this.connected = false;
        },
      });
    });
  }

  selfDispatch(event: IpcEvent) {
    this.evBus.dispatchEvent(
      new CustomEvent(event.name, {
        detail: event.payload,
      }),
    );
  }

  /** False when the socket is not open: nothing is sent, and sockette does not queue it. */
  sendEvent(event: IpcEvent): boolean {
    if (!this.connected) return false;
    this.socket.send(JSON.stringify(event));
    return true;
  }

  /** `cb` runs each time the socket opens again after it was lost. */
  onReconnect(cb: () => void) {
    this.reconnectListeners.push(cb);
  }

  onEvent<Name extends IpcEvent["name"]>(
    name: Name,
    cb: (payload: IpcEventPayload<Name>) => void,
  ): AbortController {
    const controller = new AbortController();
    if (!this.isElectron && name.startsWith("MAIN->OVERLAY")) {
      return controller;
    }

    this.evBus.addEventListener(
      name,
      (e) => {
        cb((e as CustomEvent<IpcEventPayload<Name>>).detail);
      },
      { signal: controller.signal },
    );
    return controller;
  }

  async getConfig(): Promise<string | null> {
    const response = await fetch("/config");
    if (!response.ok) {
      throw new Error(`/config answered with status ${response.status}`);
    }
    const config = (await response.json()) as HostState;
    this.version.value = config.version;
    this.updateInfo.value = config.updater;
    return config.contents;
  }

  async importFile(file: File): Promise<string> {
    const response = await fetch(`/uploads/${file.name}`, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: file,
    });
    const body = (await response.json()) as { name: string };
    return body.name;
  }

  /** Sends a picture to be read; resolves with the HTTP status. */
  async readPicture(picture: Blob): Promise<number> {
    const response = await fetch("/read-picture", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: picture,
    });
    return response.status;
  }

  proxy: (typeof window)["fetch"] = async (url, init) => {
    return await window.fetch(`/proxy/${url as string}`, init);
  };

  get isElectron() {
    return navigator.userAgent.includes("Electron");
  }
}

export const MainProcess = new HostTransport();
export const Host = MainProcess;
