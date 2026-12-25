import { WebSocketServer, type WebSocket } from "ws";
import { type AddressInfo } from "net";
import { createServer } from "http";
import { EventEmitter } from "events";
import * as path from "path";
import { app } from "electron";
import { IpcEvent, IpcEventPayload, HostState } from "@ipc/types";
import { ConfigStore } from "./host-files/ConfigStore";
import { addFileUploadRoutes } from "./host-files/file-uploads";
import {
  isAppRequest,
  isSessionToken,
  refuseOthers,
  resolveInside,
  serveFile,
  sessionCookie,
} from "./host-files/requestGuards";
import type { AppUpdater } from "./AppUpdater";
import type { Logger } from "./RemoteLogger";

export const server = createServer();
const websocketServer = new WebSocketServer({ noServer: true });
let lastActiveClient: WebSocket | undefined;

addFileUploadRoutes(server);

if (!process.env.VITE_DEV_SERVER_URL) {
  server.addListener("request", (req, res) => {
    if (
      req.url?.startsWith("/config") ||
      req.url?.startsWith("/uploads") ||
      req.url?.startsWith("/proxy") ||
      req.url === "/read-picture"
    )
      return;

    if (isSessionToken(/[?&]token=([0-9a-f]+)/.exec(req.url ?? "")?.[1])) {
      // the address without the token, so that it stays out of the history
      res.writeHead(302, {
        "set-cookie": sessionCookie(),
        "location": "/index.html",
      });
      res.end();
      return;
    }

    const filePath = req.url === "/" ? "/index.html" : req.url!;
    if (
      path.extname(filePath.split("?")[0]) === ".html" &&
      !isAppRequest(req)
    ) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      res.end(
        'Open this page from the tray icon of the app ("Open in Browser"). Its address holds a key that changes every time the app starts.',
      );
      return;
    }
    switch (path.extname(filePath)) {
      case ".html":
        res.setHeader("content-type", "text/html");
        break;
      case ".js":
        res.setHeader("content-type", "text/javascript");
        break;
      case ".json":
        res.setHeader("content-type", "application/json");
        break;
      case ".svg":
        res.setHeader("content-type", "image/svg+xml");
        break;
    }

    serveFile(resolveInside(__dirname, filePath), res);
  });
}

const evBus = new EventEmitter();

export function onEventAnyClient<Name extends IpcEvent["name"]>(
  name: Name,
  cb: (payload: IpcEventPayload<Name>) => void,
) {
  evBus.on(name, cb);
}

export function sendEventTo(
  target: "last-active" | "any" | "broadcast",
  event: IpcEvent,
) {
  const msg = JSON.stringify(event);
  if (target === "broadcast") {
    for (const client of websocketServer.clients) {
      client.send(msg);
    }
  } else {
    // no client yet (the overlay page has not connected): nothing to send to
    lastActiveClient?.send(msg);
  }
}

export interface ServerEvents {
  onEventAnyClient: typeof onEventAnyClient;
  sendEventTo: typeof sendEventTo;
}
export const eventPipe = {
  onEventAnyClient,
  sendEventTo,
};

server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/events" || !isAppRequest(req)) {
    return req.destroy();
  }
  websocketServer.handleUpgrade(req, socket, head, (ws) => {
    websocketServer.emit("connection", ws, req);
  });
});

/** `--listen=[host][:port]`; a missing or unreadable part keeps its default. */
export function parseListenOption(argv: string[]): {
  host: string;
  port: number;
} {
  const listenOpt = argv.find((arg) => arg.startsWith("--listen"));
  const [hostArg, portArg] = (listenOpt?.split("=")[1] ?? "").split(":");
  const port = parseInt(portArg, 10);
  const defaultPort = process.env.VITE_DEV_SERVER_URL ? 8584 : 0;
  return {
    host: hostArg || "127.0.0.1",
    port: Number.isNaN(port) ? defaultPort : port,
  };
}

export async function startServer(
  appUpdater: AppUpdater,
  logger: Logger,
): Promise<number> {
  const configStore = new ConfigStore(eventPipe, logger);

  websocketServer.on("connection", (socket) => {
    lastActiveClient = socket;
    socket.on("message", (bytes) => {
      let event: IpcEvent;
      try {
        // eslint-disable-next-line @typescript-eslint/no-base-to-string
        event = JSON.parse(bytes.toString("utf-8")) as IpcEvent;
      } catch (error) {
        logger.write(
          `warn [server] Ignored a message that is not JSON: ${String(error)}`,
        );
        return;
      }
      if (event.name === "CLIENT->MAIN::used-recently") {
        lastActiveClient = socket;
      }
      evBus.emit(event.name, event.payload);
    });
    socket.on("close", () => {
      const clients = websocketServer.clients;
      if (clients.size === 1) {
        lastActiveClient = clients.values().next().value!;
        evBus.emit("CLIENT->MAIN::used-recently", { isOverlay: true });
      } else if (lastActiveClient === socket) {
        lastActiveClient = clients.values().next().value;
      }
    });
    sendEventTo("last-active", {
      name: "MAIN->CLIENT::log-entry",
      payload: { message: logger.history, replace: true },
    });
  });

  server.addListener("request", async (req, res) => {
    if (req.url === "/config") {
      if (refuseOthers(req, res)) return;
      res.setHeader("content-type", "application/json");
      const resBody: HostState = {
        version: app.getVersion(),
        updater: appUpdater.info,
        contents: await configStore.load(),
      };
      res.end(JSON.stringify(resBody));
    }
  });

  const { host, port } = parseListenOption(process.argv);

  return await new Promise((resolve, reject) => {
    server
      .listen({ port, host })
      .once("error", reject)
      .once("listening", () => {
        resolve((server.address() as AddressInfo).port);
      });
  });
}
