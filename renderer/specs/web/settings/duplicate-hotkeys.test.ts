/** Keys that main would refuse to register twice, found in the config being edited. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Config } from "@/web/Config";
import type { ItemCheckWidget } from "@/web/item-check/widget";
import type { StashSearchWidget } from "@/web/stash-search/widget";

// vitest.setup.ts mocks Config.ts for every test file; these tests need the real one.
vi.unmock("@/web/Config");

let defaults: () => Config;
let duplicateHotkeys: (config: Config) => Set<string>;

beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  defaults = (await import("@/web/Config")).defaultConfig;
  duplicateHotkeys = (await import("@/web/settings/duplicate-hotkeys"))
    .duplicateHotkeys;
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
}, 60_000);

afterAll(() => {
  vi.unstubAllGlobals();
});

function widgetOf<T>(config: Config, type: string): T {
  return config.widgets.find((w) => w.wmType === type) as unknown as T;
}

describe("the XP tracker's show/hide key", () => {
  it("is registered as a widget action when it is set, and not before", async () => {
    const { shortcutActions } = await import("@/web/Config");
    const config = defaults();
    const targets = () =>
      shortcutActions(config).filter(
        (a) =>
          a.action.type === "trigger-event" &&
          a.action.target === "experience-tracker",
      );
    expect(targets()).toEqual([]);

    widgetOf<{ toggleKey?: string | null }>(
      config,
      "experience-tracker",
    ).toggleKey = "F8";
    expect(targets()).toEqual([
      {
        shortcut: "F8",
        action: { type: "trigger-event", target: "experience-tracker" },
        keepModKeys: true,
      },
    ]);
  });

  it("counts as a duplicate of the overlay key", () => {
    const config = defaults();
    widgetOf<{ toggleKey?: string | null }>(
      config,
      "experience-tracker",
    ).toggleKey = config.overlayKey;
    expect([...duplicateHotkeys(config)]).toEqual([config.overlayKey]);
  });
});

describe("duplicateHotkeys", () => {
  it("finds none in the default config", () => {
    expect([...duplicateHotkeys(defaults())]).toEqual([]);
  });

  it("finds a widget key that repeats the overlay key", () => {
    const config = defaults();
    widgetOf<ItemCheckWidget>(config, "item-check").wikiKey = config.overlayKey;
    expect([...duplicateHotkeys(config)]).toEqual([config.overlayKey]);
  });

  it("reads the price check key as its hold key plus its key", () => {
    const config = defaults();
    const check = widgetOf<{ hotkeyHold: string; hotkey: string }>(
      config,
      "price-check",
    );
    widgetOf<ItemCheckWidget>(config, "item-check").poedbKey =
      `${check.hotkeyHold} + ${check.hotkey}`;
    expect([...duplicateHotkeys(config)]).toEqual([
      `${check.hotkeyHold} + ${check.hotkey}`,
    ]);
  });

  it("finds a chat command and a stopwatch key that share a key", () => {
    const config = defaults();
    config.commands = [{ text: "/hideout", hotkey: "F9", send: true }];
    const timer = {
      wmType: "timer",
      wmId: 99,
      toggleKey: "F9",
      resetKey: null,
    } as unknown as Config["widgets"][number];
    config.widgets = [...config.widgets, timer];
    expect([...duplicateHotkeys(config)]).toEqual(["F9"]);
  });

  it("counts stash search keys only while they are enabled", () => {
    const config = defaults();
    widgetOf<ItemCheckWidget>(config, "item-check").wikiKey = "F8";
    const stash = {
      wmType: "stash-search",
      wmId: 98,
      enableHotkeys: false,
      entries: [{ id: 1, text: "x", hotkey: "F8" }],
    } as unknown as StashSearchWidget & Config["widgets"][number];
    config.widgets = [...config.widgets, stash];
    expect(duplicateHotkeys(config).size).toBe(0);
    stash.enableHotkeys = true;
    expect([...duplicateHotkeys(config)]).toEqual(["F8"]);
  });

  it("ignores empty keys", () => {
    const config = defaults();
    const check = widgetOf<ItemCheckWidget>(config, "item-check");
    check.wikiKey = null;
    check.poedbKey = null;
    expect(duplicateHotkeys(config).size).toBe(0);
  });
});
