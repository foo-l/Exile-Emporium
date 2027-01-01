/**
 * Config upgrades: a config.json saved by an earlier version, of this fork or
 * of upstream, loads with the user's settings kept, missing keys filled and
 * screen OCR off unless the user had turned it on.
 */
import fc from "fast-check";
import fs from "fs";
import path from "path";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { Host } from "@/web/background/IPC";
import type { Config } from "@/web/Config";

// The version defaultConfig() has; a new upgrade step raises it here too.
const LATEST = 64;

// vitest.setup.ts mocks Config.ts for every test file; these tests need the real one.
vi.unmock("@/web/Config");

/** A saved file: untyped JSON. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Saved = Record<string, any>;

const readSaved = (name: string): Saved =>
  JSON.parse(fs.readFileSync(path.join(__dirname, name), "utf8"));
const upstreamV35 = readSaved("upstream-v35.json");
const v22 = readSaved("v22.json");

/**
 * upstream-v35.json as if saved at `version`. A field set to undefined is left out.
 * A fork config past 36 also has screenOcrEnabled, which the fork's step 37 writes.
 */
function savedAt(
  version: number,
  changes: Saved = {},
  widgetChanges: Record<string, Saved> = {},
): Saved {
  return {
    ...upstreamV35,
    ...changes,
    configVersion: version,
    widgets: upstreamV35.widgets.map((w: Saved) => ({
      ...w,
      ...widgetChanges[w.wmType],
    })),
  };
}

// Upstream used 36 for its FilterBlade key; the fork had used 36-41 for its own steps.
const upstreamV36 = savedAt(
  36,
  {},
  { "item-check": { filterBladeKey: "Alt + F" } },
);
const FORK_V41 = {
  itemCopyMode: "plain",
  screenOcrEnabled: true,
  screenOcrLanguage: "de",
  windowTitle: "Path of Exile 2",
};
const forkV41 = savedAt(41, FORK_V41, {
  "item-check": { filterBladeKey: "Alt + F" },
});

/** Starts Config.ts afresh, as the app does, with `saved` as the text of config.json. */
async function boot(saved: string | null) {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.mocked(Host.getConfig).mockResolvedValueOnce(saved);
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  const config = await import("@/web/Config");
  // updateConfig sets the page font size. Stubbed after the imports: vue uses `document` when it loads.
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
  await config.initConfig();
  return config;
}

/** `config` without the keys step 43 removes. */
function withoutClipboardOptions(config: Saved): Saved {
  const { restoreClipboard: _, ...rest } = config;
  return {
    ...rest,
    clipboardReadDelay: 150,
    widgets: config.widgets.map((w: Saved) => {
      const { initialDelay: __, ...widget } = w;
      return widget;
    }),
  };
}

/** `widgets`, the price check one with the fields steps 47, 49, 50, 56 and 62 set, and after them the widgets steps 45, 48 and 53 add. */
async function withRates(widgets: Saved[]): Promise<Saved[]> {
  const added = (type: string) =>
    defaults().then((d) => d.widgets.find((w) => w.wmType === type)!);
  const lastId = Math.max(...widgets.map((w) => w.wmId));
  return [
    ...widgets.map((w) =>
      w.wmType === "price-check"
        ? {
            ...w,
            statRollChoices: {},
            tickRules: [],
            timelessSockets: [],
            timelessWanted: "",
            showItemCheck: true,
            defaultAllSelected: true,
            alwaysShowTier: true,
            bulkApi: false,
            bulkApiHintShow: 10,
          }
        : w,
    ),
    { ...(await added("currency-rates")), wmId: lastId + 1 },
    { ...(await added("saved-searches")), wmId: lastId + 2 },
    { ...(await added("campaign-rewards")), wmId: lastId + 3 },
  ];
}

/** The config `saved` upgrades to. Fails if the upgrade gave up and used the defaults. */
async function upgrade(saved: Saved): Promise<Config> {
  const { AppConfig } = await boot(JSON.stringify(saved));
  expect(console.warn).not.toHaveBeenCalled();
  return JSON.parse(JSON.stringify(AppConfig()));
}

const defaults = async () => (await import("@/web/Config")).defaultConfig();
const widget = (config: Config, type: string) =>
  config.widgets.find((w) => w.wmType === type);

