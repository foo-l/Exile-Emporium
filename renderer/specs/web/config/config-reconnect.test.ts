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
let reconnect: () => unknown;
// the config file as the page loaded it
let loaded: string;

// The first import of Config.ts loads every widget and takes about 10 s.
beforeAll(async () => {
  // The registry first: Config.ts and help/tips.ts import each other through it.
  await import("@/web/overlay/widget-registry");
  Config = await import("@/web/Config");
  // updateConfig sets the page font size. Stubbed after the imports: vue uses `document` when it loads.
  vi.stubGlobal("document", {
    documentElement: { style: {}, classList: { toggle: () => {} } },
  });
  loaded = JSON.stringify(Config.defaultConfig());
  vi.mocked(Host.getConfig).mockResolvedValueOnce(loaded);
  await Config.initConfig();
  const onEvent = vi.mocked(Host.onEvent).mock.calls;
  configChanged = onEvent.find(
    ([name]) => name === "MAIN->CLIENT::config-changed",
  )![1] as typeof configChanged;
  reconnect = vi.mocked(Host.onReconnect).mock.calls[0][0];
  // the real Host passes an event it dispatches itself to its listeners
  Object.assign(Host, {
    selfDispatch: (event: { payload: { contents: string } }) =>
      configChanged(event.payload),
  });
}, 60_000);

afterAll(() => {
  vi.unstubAllGlobals();
});

afterEach(async () => {
  vi.mocked(Host.sendEvent).mockReturnValue(true);
  await reconnect(); // nothing is left unsent for the next test
  vi.mocked(Host.sendEvent).mockClear();
});

function disconnect() {
  vi.mocked(Host.sendEvent).mockReturnValue(false);
}

async function connect() {
  vi.mocked(Host.sendEvent).mockClear();
  vi.mocked(Host.sendEvent).mockReturnValue(true);
  await reconnect();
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
  it("is sent when the file is still the one the page loaded", async () => {
    disconnect();
    save(10);
    vi.mocked(Host.getConfig).mockResolvedValueOnce(loaded);
    await connect();

    expect(sentSaves()).toHaveLength(1);
  });

  it("is sent when the socket opens again", async () => {
    disconnect();
    save(11);
    await connect();

    expect(sentSaves()).toHaveLength(1);
    expect(JSON.parse(sentSaves()[0].contents).fontSize).toBe(11);
  });

  it("is sent once, and only the newest of several", async () => {
    disconnect();
    save(12);
    save(13);
    await connect();
    await reconnect();

    expect(sentSaves()).toHaveLength(1);
    expect(JSON.parse(sentSaves()[0].contents).fontSize).toBe(13);
  });

  it("keeps the config in memory when its echo comes", async () => {
    disconnect();
    save(14);
    await connect();
    const inMemory = Config.AppConfig();

    configChanged({ contents: sentSaves()[0].contents });

    expect(Config.AppConfig()).toBe(inMemory);
  });

  it("is not sent again by a reconnect when the socket was open", async () => {
    save(15);
    await connect();

    expect(sentSaves()).toHaveLength(0);
  });

  it("is dropped for the config another window saved in the meantime", async () => {
    disconnect();
    save(16);
    const other = { ...Config.AppConfig(), fontSize: 17 };
    vi.mocked(Host.getConfig).mockResolvedValueOnce(JSON.stringify(other));
    await connect();

    expect(sentSaves()).toHaveLength(0);
    expect(Config.AppConfig().fontSize).toBe(17);
  });

  it("is dropped for another window's config that comes while the file is read", async () => {
    disconnect();
    save(18);
    const other = JSON.stringify({ ...Config.AppConfig(), fontSize: 19 });
    vi.mocked(Host.getConfig).mockImplementationOnce(async () => {
      configChanged({ contents: other });
      return null;
    });
    await connect();

    expect(sentSaves()).toHaveLength(0);
    expect(Config.AppConfig().fontSize).toBe(19);
  });

  it("is sent when the file holds an earlier save whose echo was lost", async () => {
    save(20);
    const echoLost = sentSaves()[0].contents;
    disconnect();
    save(21);
    vi.mocked(Host.getConfig).mockResolvedValueOnce(echoLost);
    await connect();

    expect(sentSaves()).toHaveLength(1);
    expect(JSON.parse(sentSaves()[0].contents).fontSize).toBe(21);
  });
});

describe("a host config pushed while the socket is closed", () => {
  const hostConfigs = () =>
    vi
      .mocked(Host.sendEvent)
      .mock.calls.filter(
        ([event]) => event.name === "CLIENT->MAIN::update-host-config",
      );

  it("is sent when the socket opens again", async () => {
    disconnect();
    Config.pushHostConfig();
    await connect();

    expect(hostConfigs()).toHaveLength(1);
  });

  it("is not sent again by a reconnect when the socket was open", async () => {
    Config.pushHostConfig();
    await connect();

    expect(hostConfigs()).toHaveLength(0);
  });
});
