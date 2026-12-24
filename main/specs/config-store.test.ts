import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ServerEvents } from "../src/server";

vi.mock("electron", () => ({
  app: { getPath: vi.fn(), exit: vi.fn() },
}));
vi.mock("uiohook-napi", () => ({ uIOhook: { stop: vi.fn() } }));

import { app } from "electron";
import { uIOhook } from "uiohook-napi";
import { ConfigStore } from "../src/host-files/ConfigStore";
import { Logger } from "../src/RemoteLogger";

type SaveConfig = (cfg: { contents: string; isTemporary: boolean }) => void;

let appData: string;
let userData: string;
let cfgPath: string;
let legacyDir: string;
const realPlatform = process.platform;

function stubPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: platform });
}

function fsError(code: string) {
  return Object.assign(new Error(code), { code });
}

async function aptDataFiles() {
  return (await fs.readdir(path.dirname(cfgPath))).sort();
}

// A ServerEvents that records broadcasts and lets the test send save-config.
function createStore() {
  let saveConfig: SaveConfig | undefined;
  const sendEventTo = vi.fn<ServerEvents["sendEventTo"]>();
  const server: ServerEvents = {
    onEventAnyClient: (name, cb) => {
      if (name === "CLIENT->MAIN::save-config") {
        saveConfig = cb as SaveConfig;
      }
    },
    sendEventTo,
  };
  const logger = new Logger(server);
  const store = new ConfigStore(server, logger);
  const save = (contents: string, isTemporary = false) =>
    saveConfig!({ contents, isTemporary });
  return { store, save, sendEventTo, logger };
}

async function writeConfig(file: string, contents: string) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, contents);
}

async function waitForFile(file: string, contents: string) {
  await vi.waitFor(async () => {
    expect(await fs.readFile(file, "utf8")).toBe(contents);
  });
}

// Every file under dir with its text, and the mtime of every file and folder.
async function snapshot(dir: string, withTimes = true) {
  const entries = await fs.readdir(dir, { recursive: true });
  const all = await Promise.all(
    ["", ...entries].map(async (entry) => {
      const file = path.join(dir, entry);
      const stat = await fs.stat(file);
      return {
        entry,
        text: stat.isFile() ? await fs.readFile(file, "utf8") : null,
        mtimeMs: withTimes ? stat.mtimeMs : null,
      };
    }),
  );
  return all.sort((a, b) => a.entry.localeCompare(b.entry));
}

async function writeLegacy() {
  await writeConfig(
    path.join(legacyDir, "config.json"),
    '{"configVersion":36}',
  );
  await writeConfig(path.join(legacyDir, "files", "a.png"), "PNG");
  await writeConfig(path.join(legacyDir, "cv-ocr", "eng.traineddata"), "OCR");
}

