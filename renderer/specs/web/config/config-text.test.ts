/**
 * Settings as text: what the export writes, and what an import accepts. The
 * text comes from other people, so every refusal and every value that is left
 * out or replaced is covered here.
 */
import fs from "fs";
import path from "path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Config } from "@/web/Config";
import type * as ConfigTextModule from "@/web/ConfigText";

// vitest.setup.ts mocks Config.ts for every test file; these tests need the real one.
vi.unmock("@/web/Config");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

let defaultConfig: () => Config;
let text: typeof ConfigTextModule;

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  ({ defaultConfig } = await import("@/web/Config"));
  text = await import("@/web/ConfigText");
}, 60_000);

/** The export of `config`, changed by `change`, as the text of another install. */
function textOf(change: (saved: Json) => void, config = defaultConfig()) {
  const saved = JSON.parse(text.configToText(config));
  change(saved);
  return JSON.stringify(saved);
}

const widgetOf = (saved: Json, type: string) =>
  saved.widgets.find((w: Json) => w.wmType === type);

/** The refusal reason of an import, or "accepted". */
function reasonOf(input: string, current = defaultConfig()) {
  try {
    text.configFromText(input, current);
    return "accepted";
  } catch (error) {
    expect(error).toBeInstanceOf(text.ConfigTextError);
    return (error as ConfigTextError).reason;
  }
}
type ConfigTextError = InstanceType<typeof ConfigTextModule.ConfigTextError>;

describe("export", () => {
  it("is JSON that leaves out the local fields", () => {
    const saved = JSON.parse(text.configToText(defaultConfig()));
    for (const field of text.LOCAL_FIELDS)
      expect(saved).not.toHaveProperty(field);
    expect(saved.configVersion).toBe(defaultConfig().configVersion);
  });

  it("does not hold the paths, the account name or the window title of this computer", () => {
    const config = {
      ...defaultConfig(),
      clientLog: "/Users/me/Client.txt",
      gameConfig: "/Users/me/poe2.ini",
      lootFilterPath: "/Users/me/my.filter",
      accountName: "me#1234",
      windowTitle: "My window",
      priceCheckHistory: [
        { text: "Item Class: Bows\nHISTORY-MARKER", name: "Bow", time: 1 },
      ],
      wornItems: {
        belt: [
          { text: "Item Class: Belts\nWORN-MARKER", name: "Belt", time: 1 },
        ],
      },
    };
    const library = config.widgets.find((w) => w.wmType === "library")!;
    Object.assign(library, { libraryOutputPath: "/Users/me/library" });
    config.widgets.push({
      ...structuredClone(library),
      wmId: 99,
      wmType: "counter",
      libraryOutputPath: undefined,
      txtPath: "/Users/me/counter.txt",
    } as unknown as (typeof config.widgets)[number]);
    const out = text.configToText(config);
    for (const secret of [
      "/Users/me",
      "me#1234",
      "My window",
      "HISTORY-MARKER",
      "WORN-MARKER",
    ]) {
      expect(out).not.toContain(secret);
    }
  });

  it("does not change the config it is given", () => {
    const config = defaultConfig();
    const before = JSON.stringify(config);
    text.configToText(config);
    expect(JSON.stringify(config)).toBe(before);
  });
});

