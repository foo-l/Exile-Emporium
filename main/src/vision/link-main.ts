import { Worker } from "worker_threads";
import fs from "fs";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import type { WorkerAPI } from "./link-worker";
import { app } from "electron";
import path from "path";

export class OcrWorker {
  private binDir = getOcrAssetsDir();
  private api?: Promise<Comlink.Remote<WorkerAPI>>;

  // The worker loads Tesseract and OpenCV. It is started by the first call
  // that needs it, so the app does not pay for it while OCR is unused.
  private async start() {
    this.api ??= (async () => {
      const worker = new Worker(path.join(__dirname, "vision.js"));
      const api = Comlink.wrap<WorkerAPI>(nodeEndpoint(worker));
      try {
        await api.init(this.binDir);
      } catch {}
      return api;
    })();
    return await this.api;
  }

  /** Starts the worker and loads the language ahead of the first use. */
  async updateOptions(lang: string) {
    try {
      const api = await this.start();
      await api.changeLanguage(lang, this.binDir);
    } catch {}
  }

  async findHeistGems(png: Uint8Array, lang: string) {
    const api = await this.start();
    const transferable = new Uint8Array(png);
    const result = await api.findHeistGems(
      Comlink.transfer(transferable, [transferable.buffer]),
      lang,
      this.binDir,
    );
    return result;
  }

  async recognizeText(png: Uint8Array, lang: string) {
    const api = await this.start();
    const transferable = new Uint8Array(png);
    return await api.recognizeText(
      Comlink.transfer(transferable, [transferable.buffer]),
      lang,
      this.binDir,
    );
  }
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
