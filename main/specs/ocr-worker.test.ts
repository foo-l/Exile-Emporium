import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  workers: 0,
  last: undefined as undefined | import("events").EventEmitter,
  terminated: 0,
  api: {
    init: vi.fn(),
    changeLanguage: vi.fn(),
    recognizeText: vi.fn(),
    findHeistGems: vi.fn(),
  },
}));

vi.mock("worker_threads", async () => {
  const { EventEmitter } = await import("events");
  return {
    Worker: class extends EventEmitter {
      constructor() {
        super();
        state.workers += 1;
        state.last = this;
      }
      terminate() {
        state.terminated += 1;
        this.emit("exit", 1);
        return Promise.resolve(1);
      }
    },
  };
});
vi.mock("comlink", () => ({
  wrap: () => state.api,
  transfer: (value: unknown) => value,
}));
vi.mock("comlink/dist/umd/node-adapter", () => ({
  default: (worker: unknown) => worker,
}));
vi.mock("electron", () => ({
  app: {
    getPath: () => "/nowhere",
    getAppPath: () => "/nowhere",
    isPackaged: false,
  },
}));

import { OcrWorker } from "../src/vision/link-main";
import { OcrStartError } from "../src/vision/OcrStartError";

const CAPTURE = {
  width: 1,
  height: 1,
  data: new Uint8Array([1, 2, 3, 255]),
  toPNG: () => new Uint8Array([0x89]),
};

describe("OcrWorker", () => {
  beforeEach(() => {
    state.workers = 0;
    state.terminated = 0;
    for (const method of Object.values(state.api)) method.mockReset();
    state.api.recognizeText.mockResolvedValue(["a line"]);
  });

  it("starts the worker thread with the first recognition, not before", async () => {
    const ocr = new OcrWorker();
    expect(state.workers).toBe(0);

    expect(await ocr.recognizeText(CAPTURE, "en")).toEqual(["a line"]);
    await ocr.recognizeText(CAPTURE, "en");

    expect(state.workers).toBe(1);
    expect(state.api.init).toHaveBeenCalledTimes(1);
  });

  it("sends the worker a copy of the pixels with their size, and no PNG", async () => {
    const ocr = new OcrWorker();
    await ocr.recognizeText(CAPTURE, "en");

    const [image] = state.api.recognizeText.mock.lastCall!;
    expect(image).toEqual({ width: 1, height: 1, data: CAPTURE.data });
    expect(image.data).not.toBe(CAPTURE.data);
  });

  it("starts one worker when two calls arrive together", async () => {
    const ocr = new OcrWorker();

    await Promise.all([
      ocr.recognizeText(CAPTURE, "en"),
      ocr.findHeistGems(CAPTURE, "en"),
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

  it("rejects when the worker fails to initialise, and starts a new one only half a minute later", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    state.api.init.mockRejectedValueOnce(new Error("no assets"));
    const ocr = new OcrWorker();

    await expect(ocr.recognizeText(CAPTURE, "en")).rejects.toThrow(
      OcrStartError,
    );
    expect(state.terminated).toBe(1);

    now.mockReturnValue(1_000_000 + 29_000);
    await expect(ocr.recognizeText(CAPTURE, "en")).rejects.toThrow("no assets");
    expect(state.workers).toBe(1);

    now.mockReturnValue(1_000_000 + 31_000);
    expect(await ocr.recognizeText(CAPTURE, "en")).toEqual(["a line"]);
    expect(state.workers).toBe(2);
    now.mockRestore();
  });

  it("rejects the call in flight when the worker crashes, and starts a new one on the next call", async () => {
    const ocr = new OcrWorker();
    await ocr.recognizeText(CAPTURE, "en");
    state.api.recognizeText.mockReturnValueOnce(new Promise(() => {}));

    const pending = ocr.recognizeText(CAPTURE, "en");
    await vi.waitFor(() =>
      expect(state.api.recognizeText).toHaveBeenCalledTimes(2),
    );
    state.last!.emit("error", new Error("out of memory"));
    state.last!.emit("exit", 1);

    await expect(pending).rejects.toThrow("out of memory");
    expect(await ocr.recognizeText(CAPTURE, "en")).toEqual(["a line"]);
    expect(state.workers).toBe(2);
  });

  it("rejects a warm-up whose language fails to load", async () => {
    state.api.changeLanguage.mockRejectedValue(new Error("no model"));
    const ocr = new OcrWorker();

    await expect(ocr.updateOptions("ru")).rejects.toThrow("no model");
  });
});
