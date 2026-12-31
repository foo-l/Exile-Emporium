import type { GameVersion, HostEnvironment } from "./HostEnvironment";

export interface HostConfig {
  shortcuts: ShortcutAction[];
  itemCopyMode: ItemCopyMode;
  screenOcrEnabled: boolean;
  /** Keep a record of each screen read: only meaningful with screenOcrEnabled. */
  screenOcrLog: boolean;
  screenOcrLanguage: string;
  /** The game window is a console's picture: read the screen, send it no keys. */
  consoleStream: boolean;
  /** A controller button stands for the price check hotkey. */
  gamepadPriceCheck: boolean;
  clientLog: string | null;
  gameConfig: string | null;
  /** The player's loot filter file; empty: never read. */
  lootFilterPath: string;
  stashScroll: boolean;
  overlayKey: string;
  logKeys: boolean;
  windowTitle: string;
  language: string;
  readClientLog: boolean;
  libraryAlpha: boolean;
  libraryOutputPath: string | null;
  clipboardReadDelay: number;
  hideOverlayOnBlur: boolean;
  chatKey: string;
}

export type ItemCopyMode = "advanced" | "plain";

export interface ShortcutAction {
  shortcut: string;
  keepModKeys?: true;
  action:
    | {
        type: "copy-item";
        focusOverlay?: boolean;
        target: string;
      }
    | {
        type: "ocr-text";
        target: "heist-gems";
      }
    | {
        type: "trigger-event";
        target: string;
      }
    | {
        type: "stash-search";
        text: string;
      }
    | {
        type: "toggle-overlay";
      }
    | {
        type: "paste-in-chat";
        text: string;
        send: boolean;
      }
    | {
        type: "test-only";
      };
}

export type UpdateInfo =
  | {
      state: "initial" | "checking-for-update";
    }
  | {
      state: "update-available";
      version: string;
      noDownloadReason: "not-supported" | "disabled-by-flag" | null;
    }
  | {
      state: "update-downloaded";
      version: string;
    }
  | {
      state: "update-not-available" | "error";
      checkedAt: number;
    };

export interface HostState {
  contents: string | null;
  version: string;
  updater: UpdateInfo;
}

export type IpcEvent =
  // events that have meaning only in Overlay mode:
  | IpcOverlayAttached
  | IpcFocusChange
  | IpcVisibility
  | IpcFocusGame
  | IpcFocusOverlay
  | IpcOverlayRenderState
  | IpcHideExclusiveWidget
  | IpcTrackArea
  | IpcGamepadPriceCheck
  // events used by any type of Client:
  | IpcSaveConfig
  | IpcUpdaterState
  | IpcGameLog
  | IpcClientIsActive
  | IpcLogEntry
  | IpcHostConfig
  | IpcWidgetAction
  | IpcItemText
  | IpcOcrText
  | IpcConfigChanged
  | IpcUserAction
  | IpcWriteToFile
  | IpcReparseLog
  | IpcOcrLogResult
  | IpcOcrLogCorrection
  | IpcReadLootFilter
  | IpcLootFilter;

export type IpcEventPayload<
  Name extends IpcEvent["name"],
  T extends IpcEvent = IpcEvent,
> = T extends { name: Name; payload: infer P } ? P : never;

type IpcOverlayAttached = Event<
  "MAIN->OVERLAY::overlay-attached",
  { gameVersion: GameVersion }
>;

type IpcFocusChange = Event<
  "MAIN->OVERLAY::focus-change",
  {
    game: boolean;
    overlay: boolean;
    usingHotkey: boolean;
  }
>;

type IpcVisibility = Event<
  "MAIN->OVERLAY::visibility",
  {
    isVisible: boolean;
  }
>;

type IpcFocusGame = Event<"OVERLAY->MAIN::focus-game">;

type IpcFocusOverlay = Event<"OVERLAY->MAIN::focus-overlay">;

type IpcOverlayRenderState = Event<
  "OVERLAY->MAIN::render-state",
  {
    shouldShow: boolean;
  }
>;

type IpcHideExclusiveWidget = Event<"MAIN->OVERLAY::hide-exclusive-widget">;

type IpcTrackArea = Event<
  "OVERLAY->MAIN::track-area",
  {
    holdKey: string;
    closeThreshold: number;
    from: { x: number; y: number };
    area: { x: number; y: number; width: number; height: number };
    dpr: number;
  }
>;

type IpcGamepadPriceCheck = Event<"OVERLAY->MAIN::gamepad-price-check">;

type IpcHostConfig = Event<"CLIENT->MAIN::update-host-config", HostConfig>;

type IpcClientIsActive = Event<
  "CLIENT->MAIN::used-recently",
  {
    isOverlay: boolean;
  }
>;

type IpcSaveConfig = Event<
  "CLIENT->MAIN::save-config",
  {
    contents: string;
    isTemporary: boolean;
  }
>;

type IpcConfigChanged = Event<
  "MAIN->CLIENT::config-changed",
  {
    contents: string;
  }
>;

type IpcLogEntry = Event<
  "MAIN->CLIENT::log-entry",
  {
    message: string;
    /** The whole log so far, sent on connect: replaces what the client holds. */
    replace?: boolean;
  }
>;

type IpcWidgetAction = Event<
  "MAIN->CLIENT::widget-action",
  {
    target: string;
  }
>;

