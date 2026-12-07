import { parentPort } from "worker_threads";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter";
import * as Bindings from "./wasm-bindings";
import { HeistGemFinder } from "./HeistGemFinder";
import { decodePngToBgra, decodePngToGrayscale } from "./image";

let _heistGems: HeistGemFinder;
let _changeLangPromise = Promise.resolve();

const WorkerBody = {
  async init(binDir: string) {
    await Bindings.init(binDir);
    _heistGems = await HeistGemFinder.create(binDir);
  },
  async changeLanguage(lang: string, binDir: string) {
    await _changeLangPromise;
    _changeLangPromise = Bindings.changeLanguage(lang, binDir);
    await _changeLangPromise;
  },
  async findHeistGems(png: Uint8Array) {
    await _changeLangPromise;
    if (!_heistGems) throw new Error("Heist gem OCR is not initialized");
    return _heistGems.ocrScreenshot(decodePngToBgra(png));
  },
  async recognizeText(png: Uint8Array) {
    await _changeLangPromise;
    const image = decodePngToGrayscale(png);
    Bindings.ocrSetImage(image.data, image.width, image.height, 1);
    Bindings.tessApi.SetVariable("tessedit_pageseg_mode", "3");
    Bindings.tessApi.Recognize();
    const text = Bindings.tessApi.GetUTF8Text().trim();
    return text
      .split(/\r?\n/)
      .map((line: string) => line.trim())
      .filter(Boolean);
  },
};
Comlink.expose(WorkerBody, nodeEndpoint(parentPort!));

export type WorkerAPI = Comlink.Remote<typeof WorkerBody>;
