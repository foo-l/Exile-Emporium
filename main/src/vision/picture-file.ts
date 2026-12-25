// A picture the player gives is untrusted: its kind and size are taken from
// its own header before anything decodes it.

export const MAX_PICTURE_BYTES = 20 * 1024 * 1024;
export const MAX_PICTURE_SIDE = 8192;
export const MAX_PICTURE_PIXELS = 40_000_000;

export type PictureProblem = "bytes" | "type" | "dimensions";

interface Size {
  width: number;
  height: number;
}

const PNG_START = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

export function pictureProblem(bytes: Buffer): PictureProblem | undefined {
  if (bytes.length > MAX_PICTURE_BYTES) return "bytes";
  const size = pngSize(bytes) ?? jpegSize(bytes);
  if (!size) return "type";
  const sides = [size.width, size.height];
  return sides.every((side) => side > 0 && side <= MAX_PICTURE_SIDE) &&
    size.width * size.height <= MAX_PICTURE_PIXELS
    ? undefined
    : "dimensions";
}

function pngSize(bytes: Buffer): Size | undefined {
  if (bytes.length < 24 || !bytes.subarray(0, 16).equals(PNG_START)) {
    return undefined;
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Walks the segments up to the frame header, which holds the size. */
function jpegSize(bytes: Buffer): Size | undefined {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined;
  let at = 2;
  while (at + 9 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1; // fill byte
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2; // no length
    } else if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      // tables that share the range of the frame headers
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      return {
        height: bytes.readUInt16BE(at + 5),
        width: bytes.readUInt16BE(at + 7),
      };
    } else {
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  return undefined;
}
