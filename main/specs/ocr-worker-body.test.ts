import { beforeEach, describe, expect, it, vi } from "vitest";

interface WorkerBody {
  init(binDir: string): Promise<void>;
  findHeistGems(
    image: { width: number; height: number; data: Uint8Array },
    lang: string,
    binDir: string,
  ): Promise<unknown>;
}

const exposed = vi.hoisted(() => ({ body: undefined as unknown }));

vi.mock("worker_threads", () => ({ parentPort: {} }));
vi.mock("comlink", () => ({
  expose: (body: unknown) => {
    exposed.body = body;
  },
}));
vi.mock("comlink/dist/umd/node-adapter", () => ({
  default: (port: unknown) => port,
}));
vi.mock("../src/vision/wasm-bindings", () => ({
  init: vi.fn(),
  initOpenCv: vi.fn(),
  changeLanguage: vi.fn(async () => "eng"),
}));
vi.mock("../src/vision/HeistGemFinder", () => ({
  HeistGemFinder: { create: vi.fn(async () => ({})) },
}));

/** A fresh worker module: it keeps the Heist gem finder in a module variable. */
async function loadWorker() {
  vi.resetModules();
  const bindings = await import("../src/vision/wasm-bindings");
  await import("../src/vision/link-worker");
  return { bindings, body: exposed.body as WorkerBody };
}

describe("the OCR worker's init", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("succeeds when OpenCV fails to load; only the Heist gem lookup reports it", async () => {
    const { bindings, body } = await loadWorker();
    vi.mocked(bindings.initOpenCv).mockRejectedValue(new Error("no opencv"));

    await expect(body.init("/bin")).resolves.toBeUndefined();
    await expect(
      body.findHeistGems(
        { width: 0, height: 0, data: new Uint8Array() },
        "en",
        "/bin",
      ),
    ).rejects.toThrow("Heist gem OCR is not initialized: Error: no opencv");
  });

  it("fails when Tesseract fails to load", async () => {
    const { bindings, body } = await loadWorker();
    vi.mocked(bindings.init).mockRejectedValue(new Error("no tesseract"));

    await expect(body.init("/bin")).rejects.toThrow("no tesseract");
    expect(bindings.initOpenCv).not.toHaveBeenCalled();
  });
});
