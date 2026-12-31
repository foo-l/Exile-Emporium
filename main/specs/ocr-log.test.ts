import { mkdtemp, readdir, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OcrLog } from "../src/host-files/OcrLog";
import { createFakeServer } from "./fake-server";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The signature and the start of the header of a PNG file of this size. */
function png(width: number, height: number) {
  const bytes = Buffer.alloc(24);
  PNG.copy(bytes);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "ascii");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

/** A capture whose PNG is these bytes. */
const capture = (bytes: Buffer) => ({ toPNG: () => bytes });

describe("the record of screen reads", () => {
  let dir: string;
  let fake: ReturnType<typeof createFakeServer>;
  let log: OcrLog;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "ocr-log-"));
    fake = createFakeServer();
    log = new OcrLog(path.join(dir, "ocr-log"), fake.server, fake.logger);
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  const records = async () =>
    (await readFile(path.join(dir, "ocr-log", "ocr-log.ndjson"), "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

  it("writes nothing while it is off, and does not encode the capture", async () => {
    const toPNG = vi.fn(() => PNG);
    expect(await log.record({ toPNG }, ["a line"])).toBeUndefined();
    expect(toPNG).not.toHaveBeenCalled();
    await expect(readdir(path.join(dir, "ocr-log"))).rejects.toThrow();
  });

  it("keeps the screenshot, and the lines read with its path", async () => {
    log.enabled = true;
    const read = await log.record(capture(PNG), [
      "Rare Item",
      "+5 to Strength",
    ]);

    expect(read).toBeDefined();
    expect(await readFile(read!.screenshot)).toEqual(PNG);
    expect(path.dirname(read!.screenshot)).toBe(path.join(dir, "ocr-log"));
    expect(await records()).toEqual([
      {
        type: "read",
        id: read!.id,
        time: expect.any(String),
        screenshot: read!.screenshot,
        lines: ["Rare Item", "+5 to Strength"],
      },
    ]);
  });

  it("adds the size and the language of the read", async () => {
    log.enabled = true;
    const read = await log.record(capture(png(1920, 1080)), ["x"], "ko");

    expect(await records()).toEqual([
      {
        type: "read",
        id: read!.id,
        time: expect.any(String),
        screenshot: read!.screenshot,
        width: 1920,
        height: 1080,
        language: "ko",
        lines: ["x"],
      },
    ]);
  });

  it("adds what the price check made of a read it knows", async () => {
    log.enabled = true;
    const read = await log.record(capture(PNG), ["x"]);
    fake.emit("CLIENT->MAIN::ocr-log-result", {
      id: read!.id,
      item: { name: "Item" },
      filters: [{ ref: "a" }],
      request: { query: {} },
    });
    await log.idle();

    expect((await records())[1]).toEqual({
      type: "result",
      id: read!.id,
      time: expect.any(String),
      item: { name: "Item" },
      filters: [{ ref: "a" }],
      request: { query: {} },
    });
  });

  it("ignores a result for a read it did not make, or one that is too large", async () => {
    log.enabled = true;
    const read = await log.record(capture(PNG), ["x"]);
    fake.emit("CLIENT->MAIN::ocr-log-result", {
      id: "../../etc/passwd",
      item: 1,
      filters: 1,
      request: 1,
    });
    fake.emit("CLIENT->MAIN::ocr-log-result", {
      id: read!.id,
      item: "x".repeat(300_000),
      filters: 1,
      request: 1,
    });
    await log.idle();

    expect(await records()).toHaveLength(1);
  });

  it("adds what the player corrected after a read it knows", async () => {
    log.enabled = true;
    const read = await log.record(capture(PNG), ["x"]);
    fake.emit("CLIENT->MAIN::ocr-log-correction", {
      id: read!.id,
      text: "Item Class: Bows",
    });
    fake.emit("CLIENT->MAIN::ocr-log-correction", {
      id: read!.id,
      item: { name: "Item" },
      filters: [{ ref: "a" }],
      request: { query: {} },
    });
    fake.emit("CLIENT->MAIN::ocr-log-correction", {
      id: "../../etc/passwd",
      text: "x",
    });
    fake.emit("CLIENT->MAIN::ocr-log-correction", {
      id: read!.id,
      text: "x".repeat(300_000),
    });
    await log.idle();

    expect((await records()).slice(1)).toEqual([
      {
        type: "correction",
        id: read!.id,
        time: expect.any(String),
        text: "Item Class: Bows",
      },
      {
        type: "correction",
        id: read!.id,
        time: expect.any(String),
        item: { name: "Item" },
        filters: [{ ref: "a" }],
        request: { query: {} },
      },
    ]);
  });

  it("keeps the newest 100 screenshots and no other file", async () => {
    log.enabled = true;
    const ids: string[] = [];
    for (let i = 0; i < 102; i += 1) {
      ids.push((await log.record(capture(PNG), [String(i)]))!.id);
    }

    const files = (await readdir(path.join(dir, "ocr-log"))).sort();
    expect(files.filter((f) => f.endsWith(".png"))).toHaveLength(100);
    expect(files).toContain("ocr-log.ndjson");
    expect(files.some((f) => f.startsWith(ids[0]))).toBe(false);
    expect(files.some((f) => f.startsWith(ids[101]))).toBe(true);
  });

  it("reports a failure to write and keeps the read going", async () => {
    log.enabled = true;
    // a folder below a file cannot be made on any system
    await writeFile(path.join(dir, "file"), "");
    const bad = new OcrLog(
      path.join(dir, "file", "ocr-log"),
      fake.server,
      fake.logger,
    );
    bad.enabled = true;

    expect(await bad.record(capture(PNG), ["x"])).toBeUndefined();
    expect(fake.logger.history).toContain("warn [OcrLog]");
  });
});
