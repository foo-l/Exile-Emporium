import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  workers: 0,
  api: {
    init: vi.fn(),
    changeLanguage: vi.fn(),
    recognizeText: vi.fn(),
    findHeistGems: vi.fn(),
  },
}));

vi.mock("worker_threads", () => ({
  Worker: class {
    constructor() {
      state.workers += 1;
    }
  },
}));
vi.mock("../../main/node_modules/comlink", () => ({
  wrap: () => state.api,
  transfer: (value: unknown) => value,
}));
vi.mock("../../main/node_modules/comlink/dist/umd/node-adapter", () => ({
  default: (worker: unknown) => worker,
}));
vi.mock("../../main/node_modules/electron", () => ({
  app: {
    getPath: () => "/nowhere",
    getAppPath: () => "/nowhere",
    isPackaged: false,
  },
}));

import { OcrWorker } from "../../main/src/vision/link-main";

const PNG = new Uint8Array([1, 2, 3]);

describe("OcrWorker", () => {
  beforeEach(() => {
    state.workers = 0;
    for (const method of Object.values(state.api)) method.mockReset();
    state.api.recognizeText.mockResolvedValue(["a line"]);
  });

  it("starts the worker thread with the first recognition, not before", async () => {
    const ocr = new OcrWorker();
    expect(state.workers).toBe(0);

    expect(await ocr.recognizeText(PNG, "en")).toEqual(["a line"]);
    await ocr.recognizeText(PNG, "en");

    expect(state.workers).toBe(1);
    expect(state.api.init).toHaveBeenCalledTimes(1);
  });

  it("starts one worker when two calls arrive together", async () => {
    const ocr = new OcrWorker();

    await Promise.all([
      ocr.recognizeText(PNG, "en"),
      ocr.findHeistGems(PNG, "en"),
    ]);

    expect(state.workers).toBe(1);
    expect(state.api.init).toHaveBeenCalledTimes(1);
  });

  it("warming up starts the worker and loads the language", async () => {
    const ocr = new OcrWorker();

    await ocr.updateOptions("ru");

    expect(state.workers).toBe(1);
    expect(state.api.changeLanguage).toHaveBeenCalledWith(
      "ru",
      expect.any(String),
    );
  });

  it("still recognizes after the worker failed to initialise", async () => {
    state.api.init.mockRejectedValue(new Error("no assets"));
    const ocr = new OcrWorker();

    expect(await ocr.recognizeText(PNG, "en")).toEqual(["a line"]);
  });
});
