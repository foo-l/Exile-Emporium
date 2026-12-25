import zlib from "zlib";
import jsQR from "jsqr";
import type { Box } from "./image";
import type { ImageData } from "./utils";

// Written by the bridge page of the documentation site (docs/.vitepress/qr-payload.js).
const PREFIX = "EE1:";
const MAX_TEXT_BYTES = 65_536;

const BLOCK = 32;
// The parts of a block that must be near black, near white, and one of the two.
const MIN_DARK = 0.2;
const MIN_LIGHT = 0.2;
const MIN_BOTH = 0.8;
const DARK_BELOW = 70;
const LIGHT_ABOVE = 185;
// The smallest code the page draws covers more blocks than this.
const MIN_BLOCKS = 9;
// Blocks around the found ones: the edge of the code and its quiet zone.
const MARGIN = 2 * BLOCK;

/** The item text in a QR code of the bridge page, if the capture shows one. */
export function readItemCode(image: ImageData): string | undefined {
  const area = findCodeArea(image);
  if (!area) return undefined;
  const { width, height, data } = cropPixels(image, area);
  try {
    // The pixels are BGRA and jsQR expects RGBA: the same for black and white.
    const code = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
    return code ? decodeItemPayload(Buffer.from(code.binaryData)) : undefined;
  } catch {
    // damaged or foreign codes: the screen is read as if there were none
    return undefined;
  }
}

/**
 * The area of the blocks that are part black, part white and little else.
 * CPU for a 2560x1440 game screenshot without a code: jsQR on all of it 508-647 ms, this pass and jsQR on its area 113-221 ms.
 */
export function findCodeArea(image: ImageData): Box | undefined {
  let blocks = 0;
  const found = { left: Infinity, right: 0, top: Infinity, bottom: 0 };
  for (let top = 0; top + BLOCK <= image.height; top += BLOCK) {
    for (let left = 0; left + BLOCK <= image.width; left += BLOCK) {
      if (!isBlackAndWhite(image, left, top)) continue;
      blocks += 1;
      found.left = Math.min(found.left, left);
      found.right = Math.max(found.right, left + BLOCK);
      found.top = Math.min(found.top, top);
      found.bottom = Math.max(found.bottom, top + BLOCK);
    }
  }
  if (blocks < MIN_BLOCKS) return undefined;
  return {
    left: Math.max(0, found.left - MARGIN),
    right: Math.min(image.width, found.right + MARGIN),
    top: Math.max(0, found.top - MARGIN),
    bottom: Math.min(image.height, found.bottom + MARGIN),
  };
}

function isBlackAndWhite(image: ImageData, left: number, top: number) {
  let dark = 0;
  let light = 0;
  // every second pixel of every second row, by its green value
  for (let y = top; y < top + BLOCK; y += 2) {
    for (let x = left; x < left + BLOCK; x += 2) {
      const green = image.data[(y * image.width + x) * 4 + 1];
      if (green < DARK_BELOW) dark += 1;
      else if (green > LIGHT_ABOVE) light += 1;
    }
  }
  const all = (BLOCK / 2) ** 2;
  return (
    dark > all * MIN_DARK &&
    light > all * MIN_LIGHT &&
    dark + light > all * MIN_BOTH
  );
}

function cropPixels(image: ImageData, area: Box) {
  const width = area.right - area.left;
  const height = area.bottom - area.top;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const start = ((area.top + y) * image.width + area.left) * 4;
    data.set(image.data.subarray(start, start + width * 4), y * width * 4);
  }
  return { width, height, data };
}

/** The text of a code's bytes; undefined for a code that is not of the bridge page. */
export function decodeItemPayload(payload: Buffer): string | undefined {
  if (payload.toString("latin1", 0, PREFIX.length) !== PREFIX) return undefined;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(
      zlib.inflateRawSync(payload.subarray(PREFIX.length), {
        maxOutputLength: MAX_TEXT_BYTES,
      }),
    );
    return text.trim() ? text : undefined;
  } catch {
    // does not inflate, is too long or is not UTF-8
    return undefined;
  }
}
