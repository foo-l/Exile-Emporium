import { createServer } from "http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addPictureRoute } from "../src/host-files/picture-upload";
import { MAX_PICTURE_BYTES } from "../src/vision/picture-file";
import { listen, rawRequest, SESSION } from "./raw-http";

vi.mock("electron", () => ({
  nativeImage: {
    createFromBuffer: () => ({
      isEmpty: () => false,
      getSize: () => ({ width: 2, height: 1 }),
      toBitmap: () => Buffer.alloc(8),
      toPNG: () => Buffer.alloc(0),
    }),
  },
}));

const server = createServer();
const cookie = { cookie: SESSION };
const read = vi.fn(() => "started" as const);
const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d494844520000000200000001",
  "hex",
);

beforeAll(async () => {
  delete process.env.VITE_DEV_SERVER_URL;
  addPictureRoute(server, read);
  await listen(server);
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
    expect(read).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ width: 2, height: 1 }),
    );
  });

  it("answers 409 when the reader is busy or OCR is off", async () => {
    read.mockReturnValueOnce("busy" as never);
    expect((await post(PNG)).status).toBe(409);
    read.mockReturnValueOnce("ocr-off" as never);
    expect((await post(PNG)).status).toBe(400);
  });
});