describe("import", () => {
  it("gives back the same settings as the export (round trip)", () => {
    const config = defaultConfig();
    config.language = "de";
    config.overlayKey = "Ctrl + Alt + X";
    config.commands.push({ text: "/dnd", hotkey: "F7", send: false });
    Object.assign(
      config.widgets.find((w) => w.wmType === "price-check")!,
      {
        hotkey: "F",
        showSeller: "account",
      },
    );
    expect(text.configFromText(text.configToText(config), config)).toEqual(
      config,
    );
    const defaults = defaultConfig();
    expect(text.configFromText(text.configToText(defaults), defaults)).toEqual(
      defaults,
    );
  });

  it("drops a counter's file path from another computer", () => {
    const current = defaultConfig();
    const shared = JSON.parse(text.configToText(current));
    shared.widgets.push({
      wmId: 99,
      wmType: "counter",
      wmTitle: "Counter",
      wmWants: "show",
      wmZorder: 1,
      wmFlags: ["invisible-on-blur"],
      anchor: { pos: "tr", x: 90, y: 5 },
      formattableText: "",
      txtPath: "/Users/other/counter.txt",
      variables: [],
      pauseAutoIncrements: false,
    });
    const imported = text.configFromText(JSON.stringify(shared), current);
    expect(imported.widgets.find((w) => w.wmId === 99)).toMatchObject({
      wmType: "counter",
      txtPath: "",
    });
  });

  it("takes the settings of the text and keeps the local fields of this computer", () => {
    const current: Config = {
      ...defaultConfig(),
      clientLog: "/mine/Client.txt",
      gameConfig: "/mine/poe2.ini",
      lootFilterPath: "/mine/my.filter",
      accountName: "mine#1",
      windowTitle: "Mine",
      consoleStream: false,
      logKeys: false,
      screenOcrEnabled: false,
      readClientLog: false,
      priceCheckHistory: [{ text: "mine", name: "Mine", time: 1 }],
    };
    const input = textOf((saved) => {
      saved.fontSize = 20;
      // a text that carries them, such as one written by hand
      Object.assign(saved, {
        clientLog: "/theirs/Client.txt",
        gameConfig: "/theirs/poe2.ini",
        lootFilterPath: "/theirs/their.filter",
        accountName: "theirs#2",
        windowTitle: "Theirs",
        consoleStream: true,
        logKeys: true,
        screenOcrEnabled: true,
        readClientLog: true,
        priceCheckHistory: null,
      });
      widgetOf(saved, "library").libraryOutputPath = "/theirs/library";
    });
    const result = text.configFromText(input, current);
    expect(result.fontSize).toBe(20);
    for (const field of text.LOCAL_FIELDS) {
      expect(result[field]).toEqual(current[field]);
    }
    const library = result.widgets.find((w) => w.wmType === "library") as Json;
    expect(library.libraryOutputPath).toBeNull();
  });

  it("neither brings a price check history nor switches it on or off", () => {
    const theirs = [{ text: "theirs", name: "Theirs", time: 2 }];
    const input = textOf((saved) => {
      saved.priceCheckHistory = theirs;
    });
    expect(
      text.configFromText(input, defaultConfig()).priceCheckHistory,
    ).toBeNull();
    const mine = [{ text: "mine", name: "Mine", time: 1 }];
    const off = textOf((saved) => {
      saved.priceCheckHistory = null;
    });
    expect(
      text.configFromText(off, { ...defaultConfig(), priceCheckHistory: mine })
        .priceCheckHistory,
    ).toEqual(mine);
  });

  it("keeps the folder of the library output of this computer", () => {
    const current = defaultConfig();
    (
      current.widgets.find((w) => w.wmType === "library") as Json
    ).libraryOutputPath = "/mine/library";
    const result = text.configFromText(
      textOf((saved) => {
        widgetOf(saved, "library").libraryOutputPath = "/theirs";
      }),
      current,
    );
    expect(
      (result.widgets.find((w) => w.wmType === "library") as Json)
        .libraryOutputPath,
    ).toBe("/mine/library");
  });

  it("neither exports nor imports saved searches: the ones of this computer stay", () => {
    const search = (name: string) => ({
      time: 1,
      league: "Standard",
      request: { query: { name } },
      name,
      stats: [],
      checks: [],
    });
    const current = defaultConfig();
    (
      current.widgets.find((w) => w.wmType === "saved-searches") as Json
    ).searches = [search("SEARCH-MARKER")];
    expect(text.configToText(current)).not.toContain("SEARCH-MARKER");

    const result = text.configFromText(
      textOf((saved) => {
        widgetOf(saved, "saved-searches").searches = [search("Theirs")];
      }),
      current,
    );
    expect(
      (result.widgets.find((w) => w.wmType === "saved-searches") as Json)
        .searches,
    ).toEqual([search("SEARCH-MARKER")]);
  });

  it("does not export the campaign rewards: the list of this character stays", () => {
    const current = defaultConfig();
    (
      current.widgets.find((w) => w.wmType === "campaign-rewards") as Json
    ).rewards = [{ ts: 1, done: true, bonus: "REWARD-MARKER" }];
    expect(text.configToText(current)).not.toContain("REWARD-MARKER");
  });

  it("upgrades a text from an older version like the config file", () => {
    const input = textOf((saved) => {
      saved.configVersion = 43;
      saved.restoreClipboard = true;
      widgetOf(saved, "stash-search").entries[0].text = '"Burning Ground"';
    });
    const result = text.configFromText(input, defaultConfig());
    expect(result.configVersion).toBe(defaultConfig().configVersion);
    expect(result).not.toHaveProperty("restoreClipboard");
    const search = result.widgets.find(
      (w) => w.wmType === "stash-search",
    ) as Json;
    expect(search.entries[0].text).toBe('"Ignited Ground"');
    expect(result.screenOcrEnabled).toBe(false);
  });

  it("leaves screen OCR as it is on this computer when the text is from an older version", () => {
    const current = { ...defaultConfig(), screenOcrEnabled: true };
    const input = textOf((saved) => {
      saved.configVersion = 43;
    });
    expect(text.configFromText(input, current).screenOcrEnabled).toBe(true);
  });

  it("drops top-level keys the config does not have", () => {
    const input = textOf((saved) => {
      saved.somethingElse = 1;
    });
    expect(text.configFromText(input, defaultConfig())).not.toHaveProperty(
      "somethingElse",
    );
  });

  it("does not take the shown state of the exclusive windows from the text", () => {
    const current = defaultConfig();
    (current.widgets.find((w) => w.wmType === "settings") as Json).wmWants =
      "show";
    const input = textOf((saved) => {
      widgetOf(saved, "price-check").wmWants = "show";
      widgetOf(saved, "settings").wmWants = "hide";
    }, current);
    const result = text.configFromText(input, current);
    const wants = (type: string) =>
      result.widgets.find((w) => w.wmType === type)!.wmWants;
    expect(wants("price-check")).toBe("hide");
    expect(wants("settings")).toBe("show");
  });
});

