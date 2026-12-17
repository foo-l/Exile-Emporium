import { promises as fs, watchFile, unwatchFile } from "fs";
import path from "path";
import { app } from "electron";
import { guessFileLocation } from "./utils";
import { ServerEvents } from "../server";
import { Logger } from "../RemoteLogger";
import { FileWriter } from "./FileWriter";

const POSSIBLE_PATH =
  process.platform === "win32"
    ? [
        "C:\\Program Files (x86)\\Grinding Gear Games\\Path of Exile 2\\logs\\Client.txt",
        "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Path of Exile 2\\logs\\Client.txt",
      ]
    : process.platform === "linux"
      ? [
          path.join(
            app.getPath("home"),
            ".wine/drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile 2/logs/Client.txt",
          ),
          path.join(
            app.getPath("home"),
            ".local/share/Steam/steamapps/common/Path of Exile 2/logs/Client.txt",
          ),
        ]
      : process.platform === "darwin"
        ? [
            path.join(
              app.getPath("home"),
              "Library/Caches/com.GGG.PathOfExile/Logs/Client.txt",
            ),
          ]
        : [];

export class GameLogWatcher {
  private _wantedPath: string | null = null;
  get actualPath() {
    return this._state?.path ?? null;
  }

  private _state: {
    offset: number;
    path: string;
    file: fs.FileHandle;
    isReading: boolean;
    readBuff: Buffer;
    decoder: TextDecoder;
    partialLine: string;
  } | null = null;

  constructor(
    private server: ServerEvents,
    private logger: Logger,
    private fileWriter: FileWriter,
  ) {
    this.server.onEventAnyClient("CLIENT->MAIN::re-parse-log", async () => {
      if (this._state) {
        // so have file and user set allow client-log to true
        if (!this._state.isReading) {
          this.fileWriter.flushClientLogFile();
          this.rewind();
          this._state.isReading = true;
          void this.readToEOF();
        } else {
          this.logger.write(
            "warn [GameLogWatcher] Asked to re-parse log but currently reading, skipping",
          );
        }
      }
    });
  }

  private readsLog = false;
  private cloudGame = false;
  private cloudWarned = false;

  /** Whether the game runs on a remote computer (GeForce NOW). */
  setCloudGame(cloudGame: boolean) {
    this.cloudGame = cloudGame;
    this.warnAboutCloudGame();
  }

  // One line each time both become true, not one per settings save.
  private warnAboutCloudGame() {
    const applies = this.readsLog && this.cloudGame;
    if (applies && !this.cloudWarned) {
      this.logger.write(
        "warn [GameLogWatcher] The game runs through GeForce NOW, which keeps Client.txt on the remote computer. The XP tracker and the client log get no data.",
      );
    }
    this.cloudWarned = applies;
  }

  async restart(logFile: string, readLog: boolean) {
    this.readsLog = readLog;
    this.warnAboutCloudGame();

    if (!readLog) {
      this.logger.write("info [GameLogWatcher] disabled");
      // Forget the path, so that turning reading on again with the same path watches again.
      this._wantedPath = null;
      await this.closeFile();
      return;
    }

    if (this._wantedPath !== logFile) {
      this._wantedPath = logFile;
      await this.closeFile();
    } else {
      return;
    }

    if (!logFile.length) {
      const guessedPath = await guessFileLocation(POSSIBLE_PATH);
      if (guessedPath) {
        logFile = guessedPath;
      } else {
        if (guessedPath === null) {
          this.logger.write(
            "error [GameLogWatcher] Found 2 log files, please enter one into settings:",
          );
          for (const path of POSSIBLE_PATH) {
            this.logger.write(`\n ${path}`);
          }
        } else {
          this.logger.write("error [GameLogWatcher] No log file found");
        }
        this._wantedPath = null;
        return;
      }
    }

    try {
      const file = await fs.open(logFile, "r");
      const stats = await file.stat();
      watchFile(logFile, { interval: 450 }, this.handleFileChange.bind(this));
      this._state = {
        path: logFile,
        file,
        offset: stats.size,
        isReading: false,
        readBuff: Buffer.allocUnsafe(64 * 1024),
        decoder: new TextDecoder(),
        partialLine: "",
      };
    } catch {
      // Forget the path, so that the next settings save with it tries again.
      this._wantedPath = null;
      this.logger.write("error [GameLogWatcher] Failed to watch file.");
    }
  }

  private async closeFile() {
    const state = this._state;
    if (!state) return;
    // cleared first, so that a read in progress stops instead of reading a closed file
    this._state = null;
    unwatchFile(state.path);
    await state.file.close();
  }

  private handleFileChange() {
    if (this._state && !this._state.isReading) {
      this._state.isReading = true;
      void this.readToEOF();
    }
  }

  private async readToEOF() {
    const state = this._state;
    if (!state) return;

    try {
      // restart may close the file and replace the state during any await
      while (this._state === state) {
        const { bytesRead } = await state.file.read(
          state.readBuff,
          0,
          state.readBuff.length,
          state.offset,
        );
        if (this._state !== state) return;

        if (bytesRead) {
          // A line or a character can span two reads: decode one stream and keep the unfinished line.
          const str =
            state.partialLine +
            state.decoder.decode(state.readBuff.subarray(0, bytesRead), {
              stream: true,
            });
          const lines = str.split("\n");
          state.partialLine = lines.pop()!;
          this.server.sendEventTo("broadcast", {
            name: "MAIN->CLIENT::game-log",
            payload: {
              lines: lines
                .map((line) => line.trim())
                .filter((line) => line.length),
            },
          });
          state.offset += bytesRead;
        } else if ((await state.file.stat()).size < state.offset) {
          // The file was truncated: read it again from the start.
          if (this._state === state) this.rewind();
        } else {
          return;
        }
      }
    } catch (error) {
      if (this._state === state) {
        this.logger.write(
          `error [GameLogWatcher] Failed to read the log file: ${String(error)}`,
        );
      }
    } finally {
      state.isReading = false;
    }
  }

  private rewind() {
    if (!this._state) return;
    this._state.offset = 0;
    this._state.decoder = new TextDecoder();
    this._state.partialLine = "";
  }
}
