import { describe, expect, it } from "vitest";
import { findTextLines } from "../src/vision/text-lines";

const WIDTH = 400;
const HEIGHT = 200;
const LIGHT = 85;

/** A dark image with the pixels of `boxes` lit: left, top, width, height. */
function image(boxes: number[][], light = 200) {
  const data = new Uint8Array(WIDTH * HEIGHT).fill(20);
  for (const [left, top, width, height] of boxes)
    for (let y = top; y < top + height; y++)
      data.fill(light, y * WIDTH + left, y * WIDTH + left + width);
  return { width: WIDTH, height: HEIGHT, data };
}

/** Strokes of 2 px every 6 px, like letters. */
const text = (left: number, top: number, width: number, height = 14) =>
  Array.from({ length: Math.floor(width / 6) }, (_, i) => [
    left + i * 6,
    top,
    2,
    height,
  ]);

const boxesOf = (found: ReturnType<typeof findTextLines>) =>
  found.map(({ x, y, height }) => ({ x, y, height }));

describe("findTextLines", () => {
  it("finds each line of text with its place", () => {
    const lines = findTextLines(
      image([...text(50, 40, 120), ...text(80, 64, 60)]),
      LIGHT,
    );

    expect(boxesOf(lines)).toEqual([
      { x: 50, y: 40, height: 14 },
      { x: 80, y: 64, height: 14 },
    ]);
    expect(lines[0].width).toBeCloseTo(120, -1);
  });

  it("keeps words of one line together and text far beside it apart", () => {
    const lines = findTextLines(
      image([...text(20, 40, 60), ...text(88, 40, 60), ...text(250, 40, 60)]),
      LIGHT,
    );

    expect(lines.map((line) => line.x)).toEqual([20, 250]);
  });

  it.each([
    ["a filled area", [[50, 40, 120, 14]]],
    ["a thin line", [[50, 40, 120, 2]]],
    ["something taller than text", text(50, 20, 200, 60)],
    ["a single stroke", [[50, 40, 2, 14]]],
  ])("leaves out %s", (_, boxes) => {
    expect(findTextLines(image(boxes), LIGHT)).toEqual([]);
  });

  it("leaves out text that is dimmer than asked for", () => {
    const dim = image(text(50, 40, 120), 80);

    expect(findTextLines(dim, LIGHT)).toEqual([]);
    expect(findTextLines(dim, 70)).toHaveLength(1);
  });

  it("finds nothing in an image without pixels", () => {
    expect(
      findTextLines({ width: 0, height: 0, data: new Uint8Array() }, LIGHT),
    ).toEqual([]);
  });
});