describe("refusals", () => {
  it("refuses text longer than 1,000,000 characters, before it reads it", () => {
    const parse = vi.spyOn(JSON, "parse");
    expect(reasonOf(" ".repeat(1_000_001))).toBe("too-long");
    expect(parse).not.toHaveBeenCalled();
    parse.mockRestore();
    const input = textOf(() => {});
    expect(reasonOf(input + " ".repeat(1_000_000 - input.length))).toBe(
      "accepted",
    );
  });

  it.each([
    ["empty text", ""],
    ["not JSON", "this is not settings"],
    ["null", "null"],
    ["a number", "7"],
    ["a string", '"text"'],
    ["a list", "[]"],
    ["an empty object", "{}"],
  ])("refuses %s", (_name, input) => {
    expect(reasonOf(input)).toBe("invalid");
  });

  it("refuses text that is cut short", () => {
    expect(reasonOf(textOf(() => {}).slice(0, 200))).toBe("invalid");
  });

  it.each<[string, unknown]>([
    ["a string", "44"],
    ["null", null],
    ["a list", [44]],
    ["missing", undefined],
  ])("refuses a configVersion that is %s", (_name, version) => {
    expect(reasonOf(textOf((saved) => (saved.configVersion = version)))).toBe(
      "invalid",
    );
  });

  it("refuses a text from a newer version, whatever the version is", () => {
    const next = defaultConfig().configVersion + 1;
    expect(reasonOf(textOf((saved) => (saved.configVersion = next)))).toBe(
      "newer",
    );
  });

  it("refuses text for which the upgrade throws", () => {
    // the steps of an old version look for widgets that this one does not have
    expect(
      reasonOf(JSON.stringify({ configVersion: 2, widgets: [], commands: [] })),
    ).toBe("invalid");
  });

  it.each<[string, (saved: Json) => void]>([
    ["a missing top-level key", (s) => delete s.overlayKey],
    ["a number where text belongs", (s) => (s.overlayKey = 5)],
    ["text where a number belongs", (s) => (s.fontSize = "16")],
    ["text where a boolean belongs", (s) => (s.stashScroll = "yes")],
    ["null where text belongs", (s) => (s.chatKey = null)],
    ["no overlay key", (s) => (s.overlayKey = null)],
    ["an object where a list belongs", (s) => (s.commands = {})],
    ["a command that is not an object", (s) => (s.commands = [null])],
    [
      "a command without a hotkey",
      (s) => (s.commands = [{ text: "/a", send: true }]),
    ],
    ["a language the app does not have", (s) => (s.language = "xx")],
    [
      "an OCR language the app does not have",
      (s) => (s.screenOcrLanguage = "it"),
    ],
    ["a realm the app does not have", (s) => (s.realm = "other")],
    ["a trade site the app does not have", (s) => (s.preferredTradeSite = "x")],
    ["widgets that are not a list", (s) => (s.widgets = {})],
    ["widgets that are missing", (s) => delete s.widgets],
    ["a widget that is not an object", (s) => s.widgets.push(7)],
    ["a widget without wmType", (s) => delete s.widgets[0].wmType],
    [
      "a widget with a wmType that is not text",
      (s) => (s.widgets[0].wmType = 1),
    ],
    [
      "a widget of a type the app does not have",
      (s) => s.widgets.push({ ...s.widgets[0], wmId: 99, wmType: "nope" }),
    ],
    [
      "no price-check widget",
      (s) =>
        (s.widgets = s.widgets.filter((w: Json) => w.wmType !== "price-check")),
    ],
    [
      "two price-check widgets",
      (s) => s.widgets.push({ ...widgetOf(s, "price-check"), wmId: 99 }),
    ],
    [
      "two widgets with the same wmId",
      (s) => (s.widgets[1].wmId = s.widgets[0].wmId),
    ],
    [
      "a price-check key that is missing",
      (s) => delete widgetOf(s, "price-check").hotkeyHold,
    ],
    [
      "a price-check value of the wrong kind",
      (s) => (widgetOf(s, "price-check").searchStatRange = "10"),
    ],
    [
      "a widget flag that is not text",
      (s) => widgetOf(s, "price-check").wmFlags.push(1),
    ],
    [
      "a widget that wants something else than show or hide",
      (s) => (widgetOf(s, "menu").wmWants = "maybe"),
    ],
    [
      "a widget anchor that is missing",
      (s) => delete widgetOf(s, "menu").anchor,
    ],
    [
      "a stash search entry that is not an object",
      (s) => (widgetOf(s, "stash-search").entries = [1]),
    ],
    [
      "a hotkey that is not a key combination",
      (s) => (s.overlayKey = "Ctrl + Nope"),
    ],
    [
      "a hotkey in a command that is not a key combination",
      (s) => (s.commands[0].hotkey = "constructor"),
    ],
    [
      "a hotkey of a widget that is not a key combination",
      (s) => (widgetOf(s, "price-check").hotkey = "Ctrl + Alt + Banana"),
    ],
  ])("refuses %s", (_name, change) => {
    expect(reasonOf(textOf(change))).toBe("invalid");
  });

  it("refuses a widget of an unknown type that has no anchor, and takes one that is not initialised yet", () => {
    const notepad = {
      wmId: 99,
      wmType: "notepad",
      wmTitle: "",
      wmWants: "hide",
      wmZorder: null,
    };
    expect(
      reasonOf(textOf((s) => s.widgets.push({ ...notepad, wmFlags: [] }))),
    ).toBe("invalid");
    expect(
      reasonOf(
        textOf((s) =>
          s.widgets.push({ ...notepad, wmFlags: ["uninitialized"] }),
        ),
      ),
    ).toBe("accepted");
  });

  it("takes the other price-check values of the kinds the app writes", () => {
    const accepted = (change: (saved: Json) => void) =>
      expect(reasonOf(textOf(change))).toBe("accepted");
    accepted((s) => (widgetOf(s, "price-check").showSeller = "ign"));
    accepted((s) => (widgetOf(s, "price-check").hotkey = null));
    accepted((s) => (widgetOf(s, "price-check").hotkey = ""));
    accepted((s) => (widgetOf(s, "price-check").hotkeyLocked = null));
    accepted((s) => (s.commands[0].hotkey = null));
    accepted((s) => (s.leagueId = "Standard"));
    accepted((s) =>
      s.widgets.push({ ...widgetOf(s, "stash-search"), wmId: 99 }),
    );
  });

  it("changes nothing when it refuses", () => {
    const current = defaultConfig();
    const before = JSON.stringify(current);
    reasonOf("nope", current);
    reasonOf(
      textOf((s) => delete s.widgets),
      current,
    );
    expect(JSON.stringify(current)).toBe(before);
  });
});