/** isTemporary true sends the save to another file, so config.json is kept. */
const saveEvent = (
  isTemporary: boolean,
  contents: unknown = expect.any(String),
) => ({
  name: "CLIENT->MAIN::save-config",
  payload: { contents, isTemporary },
});

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  await boot(null);
}, 60_000);

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(Host.sendEvent).mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe("loading config.json", () => {
  it("with no config.json the app starts on the defaults and saves to config.json", async () => {
    const { AppConfig, defaultConfig, saveConfig } = await boot(null);
    expect(AppConfig()).toEqual(defaultConfig());

    saveConfig();
    expect(Host.sendEvent).toHaveBeenLastCalledWith(saveEvent(false));
  });

  it.each(["{}", "[]", "null", '{"configVersion":41,"widg'])(
    "saved text %s gives the defaults and keeps config.json",
    async (text) => {
      const { AppConfig, defaultConfig, saveConfig } = await boot(text);
      expect(AppConfig()).toEqual(defaultConfig());
      expect(console.warn).toHaveBeenCalled();

      saveConfig();
      expect(Host.sendEvent).toHaveBeenLastCalledWith(saveEvent(true));
    },
  );

  it("a config without configVersion gives the defaults and keeps config.json", async () => {
    const { AppConfig, defaultConfig, saveConfig } = await boot(
      JSON.stringify({ ...upstreamV35, configVersion: undefined }),
    );
    expect(AppConfig()).toEqual(defaultConfig());

    saveConfig();
    expect(Host.sendEvent).toHaveBeenLastCalledWith(saveEvent(true));
  });

  it("a config from a newer version keeps its version and unknown keys and saves to config.json", async () => {
    const saved = {
      ...withoutClipboardOptions(
        savedAt(41, FORK_V41, {
          "price-check": {
            tickRules: [],
            timelessSockets: [],
            timelessWanted: "",
          },
        }),
      ),
      configVersion: LATEST,
      consoleStream: false,
      chatKey: "Enter",
      priceCheckHistory: null,
      largeControls: false,
      wornItems: {},
      lootFilterPath: "",
      gamepadPriceCheck: [],
      futureFlag: 7,
    };
    const { AppConfig, saveConfig } = await boot(JSON.stringify(saved));
    expect(AppConfig()).toEqual(saved);

    saveConfig();
    expect(Host.sendEvent).toHaveBeenLastCalledWith(
      saveEvent(false, expect.stringContaining('"futureFlag":7')),
    );
  });
});

describe("the default config", () => {
  it("marks only map modifiers that the Path of Exile 2 stat data has", async () => {
    const stats = fs.readFileSync(
      path.join(__dirname, "../../../public/data/en/stats.ndjson"),
      "utf8",
    );
    const itemCheck = (await defaults()).widgets.find(
      (w) => w.wmType === "item-check",
    ) as unknown as { maps: { selectedStats: Array<{ matcher: string }> } };
    const marks = itemCheck.maps.selectedStats.map((stat) => stat.matcher);

    expect(marks.length).toBeGreaterThan(0);
    expect(marks.filter((matcher) => !stats.includes(`"${matcher}"`))).toEqual(
      [],
    );
  });
});

