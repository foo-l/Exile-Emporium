import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { createServer } from "http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addFileUploadRoutes } from "../src/host-files/file-uploads";
import { listen, rawRequest, SESSION } from "./raw-http";

const userData = vi.hoisted(() => ({ path: "" }));
vi.mock("electron", () => ({ app: { getPath: () => userData.path } }));

const server = createServer();
const cookie = { cookie: SESSION };
let files: string;

function storedName(body: string | Buffer): string {
  return `${crypto.createHash("md5").update(body).digest("hex")}.png`;
}

beforeAll(async () => {
  delete process.env.VITE_DEV_SERVER_URL;
  userData.path = fs.mkdtempSync(path.join(os.tmpdir(), "ee2-uploads-"));
  files = path.join(userData.path, "apt-data", "files");
  fs.mkdirSync(path.dirname(files));
  fs.writeFileSync(path.join(userData.path, "apt-data", "config.json"), "{}");
  addFileUploadRoutes(server);
  await listen(server);
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
  fs.rmSync(userData.path, { recursive: true, force: true });
});

describe("file upload routes", () => {
  it("refuses an upload without the session cookie and writes nothing", async () => {
    const res = await rawRequest(server, "/uploads/x.png", {
      method: "POST",
      body: "refused",
    });
    expect(res.status).toBe(403);
    expect(fs.existsSync(path.join(files, storedName("refused")))).toBe(false);
  });

  it("stores an upload under its MD5 name and serves it to the app's page", async () => {
    const res = await rawRequest(server, "/uploads/x.png", {
      method: "POST",
      headers: cookie,
      body: "abc",
    });
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body.toString())).toEqual({
      name: "900150983cd24fb0d6963f7d28e17f72.png",
    });
    expect(fs.readFileSync(path.join(files, storedName("abc")), "utf8")).toBe(
      "abc",
    );

    const url = `/uploads/${storedName("abc")}`;
    expect((await rawRequest(server, url)).status).toBe(403);
    const served = await rawRequest(server, url, { headers: cookie });
    expect(served.status).toBe(200);
    expect(served.body.toString()).toBe("abc");
  });

  it("answers 500 when the upload cannot be stored", async () => {
    vi.spyOn(fs, "writeFileSync").mockImplementationOnce(() => {
      throw Object.assign(new Error("ENOSPC"), { code: "ENOSPC" });
    });
    const res = await rawRequest(server, "/uploads/x.png", {
      method: "POST",
      headers: cookie,
      body: "full disk",
    });
    expect(res.status).toBe(500);
  });

  it("drops an upload well over 16,000,000 bytes and writes nothing", async () => {
    const body = Buffer.alloc(17_000_000, 1);
    await expect(
      rawRequest(server, "/uploads/big.png", {
        method: "POST",
        headers: cookie,
        body,
      }),
    ).rejects.toMatchObject({
      // Windows can report the reset write as ECONNABORTED
      code: expect.stringMatching(/^(ECONNRESET|EPIPE|ECONNABORTED)$/),
    });
    expect(fs.existsSync(path.join(files, storedName(body)))).toBe(false);
  });

  it.each(["/uploads/../config.json", "/uploads/%2e%2e/config.json"])(
    "answers 404 to %s",
    async (url) => {
      expect((await rawRequest(server, url, { headers: cookie })).status).toBe(
        404,
      );
    },
  );

  it("keeps the query string out of the stored name", async () => {
    const res = await rawRequest(server, "/uploads/x.png?y=1", {
      method: "POST",
      headers: cookie,
      body: "query",
    });
    expect(JSON.parse(res.body.toString()).name).toBe(storedName("query"));
  });
});
