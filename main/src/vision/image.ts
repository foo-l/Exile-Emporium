import { PNG } from "pngjs";

export interface GrayscaleImage {
  width: number;
  height: number;
  data: Uint8Array;
}

// Tesseract missed item names in a 1080 px tall game window, where capitals
// are about 10 px tall, and read them once the image was doubled.
// shortcut: measured on 1920x1080 only; measure other sizes before changing these.
const OCR_ENLARGE_BELOW_HEIGHT = 1600;
const OCR_ENLARGE_FACTOR = 2;

/** An area of an image, in its pixels. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Whether the text of a window this tall is too small to be read as it is. */
export function isSmallForOcr(image: GrayscaleImage): boolean {
  return image.height < OCR_ENLARGE_BELOW_HEIGHT;
}

/** Enlarges the image of a small window, with the pixels in between blended. */
export function enlargeForOcr(image: GrayscaleImage): GrayscaleImage {
  return isSmallForOcr(image) ? enlargeImage(image) : image;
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

export function enlargeImage(image: GrayscaleImage): GrayscaleImage {
  const width = image.width * OCR_ENLARGE_FACTOR;
  const height = image.height * OCR_ENLARGE_FACTOR;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const sourceY = Math.min(image.height - 1, y / OCR_ENLARGE_FACTOR);
    const top = Math.floor(sourceY);
    const below = Math.min(image.height - 1, top + 1);
    const weightY = sourceY - top;
    for (let x = 0; x < width; x++) {
      const sourceX = Math.min(image.width - 1, x / OCR_ENLARGE_FACTOR);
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

export function decodePngToGrayscale(png: Uint8Array): GrayscaleImage {
  const image = PNG.sync.read(Buffer.from(png));
  const grayscale = new Uint8Array(image.width * image.height);
  for (let pixel = 0; pixel < grayscale.length; pixel++) {
    const offset = pixel * 4;
    grayscale[pixel] = Math.round(
      image.data[offset] * 0.299 +
        image.data[offset + 1] * 0.587 +
        image.data[offset + 2] * 0.114,
    );
  }
  return { width: image.width, height: image.height, data: grayscale };
}

export function decodePngToBgra(png: Uint8Array): {
  width: number;
  height: number;
  data: Uint8Array;
} {
  const image = PNG.sync.read(Buffer.from(png));
  const bgra = new Uint8Array(image.width * image.height * 4);
  for (let pixel = 0; pixel < image.width * image.height; pixel++) {
    const offset = pixel * 4;
    bgra[offset] = image.data[offset + 2];
    bgra[offset + 1] = image.data[offset + 1];
    bgra[offset + 2] = image.data[offset];
    bgra[offset + 3] = image.data[offset + 3];
  }
  return { width: image.width, height: image.height, data: bgra };
}