describe("ConfigStore", () => {
  beforeEach(async () => {
    appData = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-config-"));
    userData = path.join(appData, "exile-emporium");
    await fs.mkdir(userData);
    cfgPath = path.join(userData, "apt-data", "config.json");
    legacyDir = path.join(appData, "exiled-exchange-2", "apt-data");
    vi.mocked(app.getPath).mockImplementation((name) =>
      name === "appData" ? appData : userData,
    );
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.mocked(app.exit).mockClear();
    vi.unstubAllEnvs();
    stubPlatform(realPlatform);
    vi.useRealTimers();
    await fs.rm(appData, { recursive: true, force: true });
  });

  it("loads null when there is no config file", async () => {
    await expect(createStore().store.load()).resolves.toBeNull();
  });

  it("loads the exact text of apt-data/config.json", async () => {
    await writeConfig(cfgPath, '{"configVersion":39,"x":"é"}\n');
    await expect(createStore().store.load()).resolves.toBe(
      '{"configVersion":39,"x":"é"}\n',
    );
  });

  describe("settings of Exiled Exchange 2", () => {
    it("copies the old apt-data once when the new one is missing, and only reads the old one", async () => {
      await writeLegacy();
      const before = await snapshot(legacyDir);

      await expect(createStore().store.load()).resolves.toBe(
        '{"configVersion":36}',
      );
      expect(await snapshot(path.dirname(cfgPath), false)).toEqual(
        await snapshot(legacyDir, false),
      );
      expect(await snapshot(legacyDir)).toEqual(before);
      expect(await fs.readdir(userData)).toEqual(["apt-data"]);
    });

    it("ignores the old folder once the new apt-data exists, even without a config.json", async () => {
      await writeLegacy();
      await writeConfig(path.join(userData, "apt-data", "files", "b.png"), "B");

      await expect(createStore().store.load()).resolves.toBeNull();
      expect(await fs.readdir(path.dirname(cfgPath))).toEqual(["files"]);
    });

    it("copies nothing with VITE_DEV_SERVER_URL set", async () => {
      vi.stubEnv("VITE_DEV_SERVER_URL", "http://localhost:5173");
      await writeLegacy();

      await expect(createStore().store.load()).resolves.toBeNull();
      expect(await fs.readdir(userData)).toEqual([]);
    });

    it("after a failed copy, logs it, starts with defaults, leaves no new folder and copies on the next start", async () => {
      await writeLegacy();
      const before = await snapshot(legacyDir);
      vi.spyOn(fs, "cp").mockImplementationOnce(async (_src, dest) => {
        await writeConfig(path.join(String(dest), "config.json"), "{");
        throw fsError("ENOSPC");
      });
      const { store, logger } = createStore();

      await expect(store.load()).resolves.toBeNull();
      expect(logger.history).toContain("ENOSPC");
      expect(await fs.readdir(userData)).toEqual([]);

      await expect(createStore().store.load()).resolves.toBe(
        '{"configVersion":36}',
      );
      expect(await snapshot(legacyDir)).toEqual(before);
    });
  });

  it("creates apt-data, saves the config and broadcasts it", async () => {
    const writeFile = vi.spyOn(fs, "writeFile");
    const { save, sendEventTo } = createStore();
    save("A");

    await waitForFile(cfgPath, "A");
    expect(writeFile).toHaveBeenCalledWith(`${cfgPath}.saving`, "A", {
      flush: true,
    });
    expect(await aptDataFiles()).toEqual(["config.json"]);
    expect(sendEventTo).toHaveBeenCalledWith("broadcast", {
      name: "MAIN->CLIENT::config-changed",
      payload: { contents: "A" },
    });
  });

  it("keeps a config it cannot read: temporary saves go to config.json.tmp for the rest of the session", async () => {
    await writeConfig(cfgPath, "OLD");
    const { save } = createStore();

    save("A", true);
    await waitForFile(`${cfgPath}.tmp`, "A");
    save("B", true);
    await waitForFile(`${cfgPath}.tmp`, "B");
    save("C", false);
    await waitForFile(`${cfgPath}.tmp`, "C");

    expect(await fs.readFile(cfgPath, "utf8")).toBe("OLD");
    expect(await aptDataFiles()).toEqual(["config.json", "config.json.tmp"]);
  });

  it("keeps a config.json that exists but cannot be read: logs it and saves to config.json.tmp", async () => {
    await writeConfig(cfgPath, "OLD");
    const { store, save, logger } = createStore();
    vi.spyOn(fs, "readFile").mockRejectedValueOnce(fsError("EACCES"));

    expect(await store.load()).toBeNull();
    save("DEFAULTS");
    await waitForFile(`${cfgPath}.tmp`, "DEFAULTS");

    expect(await fs.readFile(cfgPath, "utf8")).toBe("OLD");
    expect(logger.history).toContain(
      `error [Config] Could not read ${cfgPath}; it is kept, and settings are saved to config.json.tmp until the next start: Error: EACCES`,
    );
  });

  it("exits with code 1 when the config cannot be written", async () => {
    vi.spyOn(fs, "writeFile").mockRejectedValueOnce(
      Object.assign(new Error("EACCES: permission denied"), {
        code: "EACCES",
      }),
    );
    createStore().save("A");

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
    // app.exit emits no will-quit, so the hook is stopped here
    expect(uIOhook.stop).toHaveBeenCalled();
  });

  it("still writes the next save after one that fails", async () => {
    vi.spyOn(fs, "writeFile").mockRejectedValueOnce(
      Object.assign(new Error("EACCES: permission denied"), {
        code: "EACCES",
      }),
    );
    const { save } = createStore();

    save("A");
    save("B");

    await waitForFile(cfgPath, "B");
    expect(app.exit).toHaveBeenCalledTimes(1);
    expect(app.exit).toHaveBeenCalledWith(1);
  });

  it("writes nothing with VITE_DEV_SERVER_URL set", async () => {
    vi.stubEnv("VITE_DEV_SERVER_URL", "http://localhost:5173");
    const mkdir = vi.spyOn(fs, "mkdir");
    const writeFile = vi.spyOn(fs, "writeFile");
    const { save, sendEventTo } = createStore();

    save("A");
    // A queued write would call mkdir within this tick's microtasks.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mkdir).not.toHaveBeenCalled();
    expect(writeFile).not.toHaveBeenCalled();
    expect(sendEventTo).toHaveBeenCalledTimes(1);
  });

  it("keeps the last of two saves sent in the same tick", async () => {
    const realWriteFile = fs.writeFile;
    let releaseA!: () => void;
    const holdA = new Promise<void>((resolve) => {
      releaseA = resolve;
    });
    let markB!: () => void;
    const bWritten = new Promise<void>((resolve) => {
      markB = resolve;
    });
    vi.spyOn(fs, "writeFile").mockImplementation((...args) => {
      const write = (args[1] === "A" ? holdA : Promise.resolve()).then(() =>
        realWriteFile(...args),
      );
      if (args[1] === "B") void write.then(markB);
      return write;
    });
    const rename = vi.spyOn(fs, "rename");
    const { save } = createStore();

    save("A");
    save("B");
    // A store that serializes saves starts B only after A, so do not wait for B forever.
    await Promise.race([
      bWritten,
      new Promise((resolve) => setTimeout(resolve, 200)),
    ]);
    releaseA();
    await vi.waitFor(() => expect(rename).toHaveBeenCalledTimes(2));
    await Promise.all(rename.mock.results.map((result) => result.value));

    expect(await fs.readFile(cfgPath, "utf8")).toBe("B");
  });

  it("keeps the previous config.json when a write fails midway", async () => {
    await writeConfig(cfgPath, '{"configVersion":39}');
    const realWriteFile = fs.writeFile;
    vi.spyOn(fs, "writeFile").mockImplementationOnce(async (file, data) => {
      await realWriteFile(file, String(data).slice(0, 5));
      throw Object.assign(new Error("ENOSPC: no space left on device"), {
        code: "ENOSPC",
      });
    });
    createStore().save('{"configVersion":40}');

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
    expect(await fs.readFile(cfgPath, "utf8")).toBe('{"configVersion":39}');
    expect(await aptDataFiles()).toEqual(["config.json"]);
  });

  it("off Windows, keeps config.json and removes the temp file when the rename fails", async () => {
    stubPlatform("linux");
    await writeConfig(cfgPath, "OLD");
    const rename = vi
      .spyOn(fs, "rename")
      .mockRejectedValueOnce(fsError("EBUSY"));
    createStore().save("NEW");

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
    expect(rename).toHaveBeenCalledTimes(1);
    expect(await fs.readFile(cfgPath, "utf8")).toBe("OLD");
    expect(await aptDataFiles()).toEqual(["config.json"]);
  });

  it("on Windows, retries a rename that another process blocks", async () => {
    stubPlatform("win32");
    await writeConfig(cfgPath, "OLD");
    const rename = vi
      .spyOn(fs, "rename")
      .mockRejectedValueOnce(fsError("EBUSY"))
      .mockRejectedValueOnce(fsError("EPERM"));
    createStore().save("NEW");

    await waitForFile(cfgPath, "NEW");
    // The third rename is a real one: on a real Windows machine it can meet a real lock and be retried.
    expect(rename.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(app.exit).not.toHaveBeenCalled();
    expect(await aptDataFiles()).toEqual(["config.json"]);
  });

  it("on Windows, gives up after a minute of blocked renames", async () => {
    stubPlatform("win32");
    vi.useFakeTimers({ toFake: ["Date"] });
    await writeConfig(cfgPath, "OLD");
    const rename = vi.spyOn(fs, "rename").mockImplementation(() => {
      vi.setSystemTime(Date.now() + 30_000);
      return Promise.reject(fsError("EBUSY"));
    });
    createStore().save("NEW");

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
    expect(rename).toHaveBeenCalledTimes(2);
    expect(await fs.readFile(cfgPath, "utf8")).toBe("OLD");
    expect(await aptDataFiles()).toEqual(["config.json"]);
  });

  it("on Windows, does not retry a rename error that is not a lock", async () => {
    stubPlatform("win32");
    await writeConfig(cfgPath, "OLD");
    const rename = vi
      .spyOn(fs, "rename")
      .mockRejectedValueOnce(fsError("ENOENT"));
    createStore().save("NEW");

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
    expect(rename).toHaveBeenCalledTimes(1);
    expect(await fs.readFile(cfgPath, "utf8")).toBe("OLD");
    expect(await aptDataFiles()).toEqual(["config.json"]);
  });
});