describe("values that would make the app act by itself", () => {
  const imageStrip = (result: Config) =>
    result.widgets.find((w) => w.wmType === "image-strip") as Json;

  it("drops pictures that are not a file name: a web address, a path", () => {
    const input = textOf((saved) => {
      widgetOf(saved, "image-strip").images = [
        { id: 1, url: "syndicate.jpg" },
        { id: 2, url: "https://example.com/x.png" },
        { id: 3, url: "//example.com/x.png" },
        { id: 4, url: "../../etc/passwd" },
        { id: 5, url: "a\\b.png" },
        { id: 6, url: "file:///etc/passwd" },
        { id: 7, url: "data:image/png;base64,AAAA" },
        { id: 8, url: "0123456789abcdef0123456789abcdef.png" },
      ];
    });
    const urls = imageStrip(
      text.configFromText(input, defaultConfig()),
    ).images.map((i: Json) => i.url);
    expect(urls).toEqual([
      "syndicate.jpg",
      "0123456789abcdef0123456789abcdef.png",
    ]);
  });

  it.each([
    "url(https://example.com/x.png)",
    "url(//example.com/x.png)",
    'image-set("https://example.com/x.png" 1x)',
    "u\\72l(https\\3a //example.com/x.png)",
  ])(
    "refuses an overlay background that loads a picture from elsewhere: %s",
    (background) => {
      expect(reasonOf(textOf((s) => (s.overlayBackground = background)))).toBe(
        "invalid",
      );
    },
  );

  // the app's own server forwards /proxy/<host>/ to the trade site with the user's login
  it.each([
    "url(/proxy/www.pathofexile.com/api/trade2/data/items)",
    "url(uploads/x.png)",
    "linear-gradient(red, blue)",
    "rgb(1, 2, 3) url(/config)",
  ])("refuses an overlay background that is not a plain colour: %s", (bg) => {
    expect(reasonOf(textOf((s) => (s.overlayBackground = bg)))).toBe("invalid");
  });

  it("takes an overlay background that is a colour", () => {
    for (const background of [
      "rgba(1, 2, 3, 0.5)",
      "rgb(0 0 0 / 50%)",
      "hsl(120deg 50% 50%)",
      "#123456",
      "transparent",
    ])
      expect(reasonOf(textOf((s) => (s.overlayBackground = background)))).toBe(
        "accepted",
      );
  });

  it("takes the built-in browser out of the shown state", () => {
    const input = textOf((saved) => {
      widgetOf(saved, "price-check").wmFlags.push("has-browser");
    });
    const flags = text
      .configFromText(input, defaultConfig())
      .widgets.find((w) => w.wmType === "price-check")!.wmFlags;
    expect(flags).not.toContain("has-browser");
    expect(flags).toContain("hide-on-blur");
  });

  it("does not need to change plain text that the app shows as text (notes, titles, commands)", () => {
    const html = '<img src="https://example.com/x" onerror="alert(1)">';
    const input = textOf((saved) => {
      saved.commands[0].text = html;
      widgetOf(saved, "image-strip").wmTitle = html;
    });
    const result = text.configFromText(input, defaultConfig());
    expect(result.commands[0].text).toBe(html);
    // the app renders them with {{ }}, not v-html
    const sources = fs
      .readdirSync(path.resolve(__dirname, "../../../src/web"), {
        recursive: true,
      })
      .map(String)
      .filter((f) => f.endsWith(".vue"));
    for (const file of sources) {
      const body = fs.readFileSync(
        path.resolve(__dirname, "../../../src/web", file),
        "utf8",
      );
      expect(body, file).not.toContain("v-html");
    }
  });
});

