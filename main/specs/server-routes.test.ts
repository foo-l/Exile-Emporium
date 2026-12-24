import fs from "fs";
import os from "os";
import path from "path";
import type { AddressInfo } from "net";
import { WebSocket } from "ws";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { IpcEvent } from "@ipc/types";
import type { AppUpdater } from "../src/AppUpdater";
import { Logger } from "../src/RemoteLogger";
import { SESSION_TOKEN } from "../src/host-files/requestGuards";
import { rawRequest, SESSION } from "./raw-http";

const userData = vi.hoisted(() => ({ path: "" }));
vi.mock("electron", () => ({
  app: { getPath: () => userData.path, getVersion: () => "9.9.9" },
}));
// ConfigStore imports it; the native hook must not load here
vi.mock("uiohook-napi", () => ({ uIOhook: { stop: vi.fn() } }));

const EVIL = "http://evil.example";
let mod: typeof import("../src/server");
let logger: Logger;
let configPath: string;
const sockets: WebSocket[] = [];

beforeAll(async () => {
  userData.path = fs.mkdtempSync(path.join(os.tmpdir(), "ee2-server-"));
  configPath = path.join(userData.path, "apt-data", "config.json");
  fs.mkdirSync(path.dirname(configPath));
  fs.writeFileSync(configPath, '{"configVersion":1}');
  // server.ts reads it on import: set, it serves no files and skips every session check
  delete process.env.VITE_DEV_SERVER_URL;
  expect(process.env.VITE_DEV_SERVER_URL).toBeUndefined();
  expect(process.argv.some((arg) => arg.startsWith("--listen"))).toBe(false);

  mod = await import("../src/server");
  logger = new Logger(mod.eventPipe);
  const updater = { info: { state: "initial" } } as unknown as AppUpdater;
  await mod.startServer(updater, logger);
});

afterEach(() => {
  for (const socket of sockets.splice(0)) socket.terminate();
});

afterAll(() => {
  mod.server.closeAllConnections();
  mod.server.close();
  fs.rmSync(userData.path, { recursive: true, force: true });
});

async function nextMessage(ws: WebSocket): Promise<IpcEvent> {
  return await new Promise((resolve) =>
    ws.once("message", (data: Buffer) => resolve(JSON.parse(data.toString()))),
  );
}

/** Resolves with the first message once the upgrade succeeds. */
async function connect(
  url: string,
  options: { cookie?: boolean; origin?: string } = {},
): Promise<{ ws: WebSocket; first: IpcEvent }> {
  const port = (mod.server.address() as AddressInfo).port;
  const ws = new WebSocket(`ws://127.0.0.1:${port}${url}`, {
    headers: options.cookie ? { cookie: SESSION } : {},
    origin: options.origin,
  });
  sockets.push(ws);
  return await new Promise((resolve, reject) => {
    ws.once("error", reject);
    void nextMessage(ws).then((first) => resolve({ ws, first }));
  });
}

