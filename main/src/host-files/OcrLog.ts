import { appendFile, mkdir, readdir, rm, writeFile } from "fs/promises";
import path from "path";
import type { IpcEventPayload } from "@ipc/types";
import type { Screenshot } from "../platform/GameServices";
import type { Logger } from "../RemoteLogger";
import type { ServerEvents } from "../server";

const KEEP_SCREENSHOTS = 100;
const KNOWN_READS = 20;
const MAX_RESULT_CHARS = 200_000;
const LOG_FILE = "ocr-log.ndjson";

export interface OcrLogRead {
  id: string;
  screenshot: string;
}

/** The size in the header of a PNG file, or undefined when it has none. */
export function pngSize(
  bytes: Uint8Array,
): { width: number; height: number } | undefined {
  const header = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24) return undefined;
  if (header.some((byte, index) => bytes[index] !== byte)) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/**
 * The record of screen reads the user asked for: one folder with the
 * screenshot of each read and `ocr-log.ndjson`, one JSON line for what the
 * screen read recognized, one for what the price check made of it, and one
 * for each correction of the player. It only stores the capture the read
 * already made, and writes nothing while off.
 */
export class OcrLog {
  enabled = false;
  private known: string[] = [];
  private counter = 0;
  private writes: Promise<unknown> = Promise.resolve();

  constructor(
    private dir: string,
    server: ServerEvents,
    private logger: Logger,
  ) {
    server.onEventAnyClient("CLIENT->MAIN::ocr-log-result", (e) => {
      this.writes = this.writes.then(async () => {
        await this.keep("result", e);
      });
    });
    server.onEventAnyClient("CLIENT->MAIN::ocr-log-correction", (e) => {
      this.writes = this.writes.then(async () => {
        await this.keep("correction", e);
      });
    });
  }

  /** Resolves when everything asked so far is written. */
  async idle() {
    await this.writes;
  }

  async record(
    screenshot: Pick<Screenshot, "toPNG">,
    lines: string[],
    language?: string,
  ): Promise<OcrLogRead | undefined> {
    if (!this.enabled) return undefined;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    this.counter += 1;
    const id = `ocr-${stamp}-${String(this.counter).padStart(6, "0")}`;
    const file = path.join(this.dir, `${id}.png`);
    try {
      const png = screenshot.toPNG();
      await mkdir(this.dir, { recursive: true });
      await writeFile(file, png);
      await this.append({
        type: "read",
        id,
        time: new Date().toISOString(),
        screenshot: file,
        // the size and the language of the read: a misread of another
        // resolution or language is analyzed apart from these
        ...pngSize(png),
        ...(language ? { language } : {}),
        lines,
      });
      this.known = [...this.known, id].slice(-KNOWN_READS);
      await this.prune();
      return { id, screenshot: file };
    } catch (error) {
      this.logger.write(
        `warn [OcrLog] Could not keep the screen read: ${String(error)}`,
      );
      return undefined;
    }
  }

  /** One line for what the price check made of a read, or for what the player corrected. */
  private async keep(
    type: "result" | "correction",
    {
      id,
      ...kept
    }: IpcEventPayload<
      "CLIENT->MAIN::ocr-log-result" | "CLIENT->MAIN::ocr-log-correction"
    >,
  ) {
    // an id this process made, and a size a price check can reach
    if (!this.known.includes(id)) return;
    if (JSON.stringify(kept).length > MAX_RESULT_CHARS) return;
    try {
      await this.append({ type, id, time: new Date().toISOString(), ...kept });
    } catch (error) {
      this.logger.write(
        `warn [OcrLog] Could not keep the ${type} of a screen read: ${String(error)}`,
      );
    }
  }

  private async append(record: object) {
    await appendFile(
      path.join(this.dir, LOG_FILE),
      `${JSON.stringify(record)}\n`,
    );
  }

  // Only this class's own screenshots are removed, oldest first by name.
  private async prune() {
    const screenshots = (await readdir(this.dir))
      .filter((name) => /^ocr-.*\.png$/.test(name))
      .sort();
    for (const name of screenshots.slice(0, -KEEP_SCREENSHOTS)) {
      await rm(path.join(this.dir, name), { force: true });
    }
  }
}
