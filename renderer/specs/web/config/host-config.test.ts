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
  vi.stubGlobal("document", { documentElement: { style: {} } });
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
    expect(ocrShortcuts(sent)).toEqual([]);
  });

  it("is not sent when no key is bound", () => {
    expect(ocrShortcuts(hostConfig(true, null))).toEqual([]);
  });
});
