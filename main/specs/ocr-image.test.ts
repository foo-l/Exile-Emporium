import { describe, expect, it } from "vitest";
import {
  decodePngToBgra,
  decodePngToGrayscale,
  enlargeForOcr,
} from "../src/vision/image";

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

describe("enlargeForOcr", () => {
  it("doubles an image of a 1080 px window and blends the pixels in between", () => {
    const image = { width: 2, height: 1080, data: new Uint8Array(2 * 1080) };
    for (let row = 0; row < 1080; row++) image.data[row * 2 + 1] = 200;

    const enlarged = enlargeForOcr(image);

    expect(enlarged.width).toBe(4);
    expect(enlarged.height).toBe(2160);
    expect(enlarged.data).toHaveLength(4 * 2160);
    expect([...enlarged.data.subarray(0, 4)]).toEqual([0, 100, 200, 200]);
    expect([...enlarged.data.subarray(4 * 2159)]).toEqual([0, 100, 200, 200]);
  });

  it("leaves an image of a 2160 px window as it is", () => {
    const image = { width: 2, height: 2160, data: new Uint8Array(2 * 2160) };

    expect(enlargeForOcr(image)).toBe(image);
  });
});
