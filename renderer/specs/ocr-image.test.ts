import { describe, expect, it } from "vitest";
import {
  decodePngToBgra,
  decodePngToGrayscale,
} from "../../main/src/vision/image";

describe("decodePngToGrayscale", () => {
  it("decodes PNG color channels before converting to grayscale", () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4AWP4z8Dwn+E/w38Ghv//ASPpBfuJR6oiAAAAAElFTkSuQmCC",
      "base64",
    );
    const decoded = decodePngToGrayscale(png);

    expect(decoded.width).toBe(3);
    expect(decoded.height).toBe(1);
    expect([...decoded.data]).toEqual([76, 150, 29]);

    expect([...decodePngToBgra(png).data]).toEqual([
      0, 0, 255, 255, 0, 255, 0, 255, 255, 0, 0, 255,
    ]);
  });

  it("rejects invalid PNG data", () => {
    expect(() => decodePngToGrayscale(new Uint8Array([0, 1, 2]))).toThrow();
  });
});
