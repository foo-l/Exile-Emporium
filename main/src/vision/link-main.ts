import { Worker } from "worker_threads";
import fs from "fs";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import type { WorkerAPI } from "./link-worker";
import type { ImageData } from "./utils";
import { app } from "electron";
import path from "path";
import { OcrStartError } from "./OcrStartError";

interface RunningWorker {
  api: Comlink.Remote<WorkerAPI>;
  // rejects when the thread errors or exits: Comlink calls to it never settle
  stopped: Promise<never>;
}

// A start that failed is not tried again for this long: every key press and
// settings save would otherwise start a thread and load Tesseract again.
const START_RETRY_MS = 30_000;

export class OcrWorker {
  private binDir = getOcrAssetsDir();
  private running?: Promise<RunningWorker>;
  private startFailure?: { error: unknown; at: number };

  // The worker loads Tesseract and OpenCV. It is started by the first call
  // that needs it, so the app does not pay for it while OCR is unused.
  // A worker that failed to start or stopped is dropped; a later call starts
  // a new one.
  private async start() {
    const failure = this.startFailure;
    if (failure && Date.now() - failure.at < START_RETRY_MS) {
      throw failure.error;
    }
    if (!this.running) {
      const running = this.spawn();
      this.running = running;
      running
        .then(async ({ stopped }) => await stopped)
        .catch(() => {
          if (this.running === running) this.running = undefined;
        });
    }
    return await this.running;
  }

  private async spawn(): Promise<RunningWorker> {
    const worker = new Worker(path.join(__dirname, "vision.js"));
    const stopped = new Promise<never>((_resolve, reject) => {
      worker.on("error", reject);
      worker.on("exit", (code) => {
        reject(new Error(`OCR worker stopped (exit code ${code})`));
      });
    });
    const api = Comlink.wrap<WorkerAPI>(nodeEndpoint(worker));
    try {
      await Promise.race([api.init(this.binDir), stopped]);
    } catch (reason) {
      void worker.terminate();
      const error = new OcrStartError(reason);
      this.startFailure = { error, at: Date.now() };
      throw error;
    }
    return { api, stopped };
  }

  private async call<T>(
    method: (api: Comlink.Remote<WorkerAPI>) => Promise<T>,
  ): Promise<T> {
    const { api, stopped } = await this.start();
    return await Promise.race([method(api), stopped]);
  }

  /** Starts the worker and loads the language ahead of the first use. */
  async updateOptions(lang: string) {
    await this.call(async (api) => await api.changeLanguage(lang, this.binDir));
  }

  async findHeistGems(image: ImageData, lang: string) {
    const copy = transferableCopy(image);
    return await this.call(
      async (api) =>
        await api.findHeistGems(
          Comlink.transfer(copy, [copy.data.buffer]),
          lang,
          this.binDir,
        ),
    );
  }

  /** The item text in a QR code of the documentation site's bridge page. */
  async readItemCode(image: ImageData) {
    const copy = transferableCopy(image);
    return await this.call(
      async (api) =>
        await api.readItemCode(Comlink.transfer(copy, [copy.data.buffer])),
    );
  }

  async recognizeText(image: ImageData, lang: string) {
    const copy = transferableCopy(image);
    return await this.call(
      async (api) =>
        await api.recognizeText(
          Comlink.transfer(copy, [copy.data.buffer]),
          lang,
          this.binDir,
        ),
    );
  }
}

// Only the pixels and their size, in a buffer of their own that can be moved
// to the worker without a second copy.
function transferableCopy({ width, height, data }: ImageData): ImageData {
  return { width, height, data: new Uint8Array(data) };
}

function getOcrAssetsDir() {
  const userOverride = path.join(app.getPath("userData"), "apt-data/cv-ocr");
  const requiredAssets = [
    "tesseract-core-simd.js",
    "tesseract-core-simd.wasm",
    "opencv.js",
    "opencv_js.wasm",
    "OCR_LANGUAGES.json",
    "eng.traineddata",
    "rus.traineddata",
    "chi_tra.traineddata",
    "kor.traineddata",
    "jpn.traineddata",
    "deu.traineddata",
    "spa.traineddata",
    "por.traineddata",
    "fra.traineddata",
    "tha.traineddata",
    "heist-lock.bmp",
  ];
  if (
    requiredAssets.every((asset) =>
      fs.existsSync(path.join(userOverride, asset)),
    )
  ) {
    return userOverride;
  }

  const bundledPath = app.isPackaged
    ? path.join(process.resourcesPath, "cv-ocr")
    : path.join(app.getAppPath(), "build/cv-ocr");
  return bundledPath;
}
