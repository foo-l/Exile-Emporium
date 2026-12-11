import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ServerEvents } from "../src/server";

vi.mock("electron", () => ({
  app: { getPath: vi.fn(), exit: vi.fn() },
}));

import { app } from "electron";
import { ConfigStore } from "../src/host-files/ConfigStore";

type SaveConfig = (cfg: { contents: string; isTemporary: boolean }) => void;

let userData: string;
let cfgPath: string;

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
  const store = new ConfigStore(server);
  const save = (contents: string, isTemporary = false) =>
    saveConfig!({ contents, isTemporary });
  return { store, save, sendEventTo };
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

describe("ConfigStore", () => {
  beforeEach(async () => {
    userData = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-config-"));
    cfgPath = path.join(userData, "apt-data", "config.json");
    vi.mocked(app.getPath).mockReturnValue(userData);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.mocked(app.exit).mockClear();
    vi.unstubAllEnvs();
    await fs.rm(userData, { recursive: true, force: true });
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

  it("creates apt-data, saves the config and broadcasts it", async () => {
    const { save, sendEventTo } = createStore();
    save("A");

    await waitForFile(cfgPath, "A");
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
  });

  it("exits with code 1 when the config cannot be written", async () => {
    vi.spyOn(fs, "writeFile").mockRejectedValueOnce(
      Object.assign(new Error("EACCES: permission denied"), {
        code: "EACCES",
      }),
    );
    createStore().save("A");

    await vi.waitFor(() => expect(app.exit).toHaveBeenCalledWith(1));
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
    const writes: Promise<void>[] = [];
    vi.spyOn(fs, "writeFile").mockImplementation((...args) => {
      const write = (args[1] === "A" ? holdA : Promise.resolve()).then(() =>
        realWriteFile(...args),
      );
      writes.push(write);
      if (args[1] === "B") void write.then(markB);
      return write;
    });
    const { save } = createStore();

    save("A");
    save("B");
    // A store that serializes saves starts B only after A, so do not wait for B forever.
    await Promise.race([
      bWritten,
      new Promise((resolve) => setTimeout(resolve, 200)),
    ]);
    releaseA();
    await vi.waitFor(() => expect(writes).toHaveLength(2));
    await Promise.all(writes);

    expect(await fs.readFile(cfgPath, "utf8")).toBe("B");
  });

  // bug: config.json is written in place, so a write that fails midway leaves it cut short
  it.fails(
    "keeps the previous config.json when a write fails midway",
    async () => {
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
    },
  );
});