describe("texts that would break the app at the next start", () => {
  it.each<[string, (saved: Json) => void]>([
    [
      "a price-check widget marked as not initialised, without its fields",
      (s) => {
        const priceCheck = widgetOf(s, "price-check");
        for (const key of Object.keys(priceCheck))
          if (!key.startsWith("wm")) delete priceCheck[key];
        priceCheck.wmFlags = ["uninitialized"];
      },
    ],
    [
      "an empty hold key of the price check",
      (s) => (widgetOf(s, "price-check").hotkeyHold = ""),
    ],
    [
      "no hold key of the price check",
      (s) => (widgetOf(s, "price-check").hotkeyHold = null),
    ],
    [
      "a hold key of the price check that is not Ctrl or Alt",
      (s) => (widgetOf(s, "price-check").hotkeyHold = "Shift"),
    ],
    [
      "a stopwatch key that is a number",
      (s) =>
        s.widgets.push({
          wmId: 99,
          wmType: "timer",
          wmTitle: "",
          wmWants: "hide",
          wmZorder: null,
          wmFlags: [],
          anchor: { pos: "cc", x: 50, y: 50 },
          toggleKey: 5,
          resetKey: null,
        }),
    ],
    // an exclusive window that is shown stops every save
    [
      "the menu as an exclusive window",
      (s) => (widgetOf(s, "menu").wmZorder = "exclusive"),
    ],
    [
      "the settings as a window that is not exclusive",
      (s) => (widgetOf(s, "settings").wmZorder = 3),
    ],
    [
      "a window order that is other text",
      (s) => (widgetOf(s, "menu").wmZorder = "top"),
    ],
  ])("refuses %s", (_name, change) => {
    expect(reasonOf(textOf(change))).toBe("invalid");
  });

  it("takes only the base fields of a widget that is not initialised yet: it fills in the rest when it first shows", () => {
    const input = textOf((s) =>
      s.widgets.push({
        wmId: 99,
        wmType: "stash-search",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: null,
        wmFlags: ["uninitialized"],
        enableHotkeys: true,
        entries: 5,
      }),
    );
    const result = text.configFromText(input, defaultConfig());
    expect(result.widgets.find((w) => w.wmId === 99)).toEqual({
      wmId: 99,
      wmType: "stash-search",
      wmTitle: "",
      wmWants: "hide",
      wmZorder: null,
      wmFlags: ["uninitialized"],
    });
  });
});