/** reader-failed: the OCR worker did not start. */
export type OcrErrorKind =
  "capture-failed" | "picture-failed" | "reader-failed" | "no-text";

type IpcItemText = Event<
  "MAIN->CLIENT::item-text",
  {
    target: string;
    clipboard: string;
    item?: unknown;
    ocrDraft?: boolean;
    /** The exact text of a code on the screen, sent after the hotkey was released. */
    fromScreen?: boolean;
    /** The record of this screen read, when the user keeps one. */
    ocrLogId?: string;
    ocrError?: OcrErrorKind;
    ocrSuggestion?: boolean;
    /** press-again: the copy failed and the next press reads the screen; reading: that read has started. */
    ocrNotice?: "press-again" | "reading" | "reading-picture";
    hostEnvironment?: HostEnvironment;
    position: { x: number; y: number };
    focusOverlay: boolean;
  }
>;

type IpcOcrText = Event<
  "MAIN->CLIENT::ocr-text",
  {
    target: string;
    pressTime: number;
    ocrTime: number;
    paragraphs: string[];
    error?: OcrErrorKind;
  }
>;

type IpcGameLog = Event<
  "MAIN->CLIENT::game-log",
  {
    lines: string[];
  }
>;

type IpcReparseLog = Event<"CLIENT->MAIN::re-parse-log">;

/** What the price check made of the text of one screen read. */
type IpcOcrLogResult = Event<
  "CLIENT->MAIN::ocr-log-result",
  { id: string; item: unknown; filters: unknown; request: unknown }
>;

/** What the player changed after one screen read: the text of the review, or what a later search was made with. */
type IpcOcrLogCorrection = Event<
  "CLIENT->MAIN::ocr-log-correction",
  | { id: string; text: string }
  | { id: string; item: unknown; filters: unknown; request: unknown }
>;

/** `have` is the stamp of the text the client holds: an unchanged file is not sent again. */
type IpcReadLootFilter = Event<
  "CLIENT->MAIN::read-loot-filter",
  { have: string | null }
>;

export type LootFilterError = "missing" | "too-large" | "not-readable";

/** `stamp` names this version of the file. */
export type LootFilterRead =
  | { stamp: string; text: string; error?: undefined }
  | { stamp: string; error: LootFilterError };

type IpcLootFilter = Event<"MAIN->CLIENT::loot-filter", LootFilterRead>;

type IpcUpdaterState = Event<"MAIN->CLIENT::updater-state", UpdateInfo>;

// Hotkeyable actions are defined in `ShortcutAction`.
// Actions below are triggered by user interaction with the UI.
type IpcUserAction = Event<
  "CLIENT->MAIN::user-action",
  | {
      action: "check-for-update" | "update-and-restart" | "quit";
    }
  | {
      action: "stash-search";
      text: string;
    }
>;

type IpcWriteToFile = Event<
  "CLIENT->MAIN::write-data",
  | {
      action: "log-item";
      text: string;
    }
  | {
      action: "session";
      start: boolean;
      name?: string;
      header?: string;
    }
  | {
      action: "client-log-event";
      data: ClientLogEvent;
      close: boolean;
    }
>;

export type ClientLogEvent =
  | GeneralLogEvent
  | LoadZoneEvent
  | LevelUpEvent
  | GameVersionEvent
  | AltTabEvent
  | NpcEvent
  | PlayerDeathEvent
  | PassiveTreeEvent
  | PermanentBonusEvent
  | SkillPointEvent
  | MapNavEvent
  | AfkEvent;

type BaseLogEvent = {
  ts: number;
  ms: number;
};

export type GeneralLogEvent = BaseLogEvent & {
  type: "log" | "game-start" | "login";
};

export type LoadZoneEvent = BaseLogEvent & {
  type: "load-zone";
  zone: string;
  areaLevel: number;
  seed: number;
};

export type LevelUpEvent = BaseLogEvent & {
  type: "level-up";
  charName: string;
  charClass: string;
  level: number;
};

export type GameVersionEvent = BaseLogEvent & {
  type: "game-version";
  version: string;
};

export type AltTabEvent = BaseLogEvent & {
  type: "alt-tab";
  gameFocused: boolean;
};

export type NpcEvent = BaseLogEvent & {
  type: "npc";
  npcName: string;
  message: string;
};

export type PlayerDeathEvent = BaseLogEvent & {
  type: "player-death";
  charName: string;
};

export type PassiveTreeEvent = BaseLogEvent & {
  type: "passive-tree";
  allocate: boolean;
  nodeId: string;
  nodeName: string;
};

export type PermanentBonusEvent = BaseLogEvent & {
  type: "permanent-bonus";
  permanentBonus: string;
  charName: string;
};

export type SkillPointEvent = BaseLogEvent & {
  type: "skill-point";
  points: number;
  pointType:
    | "passive"
    | "weapon-set"
    | "atlas"
    // all atlas sub trees
    | "map-boss"
    | "arbiter-boss"
    | "abyss"
    | "ritual"
    | "delirium"
    | "expedition"
    | "breach";
};

export type MapNavEvent = BaseLogEvent & {
  type: "map-nav";
  mapName: string;
};

export type AfkEvent = BaseLogEvent & {
  type: "afk";
  isAfk: boolean;
};

interface Event<TName extends string, TPayload = undefined> {
  name: TName;
  payload: TPayload;
}
