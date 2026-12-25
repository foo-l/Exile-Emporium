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

/** A capture of the game window, its pixels in the order blue, green, red, alpha. */
export interface Screenshot {
  width: number;
  height: number;
  data: Uint8Array;
  // encoding takes about 250 ms for 1920x1080, so only the OCR log asks for it
  toPNG: () => Uint8Array;
}

/** A picture the player gave: it is never encoded, so nothing keeps its decoder's copy. */
export type Picture = Omit<Screenshot, "toPNG"> & { toPNG?: undefined };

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
  captureScreenshot: () => Promise<Screenshot>;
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
