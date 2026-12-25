import { createServer, request } from "http";
import type { AddressInfo } from "net";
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
  addPictureRoute,
  type PictureReader,
} from "../src/host-files/picture-upload";
import { MAX_PICTURE_BYTES } from "../src/vision/picture-file";
import { listen, rawRequest, SESSION } from "./raw-http";

const decode = vi.hoisted(() =>
  vi.fn(() => ({
    isEmpty: () => false,
    getSize: () => ({ width: 2, height: 1 }),
    toBitmap: () => Buffer.alloc(8),
  })),
);
vi.mock("electron", () => ({ nativeImage: { createFromBuffer: decode } }));

const server = createServer();
const cookie = { cookie: SESSION };
const read = vi.fn<PictureReader["readPastedPicture"]>(() => "started");
const refusal = vi.fn<PictureReader["pictureRefusal"]>();
const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d494844520000000200000001",
  "hex",
);

beforeAll(async () => {
  delete process.env.VITE_DEV_SERVER_URL;
  addPictureRoute(server, {
    pictureRefusal: refusal,
    readPastedPicture: read,
  });
  await listen(server);
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

async function post(body: Buffer, headers: Record<string, string> = cookie) {
  return await rawRequest(server, "/read-picture", {
    method: "POST",
    headers,
    body,
  });
}

describe("picture route", () => {
  it("refuses a request without the session cookie and reads nothing", async () => {
    expect((await post(PNG, {})).status).toBe(403);
    expect(read).not.toHaveBeenCalled();
  });

  it("refuses other contents and too many bytes, and reads nothing", async () => {
    expect((await post(Buffer.from("not a picture"))).status).toBe(400);
    expect((await post(Buffer.alloc(MAX_PICTURE_BYTES + 1))).status).toBe(413);
    expect(read).not.toHaveBeenCalled();
  });

  it("hands one decoded picture to the reader", async () => {
    expect((await post(PNG)).status).toBe(200);
    // no `toPNG`: it would keep the decoded picture alive
    expect(read).toHaveBeenCalledExactlyOnceWith({
      width: 2,
      height: 1,
      data: Buffer.alloc(8),
    });
  });

  it.each([
    ["busy", 409],
    ["ocr-off", 400],
  ] as const)(
    "answers %s with %i before the body has arrived",
    async (reason, expected) => {
      refusal.mockReturnValueOnce(reason);
      const status = await new Promise((resolve, reject) => {
        const req = request({
          host: "127.0.0.1",
          port: (server.address() as AddressInfo).port,
          path: "/read-picture",
          method: "POST",
          headers: { ...cookie, "content-length": 1000 },
        });
        req.once("error", reject);
        req.once("response", (res) => {
          resolve(res.statusCode);
          req.off("error", reject).on("error", () => {});
          req.destroy();
        });
        // the rest never comes
        req.write(PNG);
      });
      expect(status).toBe(expected);
      expect(decode).not.toHaveBeenCalled();
      expect(read).not.toHaveBeenCalled();
    },
  );

  it("asks again right before decoding, for two uploads at once", async () => {
    refusal.mockReturnValueOnce(undefined).mockReturnValueOnce("busy");
    expect((await post(PNG)).status).toBe(409);
    expect(decode).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });
});
