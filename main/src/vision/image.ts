import { PNG } from "pngjs";

export function decodePngToGrayscale(png: Uint8Array): {
  width: number;
  height: number;
  data: Uint8Array;
} {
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
