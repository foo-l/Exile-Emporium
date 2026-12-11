import { vi } from "vitest";
import type { IpcEvent, IpcEventPayload } from "../../ipc/types";
import { Logger } from "../src/RemoteLogger";
import type { ServerEvents } from "../src/server";

// A ServerEvents that keeps each client-event handler, so a test can send the
// event, and records what the service sends. `logger.history` holds the log.
export function createFakeServer() {
  const handlers = new Map<string, (payload: unknown) => unknown>();
  const sendEventTo = vi.fn<ServerEvents["sendEventTo"]>();
  const server: ServerEvents = {
    onEventAnyClient: (name, cb) => {
      handlers.set(name, cb as (payload: unknown) => unknown);
    },
    sendEventTo,
  };
  const emit = <Name extends IpcEvent["name"]>(
    name: Name,
    payload: IpcEventPayload<Name>,
  ) => handlers.get(name)?.(payload);
  const sent = <Name extends IpcEvent["name"]>(name: Name) =>
    sendEventTo.mock.calls
      .map(([, event]) => event)
      .filter((event) => event.name === name)
      .map((event) => event.payload as IpcEventPayload<Name>);
  return { server, emit, sent, logger: new Logger(server) };
}
