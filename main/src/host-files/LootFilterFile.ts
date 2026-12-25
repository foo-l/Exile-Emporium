import { readFile, stat } from "fs/promises";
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
    // before the file is opened: opening a pipe would wait for a writer
    const info = await stat(filePath);
    if (!info.isFile()) return refused("not-readable");
    if (info.size > MAX_FILTER_BYTES) return refused("too-large");
    const stamp = `${info.mtimeMs}:${info.size}:${filePath}`;
    if (stamp === have) return undefined;
    return { stamp, text: await readFile(filePath, "utf8") };
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
    return refused(missing ? "missing" : "not-readable");
  }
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
