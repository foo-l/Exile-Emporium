import { parentPort } from "worker_threads";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import * as Bindings from "./wasm-bindings";
import { HeistGemFinder } from "./HeistGemFinder";
import { bgraToGrayscale, invertImage, type GrayscaleImage } from "./image";
import { readItemCode } from "./item-code";
import type { ImageData } from "./utils";
import { parseTsvWords, readTooltipLines, type OcrWord } from "./tooltip";

let _heistGems: HeistGemFinder | undefined;
let heistGemsError = "";
let currentLanguage = "";
let operationQueue = Promise.resolve();

async function enqueue<T>(operation: () => Promise<T> | T): Promise<T> {
  const result = operationQueue.then(operation);
  operationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return await result;
}

async function ensureLanguage(lang: string, binDir: string) {
  if (lang === currentLanguage)
    return Bindings.tessApi.GetInitLanguagesAsString();
  currentLanguage = "";
  try {
    const activeLanguages = await Bindings.changeLanguage(lang, binDir);
    currentLanguage = lang;
    return activeLanguages;
  } catch (error) {
    currentLanguage = "";
    throw error;
  }
}

function readWords(image: GrayscaleImage, pageMode: string): OcrWord[] {
  // dark text on light, so that Tesseract need not try every line both ways
  const dark = invertImage(image);
  Bindings.ocrSetImage(dark.data, dark.width, dark.height, 1);
  Bindings.tessApi.SetVariable("tessedit_pageseg_mode", pageMode);
  Bindings.tessApi.SetVariable("tessedit_do_invert", "0");
  try {
    Bindings.tessApi.Recognize();
    return parseTsvWords(Bindings.tessApi.GetTSVText(0));
  } finally {
    // the Heist gem lookup shares this Tesseract instance
    Bindings.tessApi.SetVariable("tessedit_do_invert", "1");
  }
}

const WorkerBody = {
  async init(binDir: string) {
    await Bindings.init(binDir);
    // Item text needs Tesseract only. When OpenCV or the lock image fails to
    // load, the worker still starts, and only the Heist gem lookup fails.
    try {
      await Bindings.initOpenCv(binDir);
      _heistGems = await HeistGemFinder.create(binDir);
    } catch (error) {
      heistGemsError = String(error);
    }
  },
  async changeLanguage(lang: string, binDir: string): Promise<string> {
    return await enqueue(async () => {
      return await ensureLanguage(lang, binDir);
    });
  },
  async findHeistGems(image: ImageData, lang: string, binDir: string) {
    return await enqueue(async () => {
      await ensureLanguage(lang, binDir);
      if (!_heistGems) {
        throw new Error(`Heist gem OCR is not initialized: ${heistGemsError}`);
      }
      return _heistGems.ocrScreenshot(image);
    });
  },
  // needs neither Tesseract nor a language, so it does not go through the queue
  readItemCode(image: ImageData): string | undefined {
    return readItemCode(image);
  },
  async recognizeText(image: ImageData, lang: string, binDir: string) {
    return await enqueue(async () => {
      await ensureLanguage(lang, binDir);
      // the tooltip alone when one stands out, otherwise all text of the window
      return readTooltipLines(bgraToGrayscale(image), readWords);
    });
  },
};
Comlink.expose(WorkerBody, nodeEndpoint(parentPort!));

export type WorkerAPI = Comlink.Remote<typeof WorkerBody>;
