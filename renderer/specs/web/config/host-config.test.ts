/**
 * The hotkeys getConfigForHost sends to the main process, which registers
 * exactly these.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";
import type { HostConfig, ShortcutAction } from "@ipc/types";

// vitest.setup.ts mocks Config.ts for every test file; these tests need the real one.
vi.unmock("@/web/Config");

let Config: typeof import("@/web/Config");

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  Config = await import("@/web/Config");
  // updateConfig sets the page font size. Stubbed after the imports: vue uses `document` when it loads.
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
}, 60_000);

afterAll(() => {
  vi.unstubAllGlobals();
});

/** The HostConfig sent for the defaults with these two settings. */
function hostConfig(
  screenOcrEnabled: boolean,
  ocrGemsKey: string | null,
): HostConfig {
  const defaults = Config.defaultConfig();
  Config.updateConfig({
    ...defaults,
    screenOcrEnabled,
    widgets: defaults.widgets.map((w) =>
      w.wmType === "item-search" ? { ...w, ocrGemsKey } : w,
    ),
  });
  Config.pushHostConfig();
  const event = vi
    .mocked(Host.sendEvent)
    .mock.calls.map(([sent]) => sent)
    .findLast((sent) => sent.name === "CLIENT->MAIN::update-host-config");
  return event!.payload as HostConfig;
}

const ocrShortcuts = ({ shortcuts }: HostConfig) =>
  shortcuts.filter((s) => s.action.type === "ocr-text");

describe("the item search widget's Heist gem hotkey", () => {
  it("is sent to main when screen OCR is on", () => {
    const heistGems: ShortcutAction = {
      shortcut: "F7",
      keepModKeys: true,
      action: { type: "ocr-text", target: "heist-gems" },
    };
    expect(ocrShortcuts(hostConfig(true, "F7"))).toEqual([heistGems]);
  });

  it("is not sent while screen OCR is off", () => {
    const sent = hostConfig(false, "F7");
    expect(sent.screenOcrEnabled).toBe(false);
    expect(sent.consoleStream).toBe(false);
    expect(ocrShortcuts(sent)).toEqual([]);
  });

  it("is not sent when no key is bound", () => {
    expect(ocrShortcuts(hostConfig(true, null))).toEqual([]);
  });
});

describe("the controller button of the price check", () => {
  it.each([
    [[], false],
    [[3], true],
  ])("%j is sent as %j", (gamepadPriceCheck, expected) => {
    Config.updateConfig({ ...Config.defaultConfig(), gamepadPriceCheck });
    Config.pushHostConfig();
    expect(vi.mocked(Host.sendEvent).mock.lastCall![0].payload).toHaveProperty(
      "gamepadPriceCheck",
      expected,
    );
  });
});

describe("a stash search hotkey", () => {
  it("is sent for a search and not for a heading, which has no text to search", () => {
    const defaults = Config.defaultConfig();
    Config.updateConfig({
      ...defaults,
      widgets: defaults.widgets.map((w) =>
        w.wmTitle === "Map rolling"
          ? {
              ...w,
              entries: [
                { id: 1, name: "Rewards", text: "", hotkey: "F8" },
                { id: 2, name: "", text: '"Pack Size"', hotkey: "F9" },
              ],
            }
          : w,
      ),
    });
    Config.pushHostConfig();
    const sent = vi.mocked(Host.sendEvent).mock.lastCall![0]
      .payload as HostConfig;

    expect(
      sent.shortcuts.filter((s) => s.action.type === "stash-search"),
    ).toEqual([
      { shortcut: "F9", action: { type: "stash-search", text: '"Pack Size"' } },
    ]);
  });
});

describe("updateConfig with a font size saved by an older version", () => {
  it.each([
    [0, 10],
    ["", 16],
    [99, 30],
    [14, 14],
  ])("keeps %j as %j in the config and on the page", (saved, expected) => {
    Config.updateConfig({
      ...Config.defaultConfig(),
      fontSize: saved as number,
    });
    expect(Config.AppConfig().fontSize).toBe(expected);
    expect(document.documentElement.style.fontSize).toBe(`${expected}px`);
  });
});

describe("updateConfig with large controls", () => {
  it.each([true, false])("sets the class on the page: %j", (largeControls) => {
    const toggle = vi.spyOn(document.documentElement.classList, "toggle");
    Config.updateConfig({ ...Config.defaultConfig(), largeControls });
    expect(toggle).toHaveBeenLastCalledWith("large-controls", largeControls);
  });
});
