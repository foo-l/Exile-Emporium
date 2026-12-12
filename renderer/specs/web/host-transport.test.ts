/**
 * The interface's WebSocket to the main process (`Host`), with a fake socket.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IpcEvent } from "@ipc/types";
import { LOG_HISTORY_LIMIT } from "@ipc/LogHistory";

// vitest.setup.ts mocks the module for every test file; this test needs the real one.
vi.unmock("@/web/background/IPC");

// What the page passes to Sockette, and what it sent.
const socket = vi.hoisted(() => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  opts: {} as Record<string, (e?: any) => void>,
  send: vi.fn(),
}));
vi.mock("sockette", () => ({
  default: class {
    constructor(_url: string, opts: (typeof socket)["opts"]) {
      socket.opts = opts;
    }
    send = socket.send;
  },
}));

let Host: (typeof import("@/web/background/IPC"))["Host"];

beforeEach(async () => {
  vi.resetModules();
  socket.send.mockReset();
  vi.stubGlobal("window", { location: { host: "localhost" } });
  ({ Host } = await import("@/web/background/IPC"));
  const started = Host.init();
  socket.opts.onopen();
  await started;
});

function receive(event: IpcEvent) {
  socket.opts.onmessage({ data: JSON.stringify(event) });
}

function logEntry(message: string, replace?: boolean): IpcEvent {
  return {
    name: "MAIN->CLIENT::log-entry",
    payload: { message, replace },
  };
}

describe("the log", () => {
  it("is shown once after a reconnect, when main sends its whole history again", () => {
    receive(logEntry("[1] first\n", true));
    receive(logEntry("[2] second\n"));

    socket.opts.onopen();
    receive(logEntry("[1] first\n[2] second\n[3] third\n", true));

    expect(Host.logs.value).toBe("[1] first\n[2] second\n[3] third\n");
  });

  it("keeps a line that arrives after the history", () => {
    receive(logEntry("[1] first\n", true));
    receive(logEntry("[2] second\n"));

    expect(Host.logs.value).toBe("[1] first\n[2] second\n");
  });

  it("keeps its newest lines, each whole, within the limit", () => {
    const line = "info " + "x".repeat(995) + "\n";
    for (let i = 0; i < (LOG_HISTORY_LIMIT / 1000) * 2; i++) {
      receive(logEntry(line));
    }
    receive(logEntry("info last\n"));

    expect(Host.logs.value.length).toBeLessThanOrEqual(LOG_HISTORY_LIMIT);
    expect(Host.logs.value.length).toBeGreaterThan(LOG_HISTORY_LIMIT / 2);
    expect(Host.logs.value).toMatch(/^info x/);
    expect(Host.logs.value).toMatch(/info last\n$/);
  });
});

describe("sendEvent", () => {
  const event: IpcEvent = {
    name: "CLIENT->MAIN::used-recently",
    payload: { isOverlay: true },
  };

  it("sends while the socket is open", () => {
    expect(Host.sendEvent(event)).toBe(true);
    expect(socket.send).toHaveBeenCalledWith(JSON.stringify(event));
  });

  it("sends nothing and says so while the socket is closed", () => {
    socket.opts.onclose({ code: 1006 });

    expect(Host.sendEvent(event)).toBe(false);
    expect(socket.send).not.toHaveBeenCalled();

    socket.opts.onopen();
    expect(Host.sendEvent(event)).toBe(true);
  });
});

describe("onReconnect", () => {
  it("runs when the socket opens again, not on the first open", async () => {
    // registered before the first open, as initConfig does
    vi.resetModules();
    ({ Host } = await import("@/web/background/IPC"));
    const callback = vi.fn();
    Host.onReconnect(callback);
    const started = Host.init();
    socket.opts.onopen();
    await started;

    socket.opts.onclose({ code: 1006 });
    expect(callback).not.toHaveBeenCalled();
    socket.opts.onopen();
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
