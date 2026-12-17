import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeServer } from "./fake-server";

const paths = vi.hoisted(() => ({ home: "/ee2-test-no-such-dir" }));
const watch = vi.hoisted(() => ({ watchFile: vi.fn(), unwatchFile: vi.fn() }));

vi.mock("electron", () => ({ app: { getPath: () => paths.home } }));

// Real files; only the 450 ms poll is replaced, so a test calls the listener.
vi.mock("fs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("fs")>()),
  ...watch,
}));

import { FileWriter } from "../src/host-files/FileWriter";
import { GameLogWatcher } from "../src/host-files/GameLogWatcher";

const realPlatform = process.platform;
let dir: string;
let logFile: string;
const watchers: GameLogWatcher[] = [];

function setPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

function createWatcher(Watcher = GameLogWatcher) {
  const fake = createFakeServer();
  const writer = new FileWriter(fake.server, fake.logger);
  const flush = vi.spyOn(writer, "flushClientLogFile");
  const watcher = new Watcher(fake.server, fake.logger, writer);
  watchers.push(watcher);
  const received = () =>
    fake.sent("MAIN->CLIENT::game-log").flatMap((payload) => payload.lines);
  return { ...fake, watcher, flush, received };
}

// What fs.watchFile would call when the file changes.
function fileChanged() {
  watch.watchFile.mock.lastCall?.[2]();
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-game-log-"));
  logFile = path.join(dir, "Client.txt");
});

