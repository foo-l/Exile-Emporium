import type { ServerEvents } from "../server";
import { app } from "electron";
import fs from "fs/promises";
import path from "path";
import { setTimeout as sleep } from "timers/promises";

// Windows refuses to replace a file that another process (an antivirus scan,
// an indexer) has open. VS Code's pfs.rename retries the same codes this way.
const RENAME_RETRY_CODES = ["EACCES", "EPERM", "EBUSY"];
const RENAME_RETRY_MS = 60_000;

async function renameOver(from: string, to: string) {
  const start = Date.now();
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(from, to);
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code ?? "";
      if (
        process.platform !== "win32" ||
        !RENAME_RETRY_CODES.includes(code) ||
        Date.now() - start >= RENAME_RETRY_MS
      ) {
        throw err;
      }
      await sleep(Math.min(100, attempt * 10));
    }
  }
}

export class ConfigStore {
  private isTmpFile = false;
  private saving = Promise.resolve();
  private cfgPath = path.join(
    app.getPath("userData"),
    "apt-data",
    "config.json",
  );

  constructor(server: ServerEvents) {
    server.onEventAnyClient("CLIENT->MAIN::save-config", (cfg) => {
      this.save(cfg.contents, cfg.isTemporary);
      server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::config-changed",
        payload: { contents: cfg.contents },
      });
    });
  }

  async load(): Promise<string | null> {
    let contents: string | null = null;
    try {
      contents = await fs.readFile(this.cfgPath, "utf8");
    } catch {}
    return contents;
  }

  private save(contents: string, tmp: boolean) {
    if (process.env.VITE_DEV_SERVER_URL) return;

    // One write at a time, in the order the saves came, so an older save that
    // finishes late never overwrites a newer one. write() never rejects.
    this.saving = this.saving.then(async () => {
      await this.write(contents, tmp);
    });
  }

  private async write(contents: string, tmp: boolean) {
    if (tmp && !this.isTmpFile) {
      this.cfgPath += ".tmp";
      this.isTmpFile = true;
    }
    // Written beside the target, flushed, then renamed over it, so a failed
    // or interrupted save never leaves the config cut short.
    const part = `${this.cfgPath}.saving`;
    try {
      await fs.mkdir(path.dirname(this.cfgPath), { recursive: true });
      await fs.writeFile(part, contents, { flush: true });
      await renameOver(part, this.cfgPath);
    } catch {
      // The app exits next; a leftover part file is replaced by the next save.
      await fs.rm(part, { force: true }).catch(() => undefined);
      app.exit(1);
    }
  }
}
