/**
 * A save or a host config sent while the socket to the main process is not
 * open (`Host.sendEvent` returns false) is sent once the socket is open again.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { Host } from "@/web/background/IPC";
import type { IpcEventPayload } from "@ipc/types";

// vitest.setup.ts mocks Config.ts for every test file; this test needs the real one.
vi.unmock("@/web/Config");

let Config: typeof import("@/web/Config");
let configChanged: (
  payload: IpcEventPayload<"MAIN->CLIENT::config-changed">,
) => void;
let reconnect: () => void;

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  Config = await import("@/web/Config");
  // updateConfig sets the page font size. Stubbed after the imports: vue uses `document` when it loads.
  vi.stubGlobal("document", { documentElement: { style: {} } });
  await Config.initConfig();
  const onEvent = vi.mocked(Host.onEvent).mock.calls;
  configChanged = onEvent.find(
    ([name]) => name === "MAIN->CLIENT::config-changed",
  )![1] as typeof configChanged;
  reconnect = vi.mocked(Host.onReconnect).mock.calls[0][0];
}, 60_000);

afterAll(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.mocked(Host.sendEvent).mockReturnValue(true);
  reconnect(); // nothing is left unsent for the next test
  vi.mocked(Host.sendEvent).mockClear();
});

function disconnect() {
  vi.mocked(Host.sendEvent).mockReturnValue(false);
}

function connect() {
  vi.mocked(Host.sendEvent).mockClear();
  vi.mocked(Host.sendEvent).mockReturnValue(true);
  reconnect();
}

function save(fontSize: number) {
  Config.AppConfig().fontSize = fontSize;
  Config.saveConfig();
}

function sentSaves() {
  return vi
    .mocked(Host.sendEvent)
    .mock.calls.map(([event]) => event)
    .filter((event) => event.name === "CLIENT->MAIN::save-config")
    .map((event) => event.payload as { contents: string });
}

describe("a save made while the socket is closed", () => {
  it("is sent when the socket opens again", () => {
    disconnect();
    save(11);
    connect();

    expect(sentSaves()).toHaveLength(1);
    expect(JSON.parse(sentSaves()[0].contents).fontSize).toBe(11);
  });

  it("is sent once, and only the newest of several", () => {
    disconnect();
    save(12);
    save(13);
    connect();
    reconnect();

    expect(sentSaves()).toHaveLength(1);
    expect(JSON.parse(sentSaves()[0].contents).fontSize).toBe(13);
  });

  it("keeps the config in memory when its echo comes", () => {
    disconnect();
    save(14);
    connect();
    const inMemory = Config.AppConfig();

    configChanged({ contents: sentSaves()[0].contents });

    expect(Config.AppConfig()).toBe(inMemory);
  });

  it("is not sent again by a reconnect when the socket was open", () => {
    save(15);
    connect();

    expect(sentSaves()).toHaveLength(0);
  });
});

describe("a host config pushed while the socket is closed", () => {
  const hostConfigs = () =>
    vi
      .mocked(Host.sendEvent)
      .mock.calls.filter(
        ([event]) => event.name === "CLIENT->MAIN::update-host-config",
      );

  it("is sent when the socket opens again", () => {
    disconnect();
    Config.pushHostConfig();
    connect();

    expect(hostConfigs()).toHaveLength(1);
  });

  it("is not sent again by a reconnect when the socket was open", () => {
    Config.pushHostConfig();
    connect();

    expect(hostConfigs()).toHaveLength(0);
  });
});
