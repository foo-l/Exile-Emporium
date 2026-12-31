import { KeyToElectron } from "@ipc/KeyToCode";
import { defaultConfig, upgradeConfig, type Config } from "./Config";
import { registry } from "./overlay/widget-registry.js";

/**
 * The settings as text, to keep or to share, and the way back. The text of an
 * import comes from other people: it goes through the same upgrade as the
 * config file, then through a shape check taken from `defaultConfig()`.
 */

export type ConfigTextRefusal = "invalid" | "newer" | "too-long";

export class ConfigTextError extends Error {
  constructor(readonly reason: ConfigTextRefusal) {
    super(`The settings text was refused: ${reason}`);
  }
}

export const MAX_TEXT_LENGTH = 1_000_000;

/**
 * Fields that belong to this computer. The text never holds them and an import
 * never takes them: the values the user has now stay.
 * - clientLog, gameConfig, lootFilterPath and the library's output folder decide which files
 *   the main process reads and writes, and hold the user's name.
 * - accountName is the user's account.
 * - windowTitle decides which window the app sends its copy keys to.
 * - consoleStream goes with windowTitle: it says that window is a console's
 *   picture, and stops every key the app would send to it.
 * - screenOcrEnabled and readClientLog are opt-in: someone else's text must
 *   never switch screen reading or log reading on.
 * - screenOcrLog keeps the screenshot of each screen read on this computer:
 *   someone else's text must never switch it on.
 * - logKeys records every key press.
 * - priceCheckHistory holds the item texts the user priced and is the switch
 *   of the list: someone else's text must neither read it nor turn it on.
 * - wornItems holds the item texts the user keeps as worn.
 */
export const LOCAL_FIELDS = [
  "clientLog",
  "gameConfig",
  "lootFilterPath",
  "accountName",
  "windowTitle",
  "consoleStream",
  "logKeys",
  "screenOcrEnabled",
  "screenOcrLog",
  "readClientLog",
  "priceCheckHistory",
  "wornItems",
] as const satisfies ReadonlyArray<keyof Config>;

export const LANGUAGES = [
  "en",
  "ru",
  "cmn-Hant",
  "ko",
  "ja",
  "de",
  "es",
  "pt",
  "fr",
  "th",
];

// A language the app has no data for would leave it without text at the next start.
const TOP_LEVEL_CHOICES: Record<string, readonly string[]> = {
  language: LANGUAGES,
  screenOcrLanguage: ["auto", ...LANGUAGES],
  realm: ["pc-ggg", "pc-garena"],
  preferredTradeSite: ["default", "www"],
};

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

type Kind = "string" | "number" | "boolean" | "array" | "object" | "null";
type Json = Record<string, unknown>;

// Values that are not of the kind the default has. showSeller is false or a
// name of the seller; wmZorder is a number, "exclusive" or null.
const ALSO_ALLOWED: Record<string, Kind[]> = {
  showSeller: ["string"],
  wmZorder: ["number", "string", "null"], // checked again in widgetsAreValid
};

// Every widget has these, whatever its type.
const WIDGET_BASE = {
  wmId: 0,
  wmType: "",
  wmTitle: "",
  wmFlags: [""],
};
const ANCHOR = { anchor: { pos: "", x: 0, y: 0 } };

// A picture is the name of an app file or of an upload, never an address or a path.
const FILE_NAME = /^[^:/\\]+$/;

// The overlay background is put into CSS as it is. Only a plain colour is taken:
// url() and its like load a picture, and the app's own /proxy/ address would
// send that request to the trade site.
const COLOUR = /^\s*(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\w\s.,%/+-]*\)|[a-z]+)\s*$/i;

const HOTKEY_FIELD = /^hotkey|Key$/;

// The price check's key is this key held plus its own key; the settings offer these two.
const HOLD_KEYS = ["Ctrl", "Alt"];

// What a widget made from the menu has; it fills in the rest when it first shows.
const NEW_WIDGET_FIELDS = [
  "wmId",
  "wmType",
  "wmTitle",
  "wmWants",
  "wmZorder",
  "wmFlags",
];

const kindOf = (value: unknown): Kind =>
  value === null
    ? "null"
    : Array.isArray(value)
      ? "array"
      : (typeof value as Kind);

