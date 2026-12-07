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
  for (const [language, { model }] of Object.entries(
    languageConfig.languages,
  )) {
    const activeModels = await api.changeLanguage(language, assetDir);
    const expectedModels = model === "eng" ? "eng" : `${model}+eng`;
    if (activeModels !== expectedModels) {
      throw new Error(
        `Expected ${language} to initialize ${expectedModels}, got ${activeModels}`,
      );
    }
    process.stdout.write(`${language}: initialized ${activeModels}\n`);
  }
} finally {
  api[Comlink.releaseProxy]();
  await worker.terminate();
}
