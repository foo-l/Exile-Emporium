import { createServer, request } from "http";
import type { AddressInfo } from "net";
import { Readable, Writable } from "stream";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  app,
  net,
  session,
  type ClientRequest,
  type ClientRequestConstructorOptions,
} from "electron";
import { HttpProxy } from "../src/proxy";
import { Logger } from "../src/RemoteLogger";
import { SESSION_TOKEN } from "../src/host-files/requestGuards";
import { listen, rawRequest, SESSION } from "./raw-http";

vi.mock("electron", () => ({
  app: { userAgentFallback: "Mozilla/5.0 EE2-test" },
  net: { request: vi.fn() },
  session: { defaultSession: { webRequest: { onHeadersReceived: vi.fn() } } },
}));

/** Stands in for Electron's ClientRequest: keeps the body, answers when told. */
class FakeNetRequest extends Writable {
  readonly chunks: Buffer[] = [];
  readonly abort = vi.fn();
  readonly finished = new Promise<void>((resolve) =>
    this.once("finish", resolve),
  );

  override _write(chunk: Buffer, _encoding: string, done: () => void) {
    this.chunks.push(chunk);
    done();
  }

  respond(statusCode: number, headers: Record<string, string>, body: string) {
    const response = Object.assign(Readable.from([Buffer.from(body)]), {
      statusCode,
      statusMessage: "",
      headers,
    });
    this.emit("response", response);
  }
}

type HeadersListener = (
  details: { responseHeaders?: Record<string, string[]> },
  next: (response: unknown) => void,
) => void;

const SEARCH = "/proxy/www.pathofexile.com/api/trade2/search/poe2/Standard";
const server = createServer();
const logger = new Logger({ onEventAnyClient: vi.fn(), sendEventTo: vi.fn() });
const sent: FakeNetRequest[] = [];

async function nextNetRequest(): Promise<FakeNetRequest> {
  return await vi.waitFor(() => {
    if (!sent[0]) throw new Error("net.request was not called");
    return sent[0];
  });
}

function sentOptions(): ClientRequestConstructorOptions {
  return vi.mocked(net.request).mock
    .calls[0][0] as ClientRequestConstructorOptions;
}

