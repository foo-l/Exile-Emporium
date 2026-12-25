import type { Stats } from "fs";
import { open, stat, type FileHandle } from "fs/promises";
import path from "path";
import type { LootFilterError, LootFilterRead } from "@ipc/types";
import type { ServerEvents } from "../server";

export const MAX_FILTER_BYTES = 2 * 1024 * 1024;

/**
 * The text of the player's loot filter, or why it cannot be read; undefined
 * when that is what `have`, the stamp of an earlier read, stands for.
 */
export async function readLootFilter(
  filePath: string,
  have: string | null,
): Promise<LootFilterRead | undefined> {
  const refused = (error: LootFilterError) => {
    const stamp = `${error}:${filePath}`;
    return stamp === have ? undefined : { stamp, error };
  };
  try {
    if (
      !path.isAbsolute(filePath) ||
      path.extname(filePath).toLowerCase() !== ".filter"
    ) {
      return refused("not-readable");
    }
    const problem = (info: Stats): LootFilterError | undefined => {
      if (!info.isFile()) return "not-readable";
      return info.size > MAX_FILTER_BYTES ? "too-large" : undefined;
    };
    const stampOf = (info: Stats) => `${info.mtimeMs}:${info.size}:${filePath}`;
    // before the file is opened: opening a pipe would wait for a writer
    const found = await stat(filePath);
    const foundProblem = problem(found);
    if (foundProblem) return refused(foundProblem);
    if (stampOf(found) === have) return undefined;

    const file = await open(filePath);
    try {
      // the path can name another file by now, and the file can still grow
      const opened = await file.stat();
      const openedProblem = problem(opened);
      if (openedProblem) return refused(openedProblem);
      const bytes = await readPastLimit(file);
      if (bytes.length > MAX_FILTER_BYTES) return refused("too-large");
      return { stamp: stampOf(opened), text: bytes.toString("utf8") };
    } finally {
      await file.close();
    }
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
    return refused(missing ? "missing" : "not-readable");
  }
}

/** The contents, up to one byte more than the limit. */
async function readPastLimit(file: FileHandle): Promise<Buffer> {
  const buffer = Buffer.alloc(MAX_FILTER_BYTES + 1);
  let length = 0;
  let bytesRead: number;
  // one read can return less than the file still holds
  do {
    ({ bytesRead } = await file.read(buffer, length, buffer.length - length));
    length += bytesRead;
  } while (bytesRead > 0);
  return buffer.subarray(0, length);
}

/** Reads the one file the user named, when the settings arrive or an item is checked. It never writes it. */
export class LootFilterFile {
  private filePath = "";
  private sent: string | null = null;

  constructor(private server: ServerEvents) {
    server.onEventAnyClient(
      "CLIENT->MAIN::read-loot-filter",
      async ({ have }) => {
        await this.send(have);
      },
    );
  }

  async update(filePath: string) {
    this.filePath = filePath;
    await this.send(this.sent);
  }

  private async send(have: string | null) {
    const { filePath } = this;
    if (!filePath) return;
    const read = await readLootFilter(filePath, have);
    // the path can change while the file is read
    if (!read || filePath !== this.filePath) return;
    this.sent = read.stamp;
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::loot-filter",
      payload: read,
    });
  }
}
