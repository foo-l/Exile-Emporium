import { parentPort } from "worker_threads";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import * as Bindings from "./wasm-bindings";
import { HeistGemFinder } from "./HeistGemFinder";
import { decodePngToBgra, decodePngToGrayscale, enlargeForOcr } from "./image";
import { findTooltipLines, parseTsvWords } from "./tooltip";

let _heistGems: HeistGemFinder;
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

const WorkerBody = {
  async init(binDir: string) {
    await Bindings.init(binDir);
    _heistGems = await HeistGemFinder.create(binDir);
  },
  async changeLanguage(lang: string, binDir: string): Promise<string> {
    return await enqueue(async () => {
      return await ensureLanguage(lang, binDir);
    });
  },
  async findHeistGems(png: Uint8Array, lang: string, binDir: string) {
    return await enqueue(async () => {
      await ensureLanguage(lang, binDir);
      if (!_heistGems) throw new Error("Heist gem OCR is not initialized");
      return _heistGems.ocrScreenshot(decodePngToBgra(png));
    });
  },
  async recognizeText(png: Uint8Array, lang: string, binDir: string) {
    return await enqueue(async () => {
      await ensureLanguage(lang, binDir);
      const image = enlargeForOcr(decodePngToGrayscale(png));
      Bindings.ocrSetImage(image.data, image.width, image.height, 1);
      Bindings.tessApi.SetVariable("tessedit_pageseg_mode", "3");
      Bindings.tessApi.Recognize();
      // the tooltip alone when one stands out, otherwise all text of the window
      const tooltip = findTooltipLines(
        parseTsvWords(Bindings.tessApi.GetTSVText(0)),
      );
      if (tooltip) return tooltip;
      const text = Bindings.tessApi.GetUTF8Text().trim();
      return text
        .split(/\r?\n/)
        .map((line: string) => line.trim())
        .filter(Boolean);
    });
  },
};
Comlink.expose(WorkerBody, nodeEndpoint(parentPort!));

export type WorkerAPI = Comlink.Remote<typeof WorkerBody>;