describe("prototype keys", () => {
  const PAYLOAD = '{"polluted":true}';

  /** The export with `key` added to the top level, to every widget and to every command. */
  const withKey = (key: string, saved = textOf(() => {})) =>
    saved
      .replace(/^\{/, `{"${key}":${PAYLOAD},`)
      .split('{"wmId"')
      .join(`{"${key}":${PAYLOAD},"wmId"`)
      .split('{"text"')
      .join(`{"${key}":${PAYLOAD},"text"`);

  it.each(["__proto__", "constructor", "prototype"])(
    "%s anywhere in the text changes no prototype and is not in the result",
    (key) => {
      const input = withKey(key);
      expect(input.split(`"${key}"`).length).toBeGreaterThan(10);
      const result = text.configFromText(input, defaultConfig());
      expect(({} as Json).polluted).toBeUndefined();
      const walk = (value: unknown): void => {
        if (value && typeof value === "object") {
          expect(Object.hasOwn(value, key)).toBe(false);
          Object.values(value).forEach(walk);
        }
      };
      walk(result);
      expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    },
  );

  it("changes no prototype in the steps that upgrade an old version", () => {
    const input = withKey(
      "__proto__",
      textOf((saved) => {
        saved.configVersion = 3;
      }),
    );
    reasonOf(input);
    expect(({} as Json).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
});

describe("the list of languages", () => {
  it("is the list of the language folders of the game data", () => {
    const folders = fs
      .readdirSync(path.resolve(__dirname, "../../../public/data"), {
        withFileTypes: true,
      })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    expect([...text.LANGUAGES].sort()).toEqual(folders);
  });
});

describe("remembered stat values", () => {
  const choicesOf = (config: Config) =>
    (config.widgets.find((w) => w.wmType === "price-check") as Json)
      .statRollChoices;

  it("go out with the export and come back with the import", () => {
    const config = defaultConfig();
    const choices = {
      "# to Accuracy Rating": "exact",
      "+# to Strength": "tier",
    };
    (
      config.widgets.find((w) => w.wmType === "price-check") as Json
    ).statRollChoices = choices;

    const back = text.configFromText(
      text.configToText(config),
      defaultConfig(),
    );
    expect(choicesOf(back)).toEqual(choices);
  });

  it("are refused when they are not a record, and lose the forbidden keys", () => {
    for (const value of [["exact"], null, "exact", 5]) {
      expect(
        reasonOf(
          textOf((s) => (widgetOf(s, "price-check").statRollChoices = value)),
        ),
      ).toBe("invalid");
    }
    const input = textOf(
      (s) =>
        (widgetOf(s, "price-check").statRollChoices = { a: "exact", b: 5 }),
    ).replace(
      '"a":"exact"',
      '"__proto__":"tier","constructor":"exact","a":"exact"',
    );
    expect(input).toContain('"__proto__"');
    expect(choicesOf(text.configFromText(input, defaultConfig()))).toEqual({
      a: "exact",
      b: 5,
    });
  });
});

describe("tick rules", () => {
  it("go out with the export and come back with the import", () => {
    const config = defaultConfig();
    const tickRules = [
      { stat: "+# to Strength", action: "tick", category: "Wand" },
    ];
    (config.widgets.find((w) => w.wmType === "price-check") as Json).tickRules =
      tickRules;

    const back = text.configFromText(
      text.configToText(config),
      defaultConfig(),
    );
    expect(back.widgets.find((w) => w.wmType === "price-check")).toMatchObject({
      tickRules,
    });
  });
});