describe("upgrading a saved config", () => {
  it("v43 gets the 1.0 name of the shipped Burning Ground search and keeps the user's own searches", async () => {
    const saved = structuredClone(await defaults()) as unknown as {
      configVersion: number;
      widgets: Array<{ wmTitle: string; entries: Array<{ text: string }> }>;
    };
    saved.configVersion = 43;
    saved.widgets.find((w) => w.wmTitle === "Map rolling")!.entries = [
      '"Increased Pack Size"',
      '"Additional Packs"',
      '"Burning Ground"',
      '"Burning Ground|Chilled Ground"',
    ].map((text, id) => ({ id, name: "", text, hotkey: null }));

    const upgraded = (await upgrade(saved)) as unknown as typeof saved;

    expect(
      upgraded.widgets
        .find((w) => w.wmTitle === "Map rolling")!
        .entries.map((entry) => entry.text)
        .slice(2),
    ).toEqual(['"Ignited Ground"', '"Burning Ground|Chilled Ground"']);
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("v53 stopwatches record no splits and show no map session; a record of best times edited by hand keeps its usable entries", async () => {
    const saved = structuredClone(await defaults()) as unknown as {
      configVersion: number;
      widgets: Array<Record<string, unknown>>;
    };
    const stopwatch = {
      wmId: 99,
      wmType: "timer",
      wmTitle: "",
      wmWants: "hide",
      wmZorder: null,
      wmFlags: [],
      anchor: { pos: "cc", x: 50, y: 50 },
      toggleKey: "F6",
      resetKey: null,
    };
    saved.configVersion = 53;
    saved.widgets.push(stopwatch);
    const upgraded = (await upgrade(saved)) as unknown as typeof saved;
    expect(upgraded.widgets.at(-1)).toEqual({
      ...stopwatch,
      recordSplits: false,
      splitBests: {},
      showMapSession: false,
    });

    upgraded.widgets.at(-1)!.recordSplits = true;
    upgraded.widgets.at(-1)!.splitBests = { g1_2: 5000, g1_3: "x" };
    const again = (await upgrade(upgraded)) as unknown as typeof saved;
    expect(again.widgets.at(-1)).toMatchObject({
      recordSplits: true,
      splitBests: { g1_2: 5000 },
    });
  });

  it("v44 gains the currency rates widget once and keeps one the user already has", async () => {
    const saved = structuredClone(await defaults()) as unknown as {
      configVersion: number;
      widgets: Array<{ wmId: number; wmType: string; anchor?: { x: number } }>;
    };
    saved.configVersion = 44;
    const added = saved.widgets.find((w) => w.wmType === "currency-rates")!;
    saved.widgets = saved.widgets.filter((w) => w !== added);

    const upgraded = (await upgrade(saved)) as unknown as typeof saved;
    const rates = upgraded.widgets.filter((w) => w.wmType === "currency-rates");
    expect(rates).toEqual([{ ...added, wmId: expect.any(Number) }]);
    expect(upgraded.configVersion).toBe(LATEST);

    const own = { ...rates[0], anchor: { ...rates[0].anchor!, x: 7 } };
    const kept = {
      ...upgraded,
      configVersion: 44,
      widgets: [...upgraded.widgets.slice(0, -1), own],
    };
    expect(((await upgrade(kept)) as unknown as typeof saved).widgets).toEqual(
      kept.widgets,
    );
  });

  it("v45 gets the price check history switched off", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 45;
    delete saved.priceCheckHistory;

    const upgraded = await upgrade(saved);
    expect(upgraded.priceCheckHistory).toBeNull();
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("v46 gets an empty statRollChoices", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 46;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    delete priceCheck.statRollChoices;

    const upgraded = (await upgrade(saved)) as unknown as Saved;
    expect(
      upgraded.widgets.find((w: Saved) => w.wmType === "price-check")
        ?.statRollChoices,
    ).toEqual({});
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("remembered stat values are kept, at 47 and by the step from 46", async () => {
    for (const configVersion of [46, 47]) {
      const saved = structuredClone(await defaults()) as unknown as Saved;
      saved.configVersion = configVersion;
      const choices = {
        "# to Accuracy Rating": "exact",
        "+# to Strength": "tier",
      };
      saved.widgets.find(
        (w: Saved) => w.wmType === "price-check",
      )!.statRollChoices = choices;

      const upgraded = (await upgrade(saved)) as unknown as Saved;
      expect(
        upgraded.widgets.find((w: Saved) => w.wmType === "price-check")
          ?.statRollChoices,
      ).toEqual(choices);
    }
  });

  it("v52 gets an empty list of tick rules; damaged rules are dropped on load", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 52;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    delete priceCheck.tickRules;
    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "price-check")).toMatchObject({ tickRules: [] });
    expect(upgraded.configVersion).toBe(LATEST);

    const good = { stat: "+# to Strength", action: "tick", category: "Wand" };
    saved.configVersion = LATEST;
    priceCheck.tickRules = [good, "oops", { ...good, action: "other" }];
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      tickRules: [good],
    });
  });

  it("a damaged price check history is switched off or cut to five on load", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.priceCheckHistory = "oops";
    expect((await upgrade(saved)).priceCheckHistory).toBeNull();

    saved.priceCheckHistory = [
      7,
      ...Array.from({ length: 50 }, (_, i) => ({
        text: `t${i}`,
        name: `n${i}`,
        time: i,
      })),
    ];
    const kept = (await upgrade(saved)).priceCheckHistory;
    expect(kept?.map((e) => e.text)).toEqual(["t0", "t1", "t2", "t3", "t4"]);
  });

  it("v61 gets the bulk exchange option, off, with ten notices", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 61;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    delete priceCheck.bulkApi;
    delete priceCheck.bulkApiHintShow;
    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "price-check")).toMatchObject({
      bulkApi: false,
      bulkApiHintShow: 10,
    });
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("an upstream config that chose bulk listings keeps the choice and the used-up notices", async () => {
    const upstreamV38 = savedAt(
      38,
      {},
      { "price-check": { bulkApi: true, bulkApiHintShow: 0 } },
    );
    expect(widget(await upgrade(upstreamV38), "price-check")).toMatchObject({
      bulkApi: true,
      bulkApiHintShow: 0,
    });
  });

  it("v56 gets large controls, off", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 56;
    delete saved.largeControls;
    const upgraded = await upgrade(saved);
    expect(upgraded.largeControls).toBe(false);
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("v59 gets no loot filter path", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 59;
    delete saved.lootFilterPath;
    const upgraded = await upgrade(saved);
    expect(upgraded.lootFilterPath).toBe("");
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("v58 gets no kept items; damaged ones are dropped on load", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 58;
    delete saved.wornItems;
    const upgraded = await upgrade(saved);
    expect(upgraded.wornItems).toEqual({});
    expect(upgraded.configVersion).toBe(LATEST);

    const belt = { text: "Item Class: Belts", name: "Belt", time: 1 };
    saved.configVersion = LATEST;
    saved.wornItems = { belt: ["oops", belt], tail: [belt], ring: 7 };
    expect((await upgrade(saved)).wornItems).toEqual({ belt: [belt] });
  });

  it("v47 gains the saved searches widget, hidden and empty", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 47;
    saved.widgets = saved.widgets.filter(
      (w: Saved) => w.wmType !== "saved-searches",
    );

    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "saved-searches")).toMatchObject({
      wmWants: "hide",
      searches: [],
    });
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("v48 shows the item check buttons in the price check, unless turned off", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 48;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    delete priceCheck.showItemCheck;
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      showItemCheck: true,
    });

    priceCheck.showItemCheck = false;
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      showItemCheck: false,
    });
  });

  it("v49 starts a price check with the modifiers ticked; a later choice is kept", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 49;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    priceCheck.defaultAllSelected = false;
    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "price-check")).toMatchObject({
      defaultAllSelected: true,
    });
    expect(upgraded.configVersion).toBe(LATEST);

    saved.configVersion = 50;
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      defaultAllSelected: false,
    });
  });

  it("v62 shows the tier of every modifier; a later choice is kept", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 62;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    expect(priceCheck.alwaysShowTier).toBe(true);
    priceCheck.alwaysShowTier = false;
    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "price-check")).toMatchObject({
      alwaysShowTier: true,
    });
    expect(upgraded.configVersion).toBe(LATEST);

    saved.configVersion = 63;
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      alwaysShowTier: false,
    });
  });

  it("v63 gets empty Timeless Jewel choices; later ones are kept", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 63;
    const priceCheck = saved.widgets.find(
      (w: Saved) => w.wmType === "price-check",
    )!;
    delete priceCheck.timelessSockets;
    delete priceCheck.timelessWanted;
    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "price-check")).toMatchObject({
      timelessSockets: [],
      timelessWanted: "",
    });
    expect(upgraded.configVersion).toBe(LATEST);

    Object.assign(priceCheck, {
      timelessSockets: [21984],
      timelessWanted: "Firedancer",
    });
    saved.configVersion = 64;
    expect(widget(await upgrade(saved), "price-check")).toMatchObject({
      timelessSockets: [21984],
      timelessWanted: "Firedancer",
    });
  });

  it("v50 gets the longer stash searches in place of a list still as shipped, and room for them", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    saved.configVersion = 50;
    const shipped = (texts: string[]) =>
      texts.map((text, id) => ({ id, name: "", text, hotkey: null }));
    const mapRolling = shipped([
      '"Increased Pack Size"',
      '"Additional Packs"',
      '"Ignited Ground"',
      '"Less Recovery Rate"',
    ]);
    const stash = (title: string, entries: Saved[], x: number): Saved => ({
      ...saved.widgets.find((w: Saved) => w.wmType === "stash-search"),
      wmTitle: title,
      anchor: { pos: "tl", x, y: 46 },
      entries,
    });
    const withKey = [
      { ...mapRolling[0], hotkey: "F2" },
      ...mapRolling.slice(1),
    ];
    saved.widgets = [
      ...saved.widgets.filter((w: Saved) => w.wmType !== "stash-search"),
      stash("as shipped", mapRolling, 35),
      stash("moved", structuredClone(mapRolling), 10),
      stash("own key", withKey, 35),
      stash("own list", shipped(["Currency", '"Waystone Tier"']), 55),
    ];

    const upgraded = await upgrade(saved);
    const { MAP_ROLLING } = await import("@/web/stash-search/defaults");
    const titled = (title: string) =>
      upgraded.widgets.find((w) => w.wmTitle === title) as unknown as Saved;

    expect(titled("as shipped").entries).toEqual(MAP_ROLLING());
    expect(titled("as shipped").anchor).toEqual({ pos: "tl", x: 35, y: 6 });
    expect(titled("moved").entries).toEqual(MAP_ROLLING());
    expect(titled("moved").anchor).toEqual({ pos: "tl", x: 10, y: 46 });
    expect(titled("own key").entries).toEqual(withKey);
    expect(titled("own list").entries).toHaveLength(2);
    expect(upgraded.configVersion).toBe(LATEST);
  });

  it("damaged saved searches are dropped on load", async () => {
    const saved = structuredClone(await defaults()) as unknown as Saved;
    const good = {
      time: 1,
      league: "Standard",
      request: { query: {} },
      name: "Bow",
      stats: ["+80 to maximum Life"],
      checks: [],
    };
    saved.widgets.find((w: Saved) => w.wmType === "saved-searches").searches = [
      good,
      { ...good, request: null },
      "oops",
    ];

    const upgraded = await upgrade(saved);
    expect(widget(upgraded, "saved-searches")).toMatchObject({
      searches: [good],
    });
  });

  it("the current default config upgrades to itself", async () => {
    expect(await upgrade(await defaults())).toEqual(await defaults());
  });

  it.each([
    ["upstream v35", upstreamV35],
    ["upstream v36", upstreamV36],
    ["fork v41", forkV41],
  ])("upgrading %s twice gives the same config as once", async (_, saved) => {
    const once = await upgrade(saved);
    expect(await upgrade(once)).toEqual(once);
  });

  it("upstream v35 keeps the user's settings, gains the fork's keys and leaves OCR off", async () => {
    const config = await upgrade(upstreamV35);
    const upgraded = withoutClipboardOptions(upstreamV35);
    expect(config).toEqual({
      ...upgraded,
      configVersion: LATEST,
      consoleStream: false,
      largeControls: false,
      priceCheckHistory: null,
      wornItems: {},
      lootFilterPath: "",
      gamepadPriceCheck: [],
      itemCopyMode: "plain",
      screenOcrEnabled: false,
      screenOcrLanguage: "auto",
      chatKey: "Enter",
      // upstream's default title; empty means find the game window
      windowTitle: "",
      widgets: await withRates(
        upgraded.widgets.map((w: Saved) =>
          w.wmType === "item-check" ? { ...w, filterBladeKey: null } : w,
        ),
      ),
    });
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(Object.keys(await defaults())),
    );
  });

  it("upstream v35 gives the host Ctrl + D for price check, OCR off and Enter for chat", async () => {
    const { pushHostConfig } = await boot(JSON.stringify(upstreamV35));
    pushHostConfig();
    expect(Host.sendEvent).toHaveBeenLastCalledWith({
      name: "CLIENT->MAIN::update-host-config",
      payload: expect.objectContaining({
        shortcuts: expect.arrayContaining([
          {
            shortcut: "Ctrl + D",
            action: {
              type: "copy-item",
              target: "price-check",
              focusOverlay: false,
            },
            keepModKeys: true,
          },
        ]),
        itemCopyMode: "plain",
        screenOcrEnabled: false,
        screenOcrLanguage: "de",
        chatKey: "Enter",
        windowTitle: "",
        clipboardReadDelay: 150,
      }),
    });
    expect(vi.mocked(Host.sendEvent).mock.lastCall?.[0]).not.toHaveProperty(
      "payload.restoreClipboard",
    );
  });

  it("upstream v36 keeps its FilterBlade key and leaves OCR off", async () => {
    const config = await upgrade(upstreamV36);
    expect(widget(config, "item-check")).toHaveProperty(
      "filterBladeKey",
      "Alt + F",
    );
    expect(config.screenOcrEnabled).toBe(false);
  });

  it("an upstream config numbered 37 does not turn OCR on and gets Enter for chat", async () => {
    const config = await upgrade(savedAt(37));
    expect(config.screenOcrEnabled).not.toBe(true);
    expect(config.chatKey).toBe("Enter");
    expect(config.itemCopyMode).toBe("plain");
    expect(config.windowTitle).toBe("");
  });

  it("an upstream config numbered 37 gets every missing key, with OCR off", async () => {
    const config = await upgrade(savedAt(37));
    expect(config.screenOcrEnabled).toBe(false);
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(Object.keys(await defaults())),
    );
  });

  it("fork v41 keeps the user's copy mode, OCR choice and language, window title and FilterBlade key", async () => {
    expect(await upgrade(forkV41)).toEqual({
      ...withoutClipboardOptions(forkV41),
      configVersion: LATEST,
      consoleStream: false,
      largeControls: false,
      priceCheckHistory: null,
      wornItems: {},
      lootFilterPath: "",
      gamepadPriceCheck: [],
      chatKey: "Enter",
      widgets: await withRates(withoutClipboardOptions(forkV41).widgets),
    });
  });

  // One clipboard read per press: restoring the clipboard read it a second time.
  it.each([
    [true, 49, 150],
    [false, 300, 300],
    [true, undefined, 150],
  ])(
    "v42 restoreClipboard %s and price check initialDelay %j give clipboardReadDelay %i and no restore option",
    async (restoreClipboard, initialDelay, expected) => {
      const config = await upgrade(
        savedAt(
          42,
          { restoreClipboard, chatKey: "Enter", screenOcrEnabled: false },
          { "price-check": { initialDelay } },
        ),
      );
      expect(config.clipboardReadDelay).toBe(expected);
      expect(config).not.toHaveProperty("restoreClipboard");
      expect(widget(config, "price-check")).not.toHaveProperty("initialDelay");
    },
  );

  it.each([
    [35, "advanced", "plain"],
    [36, "plain", "plain"],
    [36, "advanced", "advanced"],
    [40, "foo", "plain"],
  ])("v%i itemCopyMode %j becomes %j", async (version, mode, expected) => {
    const config = await upgrade(savedAt(version, { itemCopyMode: mode }));
    expect(config.itemCopyMode).toBe(expected);
  });

  // Before v39 the game's default titles were saved; v39 empties them to find the window automatically.
  it.each([
    [38, "Path of Exile", ""],
    [38, "Path of Exile 2", ""],
    [38, "Path of Exile 2 (GFN)", "Path of Exile 2 (GFN)"],
    [39, "Path of Exile", "Path of Exile"],
    [39, "Path of Exile 2", "Path of Exile 2"],
  ])("v%i windowTitle %j becomes %j", async (version, title, expected) => {
    const config = await upgrade(
      savedAt(version, { windowTitle: title, screenOcrEnabled: false }),
    );
    expect(config.windowTitle).toBe(expected);
  });

  it.each([
    [40, "it", "auto"],
    [40, "de", "de"],
  ])(
    "v%i screenOcrLanguage %j becomes %j",
    async (version, language, expected) => {
      const config = await upgrade(
        savedAt(version, {
          screenOcrLanguage: language,
          screenOcrEnabled: false,
        }),
      );
      expect(config.screenOcrLanguage).toBe(expected);
    },
  );
});