/** `value` has the kinds of values `shape` has: the same keys, and each element of a list like one of the defaults. */
function matches(shape: unknown, value: unknown, key: string): boolean {
  const kind = kindOf(value);
  if (ALSO_ALLOWED[key]?.includes(kind)) return true;
  const want = kindOf(shape);
  // a hotkey that is set in the defaults can be empty in a saved config
  if (kind === "null" && want === "string" && HOTKEY_FIELD.test(key)) {
    return true;
  }
  // null in the defaults stands for "none yet" of a text
  if (want === "null") return kind === "null" || kind === "string";
  if (kind !== want) return false;
  if (want === "array") {
    // an element is like one of the defaults (a command has a hotkey, or none)
    const examples = shape as unknown[];
    return (
      examples.length === 0 ||
      (value as unknown[]).every((element) =>
        examples.some((example) => matches(example, element, key)),
      )
    );
  }
  if (want === "object") {
    return Object.entries(shape as Json).every(
      ([k, inner]) =>
        Object.hasOwn(value as Json, k) &&
        matches(inner, (value as Json)[k], k),
    );
  }
  return true;
}

/** Every hotkey in the text is a combination of keys the main process knows; it registers them at the next start. */
function hotkeysAreValid(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(hotkeysAreValid);
  if (value === null || typeof value !== "object") return true;
  return Object.entries(value).every(([key, inner]) => {
    if (key === "hotkeyHold") return HOLD_KEYS.includes(inner as string);
    if (!HOTKEY_FIELD.test(key)) return hotkeysAreValid(inner);
    // main splits every hotkey into keys: anything but text or none stops it
    return (
      inner === null ||
      inner === "" ||
      (typeof inner === "string" &&
        inner.split(" + ").every((k) => Object.hasOwn(KeyToElectron, k)))
    );
  });
}

/** A widget made from the menu that has not shown yet: it fills in its own fields when it first shows. */
const isNew = (widget: Json) =>
  registry.getWidgetComponent(widget.wmType as string)?.widget.instances ===
    "multi" && (widget.wmFlags as string[])[0] === "uninitialized";

function widgetsAreValid(widgets: unknown): boolean {
  const defaults = defaultConfig().widgets;
  if (!Array.isArray(widgets)) return false;
  const ids = new Set<unknown>();
  for (const widget of widgets as Json[]) {
    if (kindOf(widget) !== "object" || !matches(WIDGET_BASE, widget, "")) {
      return false;
    }
    ids.add(widget.wmId);
    const type = widget.wmType as string;
    const component = registry.getWidgetComponent(type);
    if (!component) return false;
    if (widget.wmWants !== "show" && widget.wmWants !== "hide") return false;
    const template = defaults.find((w) => w.wmType === type);
    // a shown exclusive window stops every save, so only the windows that are exclusive may be
    const zorder = widget.wmZorder;
    if (zorder != null && typeof zorder !== "number" && zorder !== "exclusive")
      return false;
    if ((zorder === "exclusive") !== (template?.wmZorder === "exclusive"))
      return false;
    if (isNew(widget)) continue;
    if (!matches(template ?? ANCHOR, widget, "")) return false;
  }
  if (ids.size !== widgets.length) return false;
  // the app looks these up by type and needs the one it has
  return defaults.every(({ wmType }) => {
    const wanted = defaults.filter((w) => w.wmType === wmType).length === 1;
    return !wanted || widgets.filter((w) => w.wmType === wmType).length === 1;
  });
}

