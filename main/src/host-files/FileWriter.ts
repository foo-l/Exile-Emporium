import path from "path";
import { app } from "electron";
import { ServerEvents } from "../server";
import { promises as fs, existsSync } from "fs";
import { Logger } from "../RemoteLogger";

enum FileChannel {
  Item = "item",
  ClientLog = "client-log",
}

export class FileWriter {
  // NOTE: not just for csv now, but keeping for back combat
  private defaultUploadsPath = path.join(
    app.getPath("userData"),
    "apt-data",
    "csv-data",
  );

  private uploadsPath = this.defaultUploadsPath;

  private _state: {
    itemFile: fs.FileHandle | null;
    clientLogFile: fs.FileHandle | null;
  } = { itemFile: null, clientLogFile: null };

  private _clientLogOpening: Promise<boolean> | null = null;

  // Node does not keep the order of writes to one file that overlap, so each write and close waits for the one before.
  private _queue: Promise<unknown> = Promise.resolve();

  private _enabled = false;

  private _currentDateTime = 0;

  constructor(
    private server: ServerEvents,
    private logger: Logger,
  ) {
    this.server.onEventAnyClient("CLIENT->MAIN::write-data", async (e) => {
      if (!this._enabled) return;
      if (
        e.action !== "log-item" &&
        e.action !== "session" &&
        e.action !== "client-log-event"
      )
        return;
      if (e.action === "client-log-event") {
        if (!this._state.clientLogFile) {
          const filePath = path.join(this.uploadsPath, "client-log.ndjson");
          // Events do not wait for each other: those that come while the file opens share one open.
          this._clientLogOpening ??= this.openChannel(
            filePath,
            FileChannel.ClientLog,
            true,
          ).finally(() => {
            this._clientLogOpening = null;
          });
          try {
            await this._clientLogOpening;
          } catch (error) {
            this.logger.write(
              `error [FileWriter] Failed to open the client log file: ${String(error)}`,
            );
            return;
          }
        }
        if (e.data.ts < this._currentDateTime) {
          this.logger.write(
            `warn [FileWriter] time just went backwards: ${e.data.ts} < ${this._currentDateTime}`,
          );
        }
        this._currentDateTime = e.data.ts;
        this.writeLine(JSON.stringify(e.data), FileChannel.ClientLog);
        if (e.close) {
          this.closeChannel(FileChannel.ClientLog);
        }
        return;
      }

      if (e.action === "log-item") {
        this.writeLine(e.text, FileChannel.Item);
        return;
      }
      // e.action === "session"
      if (e.start) {
        if (!e.name || !e.header) {
          this.logger.write("error [FileWriter] Invalid session start event.");
          return;
        }
        // The name is typed in the library widget: refuse "../", folders and absolute paths.
        if (path.basename(e.name) !== e.name) {
          this.logger.write(
            "error [FileWriter] Session name must not contain a path.",
          );
          return;
        }

        await this.writeSessionStart(e.name, e.header);
      } else {
        this.closeChannel(FileChannel.Item);
      }
    });
  }

  async restart(enabled: boolean, outputPath: string | null) {
    this._enabled = enabled;
    this.uploadsPath = outputPath ?? this.defaultUploadsPath;
    if (!this.uploadsPath.length) {
      this.uploadsPath = this.defaultUploadsPath;
    }
  }

  public flushClientLogFile() {
    if (this._state?.clientLogFile) {
      this.closeChannel(FileChannel.ClientLog);
    }
  }

  private async writeSessionStart(name: string, header: string) {
    try {
      const filePath = path.join(this.uploadsPath, name + ".csv");
      if (await this.openChannel(filePath, FileChannel.Item)) {
        this.writeLine(header, FileChannel.Item);
      }
    } catch {
      this.logger.write("error [FileWriter] Failed to create session file.");
    }
  }

  private enqueue(
    file: fs.FileHandle,
    operation: (file: fs.FileHandle) => Promise<unknown>,
  ) {
    this._queue = this._queue
      .then(async () => await operation(file))
      .catch((e) => {
        this.logger.write(`error [FileWriter] ${e}`);
      });
  }

  private closeChannel(channel: FileChannel) {
    switch (channel) {
      case FileChannel.Item:
        if (!this._state.itemFile) {
          this.logger.write("error [FileWriter] Channel item already closed.");
          return;
        }
        this.logger.write("info [FileWriter] Channel item closed.");
        this.enqueue(this._state.itemFile, async (file) => {
          await file.close();
        });
        this._state.itemFile = null;
        break;
      case FileChannel.ClientLog:
        if (!this._state.clientLogFile) {
          this.logger.write(
            "error [FileWriter] Channel client-log already closed.",
          );
          return;
        }
        this.logger.write("info [FileWriter] Channel client-log closed.");
        this.enqueue(this._state.clientLogFile, async (file) => {
          await file.close();
        });
        this._state.clientLogFile = null;
        break;

      default:
        this.logger.write("error [FileWriter] Invalid channel.");
        break;
    }
  }

  private writeLine(line: string, channel: FileChannel) {
    switch (channel) {
      case FileChannel.Item:
        if (!this._state.itemFile) {
          this.logger.write(
            "error [FileWriter] Unable to write to channel item, channel closed.",
          );
          return;
        }
        this.enqueue(
          this._state.itemFile,
          async (file) => await file.write(line + "\n"),
        );
        break;
      case FileChannel.ClientLog:
        if (!this._state.clientLogFile) {
          this.logger.write(
            "error [FileWriter] Unable to write to channel client-log, channel closed.",
          );
          return;
        }
        this.enqueue(
          this._state.clientLogFile,
          async (file) => await file.write(line + "\n"),
        );
        break;

      default:
        this.logger.write("error [FileWriter] Invalid channel.");
        break;
    }
  }

  /**
   * Opens a channel, 'w' if file doesn't exist, 'a' if it does
   * @param filePath path to file
   * @param channel Which channel to open
   * @param overwrite if it should open in 'w' always
   * @returns true if a file was created, false if it already existed
   */
  private async openChannel(
    filePath: string,
    channel: FileChannel,
    overwrite: boolean = false,
  ): Promise<boolean> {
    const mode = overwrite || !existsSync(filePath) ? "w" : "a";

    // A file that is opened again must not be truncated under the writes still queued for it.
    await this._queue;
    // The client-log file can be the first thing written to a new output folder.
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const file = await fs.open(filePath, mode);
    switch (channel) {
      case FileChannel.Item:
        this._state.itemFile = file;
        break;
      case FileChannel.ClientLog:
        this._state.clientLogFile = file;
        break;

      default:
        this.logger.write("error [FileWriter] Invalid channel.");
        return false;
    }
    return mode === "w";
  }
}
