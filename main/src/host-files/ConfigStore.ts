import type { ServerEvents } from "../server";
import type { Logger } from "../RemoteLogger";
import { app } from "electron";
import { uIOhook } from "uiohook-napi";
import { stopInputHook } from "../platform/stopInputHook";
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

// The settings folder of upstream Exiled Exchange 2, under appData.
const LEGACY_DATA_DIR = ["exiled-exchange-2", "apt-data"];

async function exists(file: string) {
  return await fs.access(file).then(
    () => true,
    () => false,
  );
}

export class ConfigStore {
  private isTmpFile = false;
  private saving = Promise.resolve();
  private importing?: Promise<void>;
  private cfgPath = path.join(
    app.getPath("userData"),
    "apt-data",
    "config.json",
  );

  constructor(
    server: ServerEvents,
    private logger: Logger,
  ) {
    server.onEventAnyClient("CLIENT->MAIN::save-config", (cfg) => {
      this.save(cfg.contents, cfg.isTemporary);
      server.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::config-changed",
        payload: { contents: cfg.contents },
      });
    });
  }

  async load(): Promise<string | null> {
    await (this.importing ??= this.importLegacy());
    try {
      return await fs.readFile(this.cfgPath, "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      // The renderer starts with the defaults and saves them: they must not
      // replace a config that exists but could not be read.
      if (!this.isTmpFile) {
        this.logger.write(
          `error [Config] Could not read ${this.cfgPath}; it is kept, and settings are saved to config.json.tmp until the next start: ${String(err)}`,
        );
        this.cfgPath += ".tmp";
        this.isTmpFile = true;
      }
      return null;
    }
  }

  // A one-time copy of upstream's settings folder, which is only read. It runs
  // when apt-data is missing, not config.json, so a settings reset keeps the
  // fork's defaults. Copied beside apt-data and renamed, so a failed copy
  // leaves nothing and is tried again on the next start.
  private async importLegacy() {
    if (process.env.VITE_DEV_SERVER_URL) return;
    const dir = path.dirname(this.cfgPath);
    const legacy = path.join(app.getPath("appData"), ...LEGACY_DATA_DIR);
    if ((await exists(dir)) || !(await exists(legacy))) return;

    const part = `${dir}.importing`;
    try {
      await fs.rm(part, { recursive: true, force: true });
      await fs.cp(legacy, part, { recursive: true });
      await renameOver(part, dir);
      this.logger.write(`info [Config] Copied the settings from ${legacy}`);
    } catch (err) {
      this.logger.write(
        `error [Config] Could not copy the settings from ${legacy}, starting with the defaults: ${String(err)}`,
      );
      await fs
        .rm(part, { recursive: true, force: true })
        .catch(() => undefined);
    }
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
      // app.exit emits no will-quit
      stopInputHook(uIOhook, this.logger);
      app.exit(1);
    }
  }
}
