import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  decodeItemPayload,
  findCodeArea,
  readItemCode,
} from "../src/vision/item-code";
// Codes drawn once by the bridge page's payload function and qrcode-generator,
// one bit per module: docs/node_modules is not installed where these tests run.
import samples from "./fixtures/item-codes.json";
// @ts-expect-error plain JavaScript of the documentation site, without types
import * as page from "../../docs/.vitepress/qr-payload.js";

const GREY = 90;
const QUIET_ZONE = 4;

type Sample = (typeof samples)[number];

/** A picture as `NativeImage#toBitmap` gives it, with the code drawn at a place. */
function picture(
  width: number,
  height: number,
  code?: { sample: Sample; left: number; top: number; pixels: number },
) {
  const data = new Uint8Array(width * height * 4).fill(GREY);
  if (code) {
    const { sample, left, top, pixels } = code;
    const bits = Buffer.from(sample.modules, "base64");
    const side = codeSide(sample, pixels);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const column = Math.floor(x / pixels) - QUIET_ZONE;
        const row = Math.floor(y / pixels) - QUIET_ZONE;
        const inside =
          Math.min(column, row) >= 0 && Math.max(column, row) < sample.size;
        const bit = row * sample.size + column;
        const dark = inside && (bits[bit >> 3] & (128 >> (bit & 7))) !== 0;
        const at = ((top + y) * width + left + x) * 4;
        data.fill(dark ? 0 : 255, at, at + 3);
      }
    }
  }
  return { width, height, data };
}

function codeSide(sample: Sample, pixels: number) {
  return (sample.size + 2 * QUIET_ZONE) * pixels;
}

function payload(text: string | Uint8Array, prefix = "EE1:") {
  return Buffer.concat([Buffer.from(prefix), zlib.deflateRawSync(text)]);
}

describe("decodeItemPayload", () => {
  it("returns the text", () => {
    expect(decodeItemPayload(payload("Rarity: Rare\nКольцо"))).toBe(
      "Rarity: Rare\nКольцо",
    );
  });

  it.each([
    ["another prefix", payload("Rarity: Rare", "EE2:")],
    ["an ordinary web address", Buffer.from("https://example.com")],
    ["nothing", Buffer.alloc(0)],
    ["bytes that do not inflate", Buffer.from("EE1:\xff\xff\xff", "latin1")],
    ["a text cut short", payload("Rarity: Rare").subarray(0, -4)],
    ["bytes that are not UTF-8", payload(Uint8Array.from([0xc3, 0x28]))],
    ["more than 64 KiB of text", payload("a".repeat(65_537))],
    ["an empty text", payload(" \n")],
  ])("refuses %s", (_name, bytes) => {
    expect(decodeItemPayload(bytes)).toBeUndefined();
  });
});

describe("findCodeArea", () => {
  it("finds none in a picture without a code", () => {
    expect(findCodeArea(picture(640, 480))).toBeUndefined();
  });

  it("finds none in light text on a dark background", () => {
    const image = picture(640, 480);
    for (let pixel = 0; pixel < 640 * 480; pixel++) {
      const stroke = pixel % 9 === 0 && Math.floor(pixel / 640) % 24 < 12;
      image.data.fill(stroke ? 220 : 12, pixel * 4, pixel * 4 + 3);
    }
    expect(findCodeArea(image)).toBeUndefined();
  });

  const sample = samples[0];
  const side = codeSide(sample, 5);
  it.each([
    ["the top left corner", 0, 0],
    ["the bottom right corner", 1000 - side, 900 - side],
    ["the centre", (1000 - side) >> 1, (900 - side) >> 1],
  ])("holds a code at %s with its quiet zone", (_name, left, top) => {
    const image = picture(1000, 900, { sample, left, top, pixels: 5 });
    const area = findCodeArea(image)!;

    expect(area.left).toBeLessThanOrEqual(left);
    expect(area.top).toBeLessThanOrEqual(top);
    expect(area.right).toBeGreaterThanOrEqual(left + side);
    expect(area.bottom).toBeGreaterThanOrEqual(top + side);
    expect(Math.min(area.left, area.top)).toBeGreaterThanOrEqual(0);
    expect(area.right).toBeLessThanOrEqual(1000);
    expect(area.bottom).toBeLessThanOrEqual(900);
  });
});

describe("readItemCode", () => {
  it.each(samples)("reads the exact text of $name", (sample) => {
    const code = { sample, left: 333, top: 101, pixels: 5 };
    expect(readItemCode(picture(1920, 1080, code))).toBe(sample.text);
  });

  it("finds nothing in a plain picture", () => {
    expect(readItemCode(picture(640, 480))).toBeUndefined();
  });

  it("finds nothing in a code whose middle is covered", () => {
    const sample = samples[0];
    const code = { sample, left: 0, top: 0, pixels: 5 };
    const image = picture(1000, 900, code);
    const side = codeSide(sample, 5);
    for (let y = side >> 2; y < (side * 3) >> 2; y++) {
      const at = (y * 1000 + (side >> 2)) * 4;
      image.data.fill(255, at, at + (side >> 1) * 4);
    }
    expect(readItemCode(image)).toBeUndefined();
  });
});

describe("the bridge page's payload", () => {
  it.each(samples)("holds the exact text of $name", async ({ text }) => {
    const binary: string = await page.itemPayload(text);

    expect(binary.length).toBeLessThan(page.MAX_PAYLOAD_BYTES);
    expect(decodeItemPayload(Buffer.from(binary, "latin1"))).toBe(text);
  });
});
