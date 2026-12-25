import { describe, expect, it } from "vitest";
import {
  MAX_PICTURE_BYTES,
  MAX_PICTURE_PIXELS,
  MAX_PICTURE_SIDE,
  pictureProblem,
} from "../src/vision/picture-file";

function png(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(33);
  Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").copy(bytes);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

/** A JPEG header with an APP0 segment before the frame header. */
function jpeg(width: number, height: number): Buffer {
  const frame = Buffer.from("ffc00011080000000003012200021101031101", "hex");
  frame.writeUInt16BE(height, 5);
  frame.writeUInt16BE(width, 7);
  return Buffer.concat([
    Buffer.from("ffd8ffe000104a46494600010100000100010000", "hex"),
    frame,
  ]);
}

describe("pictureProblem", () => {
  it("accepts PNG and JPEG by their first bytes, up to the largest side", () => {
    expect(pictureProblem(png(1920, 1080))).toBeUndefined();
    expect(pictureProblem(jpeg(1920, 1080))).toBeUndefined();
    expect(pictureProblem(png(MAX_PICTURE_SIDE, 1))).toBeUndefined();
    expect(pictureProblem(jpeg(1, MAX_PICTURE_SIDE))).toBeUndefined();
  });

  it("refuses more than 40 million pixels within the largest sides", () => {
    expect(MAX_PICTURE_PIXELS).toBe(40_000_000);
    for (const make of [png, jpeg]) {
      expect(pictureProblem(make(8000, 5000))).toBeUndefined();
      expect(pictureProblem(make(8000, 5001))).toBe("dimensions");
    }
  });

  it("refuses other contents", () => {
    for (const text of ["", "GIF89a......", "BM..........", "<svg></svg>"]) {
      expect(pictureProblem(Buffer.from(text))).toBe("type");
    }
  });

  it("refuses a picture that is too wide, too high or has no size", () => {
    for (const make of [png, jpeg]) {
      expect(pictureProblem(make(MAX_PICTURE_SIDE + 1, 1))).toBe("dimensions");
      expect(pictureProblem(make(1, MAX_PICTURE_SIDE + 1))).toBe("dimensions");
      expect(pictureProblem(make(0, 1))).toBe("dimensions");
    }
  });

  it("refuses a header that is cut short", () => {
    expect(pictureProblem(png(1, 1).subarray(0, 20))).toBe("type");
    expect(pictureProblem(jpeg(1, 1).subarray(0, 22))).toBe("type");
  });

  it("refuses more than 20 MB", () => {
    const large = Buffer.alloc(MAX_PICTURE_BYTES + 1);
    png(1, 1).copy(large);
    expect(MAX_PICTURE_BYTES).toBe(20 * 1024 * 1024);
    expect(pictureProblem(large)).toBe("bytes");
  });
});
