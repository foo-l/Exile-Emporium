import { Worker } from "worker_threads";
import fs from "fs";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import type { WorkerAPI } from "./link-worker";
import { app } from "electron";
import path from "path";

export class OcrWorker {
  private binDir = getOcrAssetsDir();
  private api: Comlink.Remote<WorkerAPI>;

  private constructor() {
    const worker = new Worker(path.join(__dirname, "vision.js"));
    this.api = Comlink.wrap<WorkerAPI>(nodeEndpoint(worker));
  }

  static async create() {
    const worker = new OcrWorker();
    try {
      await worker.api.init(worker.binDir);
    } catch {}
    return worker;
  }

  async updateOptions(lang: string) {
    try {
      await this.api.changeLanguage(lang, this.binDir);
    } catch {}
  }

  async findHeistGems(png: Uint8Array, lang: string) {
    const transferable = Uint8Array.from(png);
    const result = await this.api.findHeistGems(
      Comlink.transfer(transferable, [transferable.buffer]),
      lang,
      this.binDir,
    );
    return result;
  }

  async recognizeText(png: Uint8Array, lang: string) {
    const transferable = Uint8Array.from(png);
    return this.api.recognizeText(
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
    "ita.traineddata",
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
