import type { BrowserWindow, Rectangle } from "electron";
import type {
  GameVersion,
  GameWindowTarget,
  HostEnvironment,
} from "@ipc/HostEnvironment";

export interface GameInputPort {
  keyTap: (key: number, modifiers?: number[]) => void;
  keyToggle: (key: number, toggle: "down" | "up") => void;
}

export interface GameWindowPort {
  readonly bounds: Rectangle;
  isActive: boolean;
  readonly uiSidebarWidth: number;
  on: (
    event: "active-change",
    listener: (isActive: boolean) => void,
  ) => GameWindowPort;
  attach: (
    window: BrowserWindow | undefined,
    title: string,
    allowWindowDiscovery: boolean,
  ) => Promise<GameWindowTarget>;
  onAttach: (
    cb: (hasAccess: boolean | undefined, gameVersion: GameVersion) => void,
  ) => void;
  captureScreenshot: () => Promise<Uint8Array>;
  detectHostEnvironment: (
    enumerateWindows: boolean,
  ) => Promise<HostEnvironment>;
}

export interface ItemTextSource {
  // Calls pressCopyKeys once it is safe to copy, then resolves with the item text.
  readItemText: (pressCopyKeys: () => void) => Promise<string>;
}

export interface GamePlatformPorts {
  input: GameInputPort;
  gameWindow: GameWindowPort;
  itemTextSource: ItemTextSource;
}
