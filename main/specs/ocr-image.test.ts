import { describe, expect, it } from "vitest";
import {
  cropImage,
  decodePngToBgra,
  decodePngToGrayscale,
  enlargeForOcr,
  enlargeImage,
  invertImage,
  isSmallForOcr,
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

describe("images for the two reads of a small window", () => {
  const image = {
    width: 4,
    height: 3,
    data: Uint8Array.from([0, 1, 2, 3, 10, 11, 12, 13, 20, 21, 22, 23]),
  };

  it("tells a window that must be enlarged from one that is large enough", () => {
    const tall = (height: number) => ({
      width: 1,
      height,
      data: new Uint8Array(height),
    });

    expect(isSmallForOcr(tall(1080))).toBe(true);
    expect(isSmallForOcr(tall(1599))).toBe(true);
    expect(isSmallForOcr(tall(1600))).toBe(false);
  });

  it("doubles an image of any height", () => {
    const enlarged = enlargeImage({
      width: 2,
      height: 1,
      data: Uint8Array.from([0, 200]),
    });

    expect(enlarged).toMatchObject({ width: 4, height: 2 });
    expect([...enlarged.data]).toEqual([0, 100, 200, 200, 0, 100, 200, 200]);
  });

  it("turns light text on a dark background into dark text on a light one", () => {
    const inverted = invertImage(image);

    expect(inverted).toMatchObject({ width: 4, height: 3 });
    expect([...inverted.data.subarray(0, 4)]).toEqual([255, 254, 253, 252]);
    expect(image.data[0]).toBe(0);
  });

  it("cuts an area out of the image", () => {
    const cut = cropImage(image, { left: 1, right: 3, top: 1, bottom: 3 });

    expect(cut).toMatchObject({ width: 2, height: 2 });
    expect([...cut.data]).toEqual([11, 12, 21, 22]);
  });

  it("keeps an area that sticks out of the image inside it", () => {
    const cut = cropImage(image, {
      left: -5.5,
      right: 1.2,
      top: 1.9,
      bottom: 40,
    });

    expect(cut).toMatchObject({ width: 2, height: 2 });
    expect([...cut.data]).toEqual([10, 11, 20, 21]);
  });
});
