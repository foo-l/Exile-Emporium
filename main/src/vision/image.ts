import type { ImageData } from "./utils";

export interface GrayscaleImage {
  width: number;
  height: number;
  data: Uint8Array;
  /** The blue channel of a whole capture, for `liftBlue`. */
  blue?: Uint8Array;
}

// A window less tall than this has text too small to be read as it is.
// shortcut: measured on 1920x1080 only; measure other sizes before changing it.
const SMALL_WINDOW_HEIGHT = 1600;

// The weights of the colour channels in the brightness of a pixel.
const LUMA = { red: 0.299, green: 0.587, blue: 0.114 };
// Pure red is dark by that brightness, so "Corrupted" and the fire damage of a
// weapon disappeared into the tooltip's background: red counts at least this much.
const RED_AT_LEAST = 0.7;
// The cold damage of a weapon is a dark blue that is lost the same way. Blue
// counts this much only in `liftBlue`: lifted for every read, or to find the
// tooltip, it helped some captures and hurt others (maintainers/ocr-benchmark.md).
const BLUE_AT_LEAST = 0.9;

/** An area of an image, in its pixels. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Whether the text of a window this tall is too small to be read as it is. */
export function isSmallForOcr(image: GrayscaleImage): boolean {
  return image.height < SMALL_WINDOW_HEIGHT;
}

/**
 * Spreads the brightness between `dark` and `light` over the whole range. The
 * game shows through the tooltip's background, darker than its text.
 */
export function stretchContrast(
  image: GrayscaleImage,
  { dark, light }: { dark: number; light: number },
): GrayscaleImage {
  // a clamped array rounds and keeps the values between 0 and 255
  const levels = Uint8ClampedArray.from(
    { length: 256 },
    (_, value) => ((value - dark) * 255) / (light - dark),
  );
  return { ...image, data: image.data.map((value) => levels[value]) };
}

/** The game draws light text on a dark background; Tesseract is trained on the opposite. */
export function invertImage(image: GrayscaleImage): GrayscaleImage {
  return { ...image, data: image.data.map((value) => 255 - value) };
}

/** The part of the image inside the area; an area that sticks out is cut at the edge. */
export function cropImage(image: GrayscaleImage, area: Box): GrayscaleImage {
  const left = Math.max(0, Math.floor(area.left));
  const top = Math.max(0, Math.floor(area.top));
  const width = Math.min(image.width, Math.ceil(area.right)) - left;
  const height = Math.min(image.height, Math.ceil(area.bottom)) - top;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const start = (top + y) * image.width + left;
    data.set(image.data.subarray(start, start + width), y * width);
  }
  return { width, height, data };
}

/** Halves the image: each pixel is the mean of four. */
export function halveImage(image: GrayscaleImage): GrayscaleImage {
  const width = Math.floor(image.width / 2);
  const height = Math.floor(image.height / 2);
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * 2 * image.width + x * 2;
      const below = at + image.width;
      data[y * width + x] = Math.round(
        (image.data[at] +
          image.data[at + 1] +
          image.data[below] +
          image.data[below + 1]) /
          4,
      );
    }
  }
  return { width, height, data };
}

/** Enlarges the image, with the pixels in between blended. */
export function enlargeImage(
  image: GrayscaleImage,
  factor: number,
): GrayscaleImage {
  const width = Math.round(image.width * factor);
  const height = Math.round(image.height * factor);
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const sourceY = Math.min(image.height - 1, y / factor);
    const top = Math.floor(sourceY);
    const below = Math.min(image.height - 1, top + 1);
    const weightY = sourceY - top;
    for (let x = 0; x < width; x++) {
      const sourceX = Math.min(image.width - 1, x / factor);
      const left = Math.floor(sourceX);
      const right = Math.min(image.width - 1, left + 1);
      const weightX = sourceX - left;
      const upper =
        image.data[top * image.width + left] * (1 - weightX) +
        image.data[top * image.width + right] * weightX;
      const lower =
        image.data[below * image.width + left] * (1 - weightX) +
        image.data[below * image.width + right] * weightX;
      data[y * width + x] = Math.round(upper * (1 - weightY) + lower * weightY);
    }
  }
  return { width, height, data };
}

/** The grey of each pixel of an image whose pixels are blue, green, red, alpha. */
export function bgraToGrayscale(image: ImageData): GrayscaleImage {
  const { data } = image;
  const grayscale = new Uint8Array(image.width * image.height);
  const blue = new Uint8Array(grayscale.length);
  for (let pixel = 0; pixel < grayscale.length; pixel++) {
    const offset = pixel * 4;
    const red = data[offset + 2];
    blue[pixel] = data[offset];
    grayscale[pixel] = Math.round(
      Math.max(
        red * LUMA.red +
          data[offset + 1] * LUMA.green +
          data[offset] * LUMA.blue,
        red * RED_AT_LEAST,
      ),
    );
  }
  return { width: image.width, height: image.height, data: grayscale, blue };
}

/** The image with dark blue text made bright; without its blue channel, as it is. */
export function liftBlue(image: GrayscaleImage): GrayscaleImage {
  const { width, height, data, blue } = image;
  if (!blue) return image;
  const lifted = new Uint8Array(data.length);
  for (let pixel = 0; pixel < lifted.length; pixel++) {
    lifted[pixel] = Math.max(
      data[pixel],
      Math.round(blue[pixel] * BLUE_AT_LEAST),
    );
  }
  return { width, height, data: lifted };
}
