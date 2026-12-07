import fs from "fs/promises";
import type { ImageData } from "./utils";

let tessModule: any;
export let tessApi: any;
export let cv: any;

export async function init(binDir: string) {
  const tessInstantiate = (
    await import("file://" + binDir + "/tesseract-core-simd.js")
  ).default;
  tessModule = await tessInstantiate();
  tessApi = new tessModule.TessBaseAPI();

  const cvPromise = (await import("file://" + binDir + "/opencv.js")).default;
  cv = await cvPromise;
}

export async function changeLanguage(lang: string, binDir: string) {
  const config = JSON.parse(
    await fs.readFile(binDir + "/OCR_LANGUAGES.json", "utf8"),
  ) as { languages: Record<string, { model: string }> };
  const model = config.languages[lang]?.model;
  if (!model) throw new Error(`Unsupported OCR language: ${lang}`);
  const langData = await fs.readFile(binDir + `/${model}.traineddata`);
  tessModule.FS.writeFile(`${model}.traineddata`, langData);
  if (tessApi.Init(null, model, tessModule.OEM_DEFAULT)) {
    throw new Error("Could not initialize tesseract.");
  }
  tessModule.FS.unlink(`${model}.traineddata`);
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