beforeAll(async () => {
  delete process.env.VITE_DEV_SERVER_URL;
  new HttpProxy(server, logger); // eslint-disable-line no-new
  await listen(server);
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

beforeEach(() => {
  sent.length = 0;
  vi.mocked(net.request)
    .mockReset()
    .mockImplementation(() => {
      const request = new FakeNetRequest();
      sent.push(request);
      return request as unknown as ClientRequest;
    });
});

describe("HttpProxy", () => {
  it("refuses requests without the session cookie or from another site", async () => {
    expect((await rawRequest(server, SEARCH, { method: "POST" })).status).toBe(
      403,
    );
    const foreign = await rawRequest(server, SEARCH, {
      method: "POST",
      headers: { cookie: SESSION, origin: "http://evil.example" },
    });
    expect(foreign.status).toBe(403);
    expect(net.request).not.toHaveBeenCalled();
  });

  it.each([
    "/proxy/evil.example/x",
    "/proxy/www.pathofexile.com.evil.example/x",
    "/proxy/www.pathofexile.com@evil.example/x",
    "/proxy/poe.ninja:8443/x",
    "/proxy/www.poeprices.info/api",
  ])("drops %s without a request", async (path) => {
    await expect(
      rawRequest(server, path, { headers: { cookie: SESSION } }),
    ).rejects.toMatchObject({ code: "ECONNRESET" });
    expect(net.request).not.toHaveBeenCalled();
  });

  it("forwards a request to an allowed host once, with its body unchanged", async () => {
    const body = Buffer.concat([
      Buffer.from([0, 1, 254, 255]),
      Buffer.from('{"query":{"status":{"option":"online"}}}'),
    ]);
    const response = rawRequest(server, SEARCH, {
      method: "POST",
      headers: { "cookie": SESSION, "content-type": "application/json" },
      body,
    });
    const upstream = await nextNetRequest();
    await upstream.finished;
    expect(Buffer.concat(upstream.chunks)).toEqual(body);
    upstream.respond(200, { "content-type": "application/json" }, '{"id":1}');

    const res = await response;
    expect(res.status).toBe(200);
    expect(res.body.toString()).toBe('{"id":1}');
    expect(net.request).toHaveBeenCalledTimes(1);
    expect(upstream.abort).not.toHaveBeenCalled();
    expect(sentOptions()).toMatchObject({
      url: "https://www.pathofexile.com/api/trade2/search/poe2/Standard",
      method: "POST",
      useSessionCookies: true,
      headers: {
        "user-agent": app.userAgentFallback,
        "content-type": "application/json",
      },
    });
  });

  it("does not forward the local cookie, origin, host, length or sec- headers", async () => {
    const port = (server.address() as AddressInfo).port;
    const response = rawRequest(server, "/proxy/poe.ninja/poe2/api/x", {
      method: "POST",
      headers: {
        "cookie": SESSION,
        "origin": `http://127.0.0.1:${port}`,
        "sec-fetch-site": "same-origin",
        "sec-ch-ua": '"Chromium"',
        "accept": "application/json",
      },
      body: "{}",
    });
    (await nextNetRequest()).respond(200, {}, "ok");
    await response;

    const headers = sentOptions().headers!;
    expect(headers.accept).toBe("application/json");
    expect(
      Object.keys(headers).filter((key) =>
        /^(cookie|origin|host|content-length|sec-)/.test(key),
      ),
    ).toEqual([]);
    expect(JSON.stringify(headers)).not.toContain(SESSION_TOKEN);
  });

  it("passes a 429 and its rate-limit headers through without retrying", async () => {
    const rateLimit = {
      "x-rate-limit-rules": "Ip,Account",
      "x-rate-limit-ip": "8:10:60,15:60:300,60:300:1800",
      "x-rate-limit-ip-state": "9:10:60,1:60:300,1:300:1800",
      "x-rate-limit-account": "3:5:60",
      "x-rate-limit-account-state": "4:5:60",
      "retry-after": "60",
    };
    const response = rawRequest(server, SEARCH, {
      method: "POST",
      headers: { cookie: SESSION },
      body: "{}",
    });
    (await nextNetRequest()).respond(
      429,
      { ...rateLimit, "content-encoding": "gzip" },
      '{"error":{"code":3}}',
    );

    const res = await response;
    expect(res.status).toBe(429);
    expect(res.headers).toMatchObject(rateLimit);
    expect(res.headers["content-encoding"]).toBeUndefined();
    expect(res.body.toString()).toBe('{"error":{"code":3}}');
    expect(net.request).toHaveBeenCalledTimes(1);
  });

  it("drops the client connection and logs when the upstream request fails", async () => {
    const response = rawRequest(server, SEARCH, {
      method: "POST",
      headers: { cookie: SESSION },
      body: "{}",
    });
    (await nextNetRequest()).emit(
      "error",
      new Error("net::ERR_CONNECTION_RESET"),
    );

    await expect(response).rejects.toMatchObject({ code: "ECONNRESET" });
    expect(logger.history).toContain(
      "error [proxy] net::ERR_CONNECTION_RESET (www.pathofexile.com)",
    );
  });

  it("aborts the upstream request when the client goes away", async () => {
    const { address, port } = server.address() as AddressInfo;
    const client = request({
      host: address,
      port,
      path: SEARCH,
      method: "POST",
      headers: { cookie: SESSION },
    });
    client.on("error", () => {});
    client.end("{}");
    const upstream = await nextNetRequest();
    client.destroy();

    await vi.waitFor(() => expect(upstream.abort).toHaveBeenCalledOnce());
  });

  it("removes the Partitioned attribute from cookies the sites set", () => {
    const listener = vi.mocked(session.defaultSession.webRequest)
      .onHeadersReceived.mock.calls[0][0] as unknown as HeadersListener;
    const next = vi.fn();

    listener(
      {
        responseHeaders: {
          "set-cookie": ["a=1; Secure; Partitioned; Path=/", "b=2"],
          "content-type": ["text/html"],
        },
      },
      next,
    );
    expect(next).toHaveBeenLastCalledWith({
      responseHeaders: {
        "set-cookie": ["a=1; Secure; Path=/", "b=2"],
        "content-type": ["text/html"],
      },
    });

    listener({ responseHeaders: { "content-type": ["text/html"] } }, next);
    expect(next).toHaveBeenLastCalledWith({
      responseHeaders: { "content-type": ["text/html"] },
    });
  });
});
