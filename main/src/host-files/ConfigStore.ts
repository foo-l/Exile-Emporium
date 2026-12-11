import type { ServerEvents } from "../server";
import { app } from "electron";
import fs from "fs/promises";
import path from "path";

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
    try {
      await fs.mkdir(path.dirname(this.cfgPath), { recursive: true });
      await fs.writeFile(this.cfgPath, contents);
    } catch {
      app.exit(1);
    }
  }
}
