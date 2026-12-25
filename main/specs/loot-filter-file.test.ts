import fs, { open, stat } from "fs/promises";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeServer } from "./fake-server";
import {
  LootFilterFile,
  MAX_FILTER_BYTES,
  readLootFilter,
} from "../src/host-files/LootFilterFile";

vi.mock("fs/promises", async (importOriginal) => {
  const real = await importOriginal<typeof import("fs/promises")>();
  return { ...real, stat: vi.fn(real.stat), open: vi.fn(real.open) };
});

let dir: string;
const write = async (name: string, text: string) => {
  const file = path.join(dir, name);
  await fs.writeFile(file, text);
  return file;
};

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "ee2-loot-filter-"));
});

afterEach(async () => {
  await fs.rm(dir, { recursive: true, force: true });
});

describe("readLootFilter", () => {
  it("reads a .filter file, and nothing when the caller has this version", async () => {
    const file = await write("my.FILTER", "Show\n");
    const first = await readLootFilter(file, null);
    expect(first).toEqual({ stamp: expect.any(String), text: "Show\n" });
    expect(await readLootFilter(file, first!.stamp)).toBeUndefined();

    await write("my.FILTER", "Show\nHide\n");
    expect(await readLootFilter(file, first!.stamp)).toMatchObject({
      text: "Show\nHide\n",
    });
  });

  it("reads again when only the modification time changed", async () => {
    const file = await write("a.filter", "Show\n");
    const first = await readLootFilter(file, null);
    await fs.utimes(file, new Date(), new Date(Date.now() + 5000));
    expect(await readLootFilter(file, first!.stamp)).toMatchObject({
      text: "Show\n",
    });
  });

  it("refuses another extension, a folder and a relative path", async () => {
    const ini = await write("poe2.ini", "secret");
    const folder = path.join(dir, "folder.filter");
    await fs.mkdir(folder);
    for (const refused of [ini, folder, "a.filter", 7 as unknown as string]) {
      expect(await readLootFilter(refused, null)).toMatchObject({
        error: "not-readable",
      });
    }
  });

  it("says that a file is missing, once", async () => {
    const file = path.join(dir, "none.filter");
    const first = await readLootFilter(file, null);
    expect(first).toMatchObject({ error: "missing" });
    expect(await readLootFilter(file, first!.stamp)).toBeUndefined();
  });

  it("refuses a file over the limit", async () => {
    const file = await write("big.filter", "#".repeat(MAX_FILTER_BYTES + 1));
    expect(await readLootFilter(file, null)).toMatchObject({
      error: "too-large",
    });
    await write("big.filter", "#".repeat(MAX_FILTER_BYTES));
    expect(await readLootFilter(file, null)).toHaveProperty("text");
  });

  it("refuses a file that grows after its size was looked at", async () => {
    const small = await stat(await write("small.filter", "Show\n"));
    const file = await write("big.filter", "#".repeat(MAX_FILTER_BYTES + 1));

    // before it is opened
    vi.mocked(stat).mockResolvedValueOnce(small);
    expect(await readLootFilter(file, null)).toMatchObject({
      error: "too-large",
    });

    // after it is opened
    const handle = await open(file);
    const close = vi.spyOn(handle, "close");
    vi.spyOn(handle, "stat").mockResolvedValueOnce(small as never);
    vi.mocked(stat).mockResolvedValueOnce(small);
    vi.mocked(open).mockResolvedValueOnce(handle);
    expect(await readLootFilter(file, null)).toMatchObject({
      error: "too-large",
    });
    expect(close).toHaveBeenCalledOnce();
  });

  it("refuses a folder that took the place of the file", async () => {
    const info = await stat(await write("a.filter", "Show\n"));
    const folder = path.join(dir, "b.filter");
    await fs.mkdir(folder);
    vi.mocked(stat).mockResolvedValueOnce(info);
    expect(await readLootFilter(folder, null)).toMatchObject({
      error: "not-readable",
    });
  });
});

describe("LootFilterFile", () => {
  it("reads nothing without a path", async () => {
    const { server, emit, sent } = createFakeServer();
    await new LootFilterFile(server).update("");
    await emit("CLIENT->MAIN::read-loot-filter", { have: null });
    expect(sent("MAIN->CLIENT::loot-filter")).toEqual([]);
  });

  it("sends an unchanged file once, and again to a page that lacks it", async () => {
    const { server, emit, sent } = createFakeServer();
    const service = new LootFilterFile(server);
    const file = await write("a.filter", "Show\n");
    await service.update(file);
    await service.update(file);
    const [{ stamp }] = sent("MAIN->CLIENT::loot-filter");
    await emit("CLIENT->MAIN::read-loot-filter", { have: stamp });
    expect(sent("MAIN->CLIENT::loot-filter")).toHaveLength(1);

    await emit("CLIENT->MAIN::read-loot-filter", { have: null });
    expect(sent("MAIN->CLIENT::loot-filter")).toHaveLength(2);
  });
});