describe("local server", () => {
  // runs before any client connects; later tests always leave a last client
  it("sends to the last active client before any connected", () => {
    expect(() =>
      mod.sendEventTo("last-active", {
        name: "MAIN->CLIENT::log-entry",
        payload: { message: "x" },
      }),
    ).not.toThrow();
  });

  it("listens on 127.0.0.1 without --listen", () => {
    expect((mod.server.address() as AddressInfo).address).toBe("127.0.0.1");
  });

  it("reads --listen=[host][:port] and keeps the defaults for a flag without a value", () => {
    const defaults = { host: "127.0.0.1", port: 0 };
    expect(mod.parseListenOption([])).toEqual(defaults);
    expect(mod.parseListenOption(["--listen"])).toEqual(defaults);
    expect(mod.parseListenOption(["--listen="])).toEqual(defaults);
    expect(mod.parseListenOption(["--listen=:port"])).toEqual(defaults);
    expect(mod.parseListenOption(["--listen=:8584"])).toEqual({
      host: "127.0.0.1",
      port: 8584,
    });
    expect(mod.parseListenOption(["--listen=0.0.0.0"])).toEqual({
      host: "0.0.0.0",
      port: 0,
    });
    expect(mod.parseListenOption(["x", "--listen=0.0.0.0:1"])).toEqual({
      host: "0.0.0.0",
      port: 1,
    });
  });

  it("trades the start token for the session cookie", async () => {
    const res = await rawRequest(
      mod.server,
      `/index.html?token=${SESSION_TOKEN}`,
    );
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/index.html");
    expect(res.headers["set-cookie"]).toEqual([
      `ee2-session=${SESSION_TOKEN}; HttpOnly; SameSite=Strict; Path=/`,
    ]);

    const wrong = await rawRequest(
      mod.server,
      `/index.html?token=${"0".repeat(64)}`,
    );
    expect(wrong.status).toBe(403);
    expect(wrong.headers["set-cookie"]).toBeUndefined();
  });

  it("serves the page only to the app's own page", async () => {
    const refused = await rawRequest(mod.server, "/index.html");
    expect(refused.status).toBe(403);
    expect(refused.body.toString()).toContain(
      "Open this page from the tray icon",
    );
    expect((await rawRequest(mod.server, "/")).status).toBe(403);
    const withCookie = await rawRequest(mod.server, "/index.html", {
      headers: { cookie: SESSION },
    });
    expect(withCookie.status).not.toBe(403);
    const foreign = await rawRequest(mod.server, "/index.html", {
      headers: { cookie: SESSION, origin: EVIL },
    });
    expect(foreign.status).toBe(403);
  });

  it("lets /index.HTML through without the cookie", async () => {
    // characterization: the gate compares the extension case-sensitively, so on a
    // case-insensitive disk the page is served; refusing it is the maintainers' call
    expect((await rawRequest(mod.server, "/index.HTML")).status).not.toBe(403);
  });

  it.each(["/%2e%2e/package.json", "/..%2f..%2fpackage.json"])(
    "answers 404 to %s with or without the cookie",
    async (url) => {
      expect((await rawRequest(mod.server, url)).status).toBe(404);
      const withCookie = await rawRequest(mod.server, url, {
        headers: { cookie: SESSION },
      });
      expect(withCookie.status).toBe(404);
      // the static root in tests is main/src, so a file inside it is served
      expect((await rawRequest(mod.server, "/server.ts")).status).toBe(200);
    },
  );

  it("answers /config only to the app's own page", async () => {
    expect((await rawRequest(mod.server, "/config")).status).toBe(403);
    const foreign = await rawRequest(mod.server, "/config", {
      headers: { cookie: SESSION, origin: EVIL },
    });
    expect(foreign.status).toBe(403);

    const res = await rawRequest(mod.server, "/config", {
      headers: { cookie: SESSION },
    });
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body.toString())).toEqual({
      version: "9.9.9",
      updater: { state: "initial" },
      contents: fs.readFileSync(configPath, "utf8"),
    });
  });

  it.each([
    ["/events without the cookie", "/events", {}],
    ["/events from another site", "/events", { cookie: true, origin: EVIL }],
    ["/events?x", "/events?x", { cookie: true }],
    ["/other", "/other", { cookie: true }],
  ])("drops the upgrade of %s", async (_name, url, options) => {
    await expect(connect(url, options)).rejects.toMatchObject({
      code: "ECONNRESET",
    });
  });

  it("opens /events for the app's page and first sends the log history", async () => {
    logger.write("info [test] before the client");
    const { first } = await connect("/events", { cookie: true });
    expect(first).toEqual({
      name: "MAIN->CLIENT::log-entry",
      payload: { message: logger.history, replace: true },
    });
    expect(logger.history).toContain("info [test] before the client");
  });

  it("saves a config sent by one client and tells every client", async () => {
    const a = await connect("/events", { cookie: true });
    const b = await connect("/events", { cookie: true });
    const changed = [nextMessage(a.ws), nextMessage(b.ws)];
    const contents = '{"configVersion":2}';

    a.ws.send(
      JSON.stringify({
        name: "CLIENT->MAIN::save-config",
        payload: { contents, isTemporary: false },
      }),
    );
    const expected = {
      name: "MAIN->CLIENT::config-changed",
      payload: { contents },
    };
    expect(await Promise.all(changed)).toEqual([expected, expected]);
    await vi.waitFor(() =>
      expect(fs.readFileSync(configPath, "utf8")).toBe(contents),
    );
  });

  it("logs a message that is not JSON and keeps the connection", async () => {
    const a = await connect("/events", { cookie: true });
    a.ws.send("not json");

    await vi.waitFor(() => expect(logger.history).toContain("warn [server] "));
    expect(a.ws.readyState).toBe(WebSocket.OPEN);
  });

  it("sends to another client when the last active one closes", async () => {
    const a = await connect("/events", { cookie: true });
    const b = await connect("/events", { cookie: true });
    const c = await connect("/events", { cookie: true });
    const received: unknown[] = [];
    for (const { ws } of [a, b])
      ws.on("message", (data) => received.push(data));
    c.ws.close();

    await vi.waitFor(() => {
      mod.sendEventTo("last-active", {
        name: "MAIN->CLIENT::log-entry",
        payload: { message: "x" },
      });
      expect(received.length).toBeGreaterThan(0);
    });
  });
});
