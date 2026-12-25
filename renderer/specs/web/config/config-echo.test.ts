/**
 * Main sends every saved config back to the renderer (`config-changed`).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Host } from "@/web/background/IPC";
import type { IpcEventPayload } from "@ipc/types";

// vitest.setup.ts mocks Config.ts for every test file; this test needs the real one.
vi.unmock("@/web/Config");

let Config: typeof import("@/web/Config");
let configChanged: (
  payload: IpcEventPayload<"MAIN->CLIENT::config-changed">,
) => void;

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  Config = await import("@/web/Config");
  // updateConfig sets the page font size. Stubbed after the imports: vue uses `document` when it loads.
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
  await Config.initConfig();
  const call = vi
    .mocked(Host.onEvent)
    .mock.calls.find(([name]) => name === "MAIN->CLIENT::config-changed")!;
  configChanged = call[1] as typeof configChanged;
}, 60_000);

afterAll(() => {
  vi.unstubAllGlobals();
});

function save(fontSize: number) {
  Config.AppConfig().fontSize = fontSize;
  Config.saveConfig();
  const sent = vi
    .mocked(Host.sendEvent)
    .mock.calls.map(([event]) => event)
    .findLast((event) => event.name === "CLIENT->MAIN::save-config");
  return (sent!.payload as { contents: string }).contents;
}

describe("a config-changed event", () => {
  it("that echoes the last save keeps the config in memory", () => {
    const contents = save(17);
    const inMemory = Config.AppConfig();

    configChanged({ contents });

    expect(Config.AppConfig()).toBe(inMemory);
  });

  it("that echoes an earlier save does not undo a later one", () => {
    const first = save(20);
    const second = save(21);

    configChanged({ contents: first });
    configChanged({ contents: second });

    expect(Config.AppConfig().fontSize).toBe(21);
  });

  it("of our save, after another window's config came in, applies our save again", () => {
    const mine = save(22);

    // the host saved the other window's config first, then ours
    configChanged({
      contents: mine.replace('"fontSize":22', '"fontSize":23'),
    });
    expect(Config.AppConfig().fontSize).toBe(23);
    configChanged({ contents: mine });

    expect(Config.AppConfig().fontSize).toBe(22);
  });

  it("with another config replaces it", () => {
    const contents = save(18);

    configChanged({
      contents: contents.replace('"fontSize":18', '"fontSize":19'),
    });

    expect(Config.AppConfig().fontSize).toBe(19);
  });
});
