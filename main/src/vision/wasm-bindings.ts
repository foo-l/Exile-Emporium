import fs from "fs/promises";
import type { ImageData } from "./utils";
import { resolveOcrModelSet } from "@ipc/OcrLanguage";

let tessModule: any;
export let tessApi: any;
export let cv: any;
let activeLanguageSet = "";

export async function init(binDir: string) {
  const tessInstantiate = (
    await import("file://" + binDir + "/tesseract-core-simd.js")
  ).default;
  tessModule = await tessInstantiate();
  tessApi = new tessModule.TessBaseAPI();
}

/** OpenCV: only the Heist gem lookup uses it. */
export async function initOpenCv(binDir: string) {
  const cvPromise = (await import("file://" + binDir + "/opencv.js")).default;
  cv = await cvPromise;
}

export async function changeLanguage(lang: string, binDir: string) {
  const config = JSON.parse(
    await fs.readFile(binDir + "/OCR_LANGUAGES.json", "utf8"),
  );
  const models = resolveOcrModelSet(lang, config);
  const languageSet = models.join("+");
  if (languageSet === activeLanguageSet) {
    return tessApi.GetInitLanguagesAsString();
  }

  const languageData = await Promise.all(
    models.map(async (model) => ({
      model,
      data: await fs.readFile(binDir + `/${model}.traineddata`),
    })),
  );
  const writtenModels: string[] = [];
  try {
    for (const { model, data } of languageData) {
      tessModule.FS.writeFile(`${model}.traineddata`, data);
      writtenModels.push(model);
    }

    if (activeLanguageSet) tessApi.End();
    activeLanguageSet = "";
    if (tessApi.Init(null, languageSet, tessModule.OEM_DEFAULT)) {
      throw new Error(
        `Could not initialize Tesseract languages: ${languageSet}`,
      );
    }
    activeLanguageSet = languageSet;
    return tessApi.GetInitLanguagesAsString();
  } finally {
    for (const model of writtenModels) {
      tessModule.FS.unlink(`${model}.traineddata`);
    }
  }
}

export function ocrSetImage(
  data: Uint8Array,
  width: number,
  height: number,
  bpp: number,
) {
  const imgPtr = tessModule._malloc(data.byteLength);
  tessModule.HEAPU8.set(data, imgPtr);
  if (bpp === 0) {
    tessApi.SetImage(imgPtr, width, height, 0, Math.ceil(width / 8));
  } else {
    tessApi.SetImage(imgPtr, width, height, bpp, width * bpp);
  }
  tessModule._free(imgPtr);
}

export function cvMatFromImage(img: ImageData) {
  const mat = new cv.Mat(img.height, img.width, cv.CV_8UC4);
  mat.data.set(img.data);
  return mat;
}