describe("upgrading an old config", () => {
  const SINGLE_WIDGETS = [
    "settings",
    "price-check",
    "item-check",
    "delve-grid",
    "library",
    "currency-rates",
    "campaign-rewards",
  ];

  /** Every widget id is unique and each single-instance widget is there once. */
  function expectWidgetsValid(config: Config) {
    const ids = config.widgets.map((w) => w.wmId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const type of SINGLE_WIDGETS) {
      expect(config.widgets.filter((w) => w.wmType === type)).toHaveLength(1);
    }
  }

  it("v22 (v0.7.0) loses the filter generator and gains one XP tracker and one library", async () => {
    const config = await upgrade(v22);
    expectWidgetsValid(config);
    const types = config.widgets.map((w) => w.wmType);
    expect(types).not.toContain("filter-generator");
    expect(types.filter((t) => t === "experience-tracker")).toHaveLength(1);
    // v23 puts the settings icon first in the widget menu
    expect(types[0]).toBe("settings");
  });

  it("v22 keeps the user's price check hotkey, gets every missing key and leaves OCR off", async () => {
    const config = await upgrade(v22);
    const { TipsFrequency } = await import("@/web/Config");
    expect(config).toMatchObject({
      configVersion: LATEST,
      consoleStream: false,
      largeControls: false,
      priceCheckHistory: null,
      wornItems: {},
      lootFilterPath: "",
      gamepadPriceCheck: [],
      clipboardReadDelay: 150,
      itemCopyMode: "plain",
      screenOcrEnabled: false,
      screenOcrLanguage: "auto",
      chatKey: "Enter",
      windowTitle: "",
      hideOverlayOnBlur: false,
      readClientLog: false,
      // v29 turned tips off for everyone who upgraded
      tipsFrequency: TipsFrequency.Never,
    });
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(Object.keys(await defaults())),
    );
    expect(widget(config, "price-check")).toMatchObject({
      hotkey: "C",
      hotkeyHold: "Ctrl",
      listingType: "securable",
      defaultCurrency: null,
      coreCurrency: "exalted",
      savedAugments: {},
    });
    expect(widget(config, "library")).toMatchObject({
      selectedProfile: "chaos",
      profiles: { chaos: { modOpts: { generation: true } } },
    });
  });

  it("v32 (v0.15.5) gets the library profile, saved augments and hideOverlayOnBlur", async () => {
    const config = await upgrade(
      savedAt(
        32,
        { hideOverlayOnBlur: undefined },
        {
          "library": {
            selectedProfile: undefined,
            profiles: { chaos: { modOpts: { name: true } } },
          },
          "price-check": { savedAugments: undefined },
        },
      ),
    );
    expect(widget(config, "library")).toMatchObject({
      selectedProfile: "chaos",
      profiles: { chaos: { modOpts: { name: true, generation: true } } },
    });
    expect(widget(config, "price-check")).toHaveProperty("savedAugments", {});
    expect(config.hideOverlayOnBlur).toBe(false);
  });

  it("a config saved at any version from 16 to 36 upgrades to the latest version with valid widgets, OCR off and no console stream", async () => {
    const saved = fc.oneof(
      // 16 is the version of the first release, v0.0.1
      fc.record({
        base: fc.constant(v22),
        version: fc.integer({ min: 16, max: 29 }),
      }),
      // from 30 the config has a library widget, so start from upstream v35
      fc.record({
        base: fc.constant(upstreamV35),
        version: fc.integer({ min: 30, max: 36 }),
      }),
    );
    const windowTitle = fc.oneof(
      fc.constantFrom("", "Path of Exile", "Path of Exile 2"),
      fc.string(),
    );
    const itemCopyMode = fc.option(
      fc.oneof(fc.constantFrom("plain", "advanced"), fc.string()),
    );

    await fc.assert(
      fc.asyncProperty(
        saved,
        windowTitle,
        itemCopyMode,
        async ({ base, version }, title, mode) => {
          const config = await upgrade({
            ...base,
            configVersion: version,
            windowTitle: title,
            itemCopyMode: mode ?? undefined,
          });
          expectWidgetsValid(config);
          expect(config.configVersion).toBe(LATEST);
          expect(config.screenOcrEnabled).toBe(false);
          expect(config.consoleStream).toBe(false);
          expect(config.chatKey).toBe("Enter");
          expect(config.windowTitle).toBe(
            ["Path of Exile", "Path of Exile 2"].includes(title) ? "" : title,
          );
          expect(config.itemCopyMode).toBe(
            version === 36 && mode === "advanced" ? "advanced" : "plain",
          );
        },
      ),
      { numRuns: 25 },
    );
  }, 30_000);
});