/** The widgets of `result`, made safe: nothing the text holds starts a request, a file read or a window by itself. */
function safeWidgets(widgets: Json[], current: Config): Json[] {
  const now = (widget: Json) =>
    current.widgets.find(
      (w) => w.wmType === widget.wmType && w.wmId === widget.wmId,
    );
  return widgets.map((widget) => {
    if (isNew(widget)) {
      return Object.fromEntries(
        NEW_WIDGET_FIELDS.map((key) => [key, widget[key] ?? null]),
      );
    }
    const safe: Json = {
      ...widget,
      // shown with no address: a window of its own, blank
      wmFlags: (widget.wmFlags as string[]).filter((f) => f !== "has-browser"),
    };
    if (widget.wmZorder === "exclusive") {
      safe.wmWants = now(widget)?.wmWants ?? "hide";
    }
    if (widget.wmType === "library") {
      safe.libraryOutputPath =
        (now(widget) as Json | undefined)?.libraryOutputPath ?? null;
    }
    // a path from another computer; no version reads it yet
    if (widget.wmType === "counter") safe.txtPath = "";
    if (widget.wmType === "saved-searches") {
      // one widget of this type: found by type, whatever its id in the text
      safe.searches =
        (
          current.widgets.find((w) => w.wmType === "saved-searches") as
            Json | undefined
        )?.searches ?? [];
    }
    if (widget.wmType === "image-strip" && Array.isArray(widget.images)) {
      safe.images = (widget.images as Json[]).filter((image) =>
        FILE_NAME.test(image.url as string),
      );
    }
    return safe;
  });
}

/** The settings of `config` as text, without the local fields. */
export function configToText(config: Config): string {
  const copy = Object.fromEntries(
    Object.entries(JSON.parse(JSON.stringify(config)) as Json).filter(
      ([key]) => !(LOCAL_FIELDS as readonly string[]).includes(key),
    ),
  );
  for (const widget of copy.widgets as Json[]) {
    // what is shown is not a setting
    if (widget.wmZorder === "exclusive") widget.wmWants = "hide";
    if (widget.wmType === "library") widget.libraryOutputPath = null;
    if (widget.wmType === "counter") widget.txtPath = "";
    // what the player is buying, like priceCheckHistory: stays on this computer
    if (widget.wmType === "saved-searches") widget.searches = [];
    // what this character did, of no use on another computer
    if (widget.wmType === "campaign-rewards") widget.rewards = [];
  }
  return JSON.stringify(copy, null, 2);
}

/**
 * The config that `input` stands for, with the local fields of `current`.
 * Throws a ConfigTextError, and changes nothing, when the text is refused.
 */
export function configFromText(input: string, current: Config): Config {
  if (input.length > MAX_TEXT_LENGTH) throw new ConfigTextError("too-long");

  let parsed: unknown;
  try {
    // a reviver that returns undefined drops the key
    parsed = JSON.parse(input, (key, value) =>
      FORBIDDEN_KEYS.has(key) ? undefined : value,
    );
  } catch {
    throw new ConfigTextError("invalid");
  }
  if (kindOf(parsed) !== "object") throw new ConfigTextError("invalid");
  const saved = parsed as Json;

  const version = saved.configVersion;
  if (typeof version !== "number") throw new ConfigTextError("invalid");
  if (version > defaultConfig().configVersion) {
    throw new ConfigTextError("newer");
  }
  // The text has no screenOcrEnabled (it is local). Past version 36 that reads
  // as upstream's config, so the fork's steps would run on it again.
  if (version > 36) saved.screenOcrEnabled = false;

  let upgraded: Json;
  try {
    upgraded = upgradeConfig(saved as unknown as Config) as unknown as Json;
  } catch {
    throw new ConfigTextError("invalid");
  }

  const defaults = defaultConfig() as unknown as Json;
  const result: Json = {};
  for (const [key, shape] of Object.entries(defaults)) {
    if ((LOCAL_FIELDS as readonly string[]).includes(key)) continue;
    const value = upgraded[key];
    const choices = TOP_LEVEL_CHOICES[key];
    // widgets have their own, longer check below
    // overlayKey and chatKey look like hotkeys but are never empty
    const fits =
      key === "widgets" ||
      (value !== null && matches(shape, value, key)) ||
      (value === null && shape === null);
    if (!fits || (choices && !choices.includes(value as string))) {
      throw new ConfigTextError("invalid");
    }
    result[key] = value;
  }
  if (typeof upgraded.leagueId === "string")
    result.leagueId = upgraded.leagueId;
  if (
    !widgetsAreValid(result.widgets) ||
    !hotkeysAreValid(result) ||
    !COLOUR.test(result.overlayBackground as string)
  ) {
    throw new ConfigTextError("invalid");
  }
  result.widgets = safeWidgets(result.widgets as Json[], current);
  for (const field of LOCAL_FIELDS) result[field] = current[field];
  return result as unknown as Config;
}
