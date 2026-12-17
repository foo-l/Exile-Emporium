import { existsSync } from "fs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import type { IpcEventPayload } from "@ipc/types";
import { createFakeServer } from "./fake-server";

const paths = vi.hoisted(() => ({ userData: "" }));
vi.mock("electron", () => ({ app: { getPath: () => paths.userData } }));

import { FileWriter } from "../src/host-files/FileWriter";

type WriteData = IpcEventPayload<"CLIENT->MAIN::write-data">;

let dir: string;
let open: MockInstance<typeof fs.open>;

async function createWriter(enabled: boolean, outputPath: string | null) {
  const fake = createFakeServer();
  const writer = new FileWriter(fake.server, fake.logger);
  await writer.restart(enabled, outputPath);
  const write = (data: WriteData) =>
    fake.emit("CLIENT->MAIN::write-data", data);
  return { ...fake, writer, write };
}

// Lines are written without awaiting; wait until the file holds them.
async function expectFile(file: string, contents: string, timeout = 1000) {
  await vi.waitFor(
    async () => expect(await fs.readFile(file, "utf8")).toBe(contents),
    { timeout },
  );
}

const start = (name: string, header: string): WriteData => ({
  action: "session",
  start: true,
  name,
  header,
});
const end: WriteData = { action: "session", start: false };
const item = (text: string): WriteData => ({ action: "log-item", text });
const logEvent = (ts: number, close = false): WriteData => ({
  action: "client-log-event",
  data: { type: "log", ts, ms: 0 },
  close,
});

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-file-writer-"));
  paths.userData = dir;
  open = vi.spyOn(fs, "open");
});

afterEach(async () => {
  // Close every file FileWriter opened, also those it lost track of: Node
  // fails the run when a FileHandle is closed by garbage collection.
  for (const { value } of open.mock.results) await (await value).close();
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe("FileWriter", () => {
  it("writes nothing while disabled", async () => {
    const { write } = await createWriter(false, null);
    await write(start("s1", "a,b"));
    await write(item("x"));

    expect(existsSync(path.join(dir, "apt-data"))).toBe(false);
  });

  it("writes a session to <output>/<name>.csv: header, items, then closes", async () => {
    const out = path.join(dir, "out");
    const file = path.join(out, "s1.csv");
    const { write, logger } = await createWriter(true, out);
    await write(start("s1", "a,b"));
    await expectFile(file, "a,b\n");
    await write(item("x"));
    await write(end);

    await expectFile(file, "a,b\nx\n");
    expect(logger.history).toContain("info [FileWriter] Channel item closed.");
  });

  it("appends to an existing session file without a second header", async () => {
    const file = path.join(dir, "s1.csv");
    await fs.writeFile(file, "a,b\nold\n");
    const { write } = await createWriter(true, dir);
    await write(start("s1", "a,b"));
    await write(item("new"));
    await write(end);

    await expectFile(file, "a,b\nold\nnew\n");
  });

  it.each([null, ""])(
    "output path %j writes to apt-data/csv-data",
    async (outputPath) => {
      const { write } = await createWriter(true, outputPath);
      await write(start("s1", "a,b"));
      await write(end);

      await expectFile(
        path.join(dir, "apt-data", "csv-data", "s1.csv"),
        "a,b\n",
      );
    },
  );

  it("logs a session start without a name and writes with no open session", async () => {
    const { write, logger } = await createWriter(true, dir);
    await write({ action: "session", start: true, header: "a,b" });
    await write(item("x"));
    await write(end);

    expect(logger.history).toContain("Invalid session start event.");
    expect(logger.history).toContain("Unable to write to channel item");
    expect(logger.history).toContain("Channel item already closed.");
    expect(await fs.readdir(dir)).toEqual([]);
  });

  it("writes client-log events once the file is open, warns when time goes back and closes on request", async () => {
    const file = path.join(dir, "client-log.ndjson");
    const { write, logger } = await createWriter(true, dir);
    await write(logEvent(5));
    await open.mock.results[0].value;
    await write(logEvent(3, true));

    await vi.waitFor(async () =>
      expect(await fs.readFile(file, "utf8")).toContain('"ts":3'),
    );
    expect(logger.history).toContain("time just went backwards: 3 < 5");
    expect(logger.history).toContain("Channel client-log closed.");
  });

  it("writes the first client-log events to client-log.ndjson, opening it once", async () => {
    const { write } = await createWriter(true, dir);
    await write(logEvent(1));
    await write(logEvent(2));

    await expectFile(
      path.join(dir, "client-log.ndjson"),
      '{"type":"log","ts":1,"ms":0}\n{"type":"log","ts":2,"ms":0}\n',
      300,
    );
    expect(open).toHaveBeenCalledOnce();
  });

  it("creates the output folder for client-log.ndjson", async () => {
    const output = path.join(dir, "csv-data");
    const { write } = await createWriter(true, output);
    await write(logEvent(1));

    await expectFile(
      path.join(output, "client-log.ndjson"),
      '{"type":"log","ts":1,"ms":0}\n',
      300,
    );
  });

  // The server does not wait for one event's handler before the next event.
  it("logs a client log that cannot be opened and tries again", async () => {
    const blocked = path.join(dir, "blocked");
    await fs.writeFile(blocked, "a file where the folder should be");
    const { write, writer, logger } = await createWriter(true, blocked);
    await write(logEvent(1));
    expect(logger.history).toContain("Failed to open the client log file");
    await writer.restart(true, dir);
    await write(logEvent(2));
    await expectFile(
      path.join(dir, "client-log.ndjson"),
      `${JSON.stringify({ type: "log", ts: 2, ms: 0 })}\n`,
    );
  });

  it("writes client-log events that arrive together in order, opening the file once", async () => {
    const { write } = await createWriter(true, dir);
    await Promise.all([write(logEvent(1)), write(logEvent(2))]);

    await expectFile(
      path.join(dir, "client-log.ndjson"),
      '{"type":"log","ts":1,"ms":0}\n{"type":"log","ts":2,"ms":0}\n',
      300,
    );
    expect(open).toHaveBeenCalledOnce();
  });

  // Node does not keep the order of writes to one FileHandle that overlap.
  it("starts a write only after the write before it has finished", async () => {
    const { write } = await createWriter(true, dir);
    await write(start("s1", "a,b"));
    const file = await open.mock.results[0].value;
    const realWrite = file.write.bind(file) as (
      line: string,
    ) => Promise<unknown>;
    let running = 0;
    let overlapped = false;
    vi.spyOn(file, "write").mockImplementation((async (line: string) => {
      overlapped ||= running > 0;
      running++;
      await realWrite(line);
      running--;
    }) as never);

    await Promise.all([write(item("1")), write(item("2")), write(item("3"))]);
    await write(end);

    await expectFile(path.join(dir, "s1.csv"), "a,b\n1\n2\n3\n");
    expect(overlapped).toBe(false);
  });

  it("keeps a session named ../../evil inside the output folder", async () => {
    const { write } = await createWriter(true, path.join(dir, "a", "b"));
    await write(start("../../evil", "a,b"));
    await write(end);

    expect(existsSync(path.join(dir, "evil.csv"))).toBe(false);
  });
});
