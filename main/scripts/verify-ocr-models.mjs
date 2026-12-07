import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import * as Comlink from "comlink";
import nodeEndpoint from "comlink/dist/umd/node-adapter.js";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const assetDir = path.join(rootDir, "build/cv-ocr");
const languageConfig = JSON.parse(
  await fs.readFile(path.join(rootDir, "ocr-languages.json"), "utf8"),
);
const worker = new Worker(path.join(rootDir, "dist/vision.js"));
const api = Comlink.wrap(nodeEndpoint(worker));

try {
  await api.init(assetDir);
  for (const language of Object.keys(languageConfig.languages)) {
    await api.changeLanguage(language, assetDir);
    process.stdout.write(`Loaded OCR model: ${language}\n`);
  }
} finally {
  api[Comlink.releaseProxy]();
  await worker.terminate();
}
