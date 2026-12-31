import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  cropImage,
  bgraToGrayscale,
  enlargeImage,
  halveImage,
  invertImage,
  isSmallForOcr,
  liftBlue,
  stretchContrast,
} from "../src/vision/image";

// The grey value of each pixel as the worker computed it from the PNG of the
// capture before it took raw pixels; the values must stay the same.
function greyFromPng(png: Buffer): number[] {
  const { data } = PNG.sync.read(png);
  const grey: number[] = [];
  for (let offset = 0; offset < data.length; offset += 4) {
    const red = data[offset];
    grey.push(
      Math.round(
        Math.max(
          red * 0.299 + data[offset + 1] * 0.587 + data[offset + 2] * 0.114,
          red * 0.7,
        ),
      ),
    );
  }
  return grey;
}

// What NativeImage#toBitmap returns for that PNG: blue, green, red, alpha.
function bgraOf(png: Buffer) {
  const { width, height, data } = PNG.sync.read(png);
  const bgra = new Uint8Array(data.length);
  for (let offset = 0; offset < data.length; offset += 4) {
    bgra.set(
      [data[offset + 2], data[offset + 1], data[offset], data[offset + 3]],
      offset,
    );
  }
  return { width, height, data: bgra };
}

describe("bgraToGrayscale", () => {
  it("makes red bright text and keeps the size", () => {
    const redGreenBlue = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAMAAAABCAYAAAAb4BS0AAAAFUlEQVR4AWP4z8Dwn+E/w38Ghv//ASPpBfuJR6oiAAAAAElFTkSuQmCC",
      "base64",
    );
    const grey = bgraToGrayscale(bgraOf(redGreenBlue));

    expect(grey.width).toBe(3);
    expect(grey.height).toBe(1);
    expect([...grey.data]).toEqual([179, 150, 29]);
  });

  it("gives the grey values the PNG of the same capture gave", () => {
    const colours = new PNG({ width: 256, height: 52 * 52 });
    let offset = 0;
    for (let red = 0; red < 256; red += 5)
      for (let green = 0; green < 256; green += 5)
        for (let blue = 0; blue < 256; blue++, offset += 4)
          colours.data.set([red, green, blue, 255], offset);
    const png = PNG.sync.write(colours);

    expect([...bgraToGrayscale(bgraOf(png)).data]).toEqual(greyFromPng(png));
  });
});

describe("liftBlue", () => {
  it.each([
    ["cold damage", [54, 100, 146], 91, 131],
    ["a magic item", [136, 136, 255], 150, 230],
    ["Corrupted", [210, 0, 0], 147, 147],
    ["a grey label", [127, 127, 127], 127, 127],
    ["a rare name", [255, 255, 119], 239, 239],
  ])(
    "makes dark blue text bright and leaves other text as it is: %s",
    (_, [red, green, blue], grey, lifted) => {
      const pixel = { width: 1, height: 1 };
      const data = Uint8Array.from([blue, green, red, 255]);

      const image = bgraToGrayscale({ ...pixel, data });

      expect([...image.data]).toEqual([grey]);
      expect([...liftBlue(image).data]).toEqual([lifted]);
    },
  );

  it("leaves an image without its blue channel as it is", () => {
    const image = { width: 1, height: 1, data: Uint8Array.from([60]) };

    expect(liftBlue(image)).toBe(image);
  });
});

describe("stretchContrast", () => {
  it("makes the background black and the text white", () => {
    const image = {
      width: 5,
      height: 1,
      data: Uint8Array.from([0, 70, 110, 150, 255]),
    };

    const stretched = stretchContrast(image, { dark: 70, light: 150 });

    expect([...stretched.data]).toEqual([0, 0, 128, 255, 255]);
    expect(image.data[2]).toBe(110);
  });
});

describe("images for the two reads of a window", () => {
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

  it("enlarges an image and blends the pixels in between", () => {
    const enlarged = enlargeImage(
      {
        width: 2,
        height: 1,
        data: Uint8Array.from([0, 200]),
      },
      2,
    );

    expect(enlarged).toMatchObject({ width: 4, height: 2 });
    expect([...enlarged.data]).toEqual([0, 100, 200, 200, 0, 100, 200, 200]);
  });

  it("halves an image without skipping a pixel", () => {
    const halved = halveImage({
      width: 5,
      height: 2,
      data: Uint8Array.from([0, 100, 8, 8, 1, 100, 200, 8, 8, 1]),
    });

    expect(halved).toMatchObject({ width: 2, height: 1 });
    expect([...halved.data]).toEqual([100, 8]);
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