afterEach(async () => {
  // Disabling closes the log file; Node fails the run when garbage collection closes it.
  for (const watcher of watchers.splice(0)) await watcher.restart("", false);
  setPlatform(realPlatform);
  paths.home = "/ee2-test-no-such-dir";
  vi.clearAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe("GameLogWatcher", () => {
  it("skips existing lines and sends the lines appended after a change", async () => {
    await fs.writeFile(logFile, "old line\n");
    const { watcher, sent } = createWatcher();
    await watcher.restart(logFile, true);
    await watcher.restart(logFile, true);

    expect(watch.watchFile).toHaveBeenCalledOnce();
    expect(watch.watchFile).toHaveBeenCalledWith(
      logFile,
      { interval: 450 },
      expect.any(Function),
    );
    expect(watcher.actualPath).toBe(logFile);

    await fs.appendFile(logFile, "line A\r\nline B\n");
    fileChanged();
    await vi.waitFor(() =>
      expect(sent("MAIN->CLIENT::game-log")).toEqual([
        { lines: ["line A", "line B"] },
      ]),
    );
  });

  it("stops watching when disabled and sends nothing more", async () => {
    await fs.writeFile(logFile, "");
    const { watcher, received } = createWatcher();
    await watcher.restart(logFile, true);
    const listener = watch.watchFile.mock.lastCall?.[2];
    await watcher.restart(logFile, false);

    expect(watch.unwatchFile).toHaveBeenCalledWith(logFile);
    expect(watcher.actualPath).toBeNull();
    await fs.appendFile(logFile, "late\n");
    listener();
    expect(received()).toEqual([]);
  });

  it("watches again when turned off and on with the same path", async () => {
    await fs.writeFile(logFile, "");
    const { watcher, received } = createWatcher();
    await watcher.restart(logFile, true);
    await watcher.restart(logFile, false);
    await watcher.restart(logFile, true);

    expect(watcher.actualPath).toBe(logFile);
    await fs.appendFile(logFile, "back\n");
    fileChanged();
    await vi.waitFor(() => expect(received()).toEqual(["back"]));
  });

  it("opens the log again when asked with the same path after a failed open", async () => {
    const { watcher } = createWatcher();
    await watcher.restart(logFile, true);
    expect(watcher.actualPath).toBeNull();

    await fs.writeFile(logFile, "");
    await watcher.restart(logFile, true);
    expect(watcher.actualPath).toBe(logFile);
  });

  it("re-parse-log flushes the client-log file and reads from the start", async () => {
    await fs.writeFile(logFile, "one\ntwo\n");
    const { watcher, emit, flush, received } = createWatcher();
    await watcher.restart(logFile, true);
    await emit("CLIENT->MAIN::re-parse-log", undefined);

    expect(flush).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(received()).toEqual(["one", "two"]));
  });

  it("logs when there is no log file to watch", async () => {
    const { watcher, logger } = createWatcher();
    await watcher.restart("", true);
    await watcher.restart(path.join(dir, "missing.txt"), true);

    expect(logger.history).toContain(
      "error [GameLogWatcher] No log file found",
    );
    expect(logger.history).toContain(
      "error [GameLogWatcher] Failed to watch file.",
    );
    expect(watch.watchFile).not.toHaveBeenCalled();
  });

  it("with no path and two default log files, asks for one and watches neither", async () => {
    const candidates = [
      ".wine/drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile 2/logs/Client.txt",
      ".local/share/Steam/steamapps/common/Path of Exile 2/logs/Client.txt",
    ].map((file) => path.join(dir, file));
    for (const file of candidates) {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, "");
    }
    // The default paths are built at import from the platform and home folder.
    paths.home = dir;
    setPlatform("linux");
    vi.resetModules();
    const linux = await import("../src/host-files/GameLogWatcher");
    const { watcher, logger } = createWatcher(linux.GameLogWatcher);
    await watcher.restart("", true);

    expect(logger.history).toContain("Found 2 log files");
    for (const file of candidates) expect(logger.history).toContain(file);
    expect(watch.watchFile).not.toHaveBeenCalled();
    expect(watcher.actualPath).toBeNull();
  });

  it("sends every line of a 70 KB file whole, once", async () => {
    const lines = Array.from({ length: 1000 }, (_, i) =>
      `line ${i} `.padEnd(69, "x"),
    );
    await fs.writeFile(logFile, lines.join("\n") + "\n");
    const { watcher, emit, received } = createWatcher();
    await watcher.restart(logFile, true);
    await emit("CLIENT->MAIN::re-parse-log", undefined);

    await vi.waitFor(() => expect(received().at(-1)).toBe(lines.at(-1)));
    expect(received()).toEqual(lines);
  });

  it("decodes a Cyrillic line across the 64 KB boundary", async () => {
    await fs.writeFile(logFile, "x".repeat(65530) + "\nПривет мир\n");
    const { watcher, emit, received } = createWatcher();
    await watcher.restart(logFile, true);
    await emit("CLIENT->MAIN::re-parse-log", undefined);

    await vi.waitFor(() => expect(received().join("")).toContain("мир"));
    expect(received().join("")).not.toContain("�");
  });

  it("sends a line appended after the file was truncated", async () => {
    await fs.writeFile(logFile, "a long line written before the truncation\n");
    const { watcher, received } = createWatcher();
    await watcher.restart(logFile, true);
    await fs.writeFile(logFile, "new\n");
    fileChanged();

    await vi.waitFor(() => expect(received()).toEqual(["new"]), {
      timeout: 300,
    });
  });

  it("logs a failed read and reads again at the next change", async () => {
    await fs.writeFile(logFile, "");
    const { watcher, logger, received } = createWatcher();
    await watcher.restart(logFile, true);
    const { file } = (watcher as unknown as { _state: { file: fs.FileHandle } })
      ._state;
    vi.spyOn(file, "read").mockRejectedValueOnce(new Error("disk gone"));

    await fs.appendFile(logFile, "after\n");
    fileChanged();
    await vi.waitFor(() =>
      expect(logger.history).toContain("error [GameLogWatcher] "),
    );
    fileChanged();
    await vi.waitFor(() => expect(received()).toEqual(["after"]));
  });

  it("stops a read quietly when reading is turned off during it", async () => {
    await fs.writeFile(logFile, "x".repeat(300 * 1024) + "\n");
    const { watcher, emit, logger } = createWatcher();
    await watcher.restart(logFile, true);
    const read = vi.spyOn(
      (watcher as unknown as { _state: { file: fs.FileHandle } })._state.file,
      "read",
    );
    await emit("CLIENT->MAIN::re-parse-log", undefined);
    await watcher.restart(logFile, false);
    const reads = read.mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(read.mock.calls.length).toBe(reads);
    expect(logger.history).not.toContain("error");
  });

  const cloudWarning = "The game runs through GeForce NOW";
  const count = (text: string, part: string) => text.split(part).length - 1;

  it("warns once when the log is read and the game runs through GeForce NOW", async () => {
    await fs.writeFile(logFile, "");
    const { watcher, logger } = createWatcher();
    await watcher.restart(logFile, true);
    expect(logger.history).not.toContain(cloudWarning);

    watcher.setCloudGame(true);
    // what a settings save and a second window detection do
    await watcher.restart(logFile, true);
    watcher.setCloudGame(true);

    expect(count(logger.history, cloudWarning)).toBe(1);
  });

  it("warns again when log reading is turned on a second time", async () => {
    const { watcher, logger } = createWatcher();
    watcher.setCloudGame(true);
    await watcher.restart("", true);
    await watcher.restart("", false);
    await watcher.restart("", true);

    expect(count(logger.history, cloudWarning)).toBe(2);
  });

  it("does not warn with log reading off, or with the game on this computer", async () => {
    const { watcher, logger } = createWatcher();
    watcher.setCloudGame(true);
    await watcher.restart("", false);
    watcher.setCloudGame(false);
    await watcher.restart("", true);

    expect(logger.history).not.toContain(cloudWarning);
  });
});
