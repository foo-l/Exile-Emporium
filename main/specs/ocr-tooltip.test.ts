import { describe, expect, it } from "vitest";
import {
  findTooltipArea,
  findTooltipBox,
  findTooltipLines,
  parseTsvWords,
  readTooltipLines,
  type OcrWord,
} from "../src/vision/tooltip";

const toWords = (
  rows: Array<[string, number, number, number, number, number]>,
) =>
  rows.map(
    ([text, x, y, width, height, line]): OcrWord => ({
      text,
      x,
      y,
      width,
      height,
      line: String(line),
    }),
  );

// Words the OCR worker read from a 1920x1080 GeForce NOW window with the
// tooltip of a rare body armour: text, left, top, width, height, line. The
// chat lines of other players are left out.
const GAME_WINDOW_WORDS = toWords([
  ["4", 1043, 57, 4, 3, 0],
  ["CORRUPTION", 1089, 50, 155, 18, 0],
  ["SHROUD", 1251, 50, 78, 18, 0],
  [">", 1364, 57, 5, 3, 0],
  ["Ne", 978, 72, 40, 25, 1],
  ["a", 1086, 96, 10, 1, 1],
  ["FUR", 1180, 73, 35, 24, 1],
  ["PLATE", 1222, 73, 58, 24, 1],
  ["COFFIN", 164, 106, 56, 14, 2],
  ["BopDy", 1171, 110, 41, 13, 2],
  ["ARMOUR", 1216, 110, 68, 13, 2],
  ["COFFIN", 74, 138, 56, 21, 3],
  ["Con", 949, 138, 28, 11, 3],
  ["ARMOUR:", 1174, 131, 72, 14, 3],
  ["110", 1253, 132, 25, 13, 3],
  ["REQUIRES:", 1135, 161, 77, 16, 4],
  ["10", 1218, 162, 17, 13, 4],
  ["STRENGTH", 1240, 160, 79, 14, 4],
  ["+23", 1165, 192, 25, 14, 5],
  ["TO", 1195, 193, 19, 12, 5],
  ["ARMOUR", 1219, 191, 68, 14, 5],
  ["24%", 1130, 212, 31, 15, 6],
  ["INCREASED", 1167, 215, 82, 11, 6],
  ["ARMOUR", 1254, 212, 69, 18, 6],
  ["1.5", 1089, 235, 20, 13, 7],
  ["LIFE", 1115, 233, 28, 13, 7],
  ["REGENERATION", 1151, 234, 115, 14, 7],
  ["PER", 1272, 236, 26, 11, 7],
  ["SECOND", 1303, 235, 60, 12, 7],
  ["2", 1096, 256, 8, 12, 8],
  ["TO", 1109, 257, 20, 12, 8],
  ["4", 1134, 256, 9, 13, 8],
  ["PHYSICAL", 1149, 255, 70, 14, 8],
  ["THORNS", 1223, 255, 64, 14, 8],
  ["DAMAGE", 1293, 257, 63, 12, 8],
  ["cn", 1292, 279, 36, 9, 9],
  ["5", 1344, 277, 2, 21, 9],
  ["|", 1573, 1023, 2, 14, 10],
  ["_", 1573, 1023, 43, 49, 11],
  ["=", 1455, 1071, 83, 4, 12],
  ["|", 1624, 1050, 1, 10, 13],
  ["4", 1624, 1061, 2, 6, 14],
  [",", 1622, 1068, 5, 4, 15],
]);

// Words the worker read from the doubled area around the tooltip of a unique
// ring in a 478x380 capture of the game window. The game draws the separator
// after "REQUIRES: LEVEL 45" as graphics, so the rows below it are 4.7 word
// heights away: text, left, top, width, height, line. The marks beside the
// name are the icon the game puts there.
const UNIQUE_RING_WORDS = toWords([
  ["OBLIVION", 271, 23, 243, 45, 0],
  ["BAND", 540, 23, 138, 43, 0],
  ["xe", 0, 80, 94, 71, 1],
  ["AMETHYST", 269, 85, 265, 45, 1],
  ["RING", 554, 85, 124, 45, 1],
  [":", 827, 139, 2, 2, 1],
  ["YY", 854, 80, 99, 71, 1],
  ["RING", 425, 187, 102, 35, 2],
  ["REQUIRES:", 276, 246, 205, 41, 3],
  ["LEVEL", 503, 245, 114, 37, 3],
  ["45", 631, 249, 47, 35, 3],
  ["+110", 226, 472, 93, 31, 4],
  ["TO", 346, 450, 46, 53, 4],
  ["MAXIMUM", 402, 450, 218, 53, 4],
  ["LIFE", 644, 468, 77, 34, 4],
  ["13%", 51, 526, 82, 38, 5],
  ["INCREASED", 154, 532, 219, 29, 5],
  ["RARITY", 394, 526, 142, 34, 5],
  ["OF", 552, 532, 47, 29, 5],
  ["ITEMS", 620, 526, 119, 35, 5],
  ["FOUND", 758, 532, 141, 29, 5],
  ["GAIN", 116, 699, 101, 36, 6],
  ["24", 238, 704, 45, 34, 6],
  ["MANA", 302, 700, 127, 35, 6],
  ["PER", 447, 706, 68, 28, 6],
  ["ENEMY", 536, 700, 142, 35, 6],
  ["KILLED", 696, 700, 135, 34, 6],
]);

/** One row of text, 14 px tall, with its middle at `centre`. */
function row(line: number, y: number, centre: number, text: string): OcrWord[] {
  const width = text.length * 9;
  return [
    { text, x: centre - width / 2, y, width, height: 14, line: String(line) },
  ];
}

describe("findTooltipLines", () => {
  it("keeps the lines of the item tooltip and leaves the rest of the window out", () => {
    expect(findTooltipLines(GAME_WINDOW_WORDS)).toEqual([
      "CORRUPTION SHROUD >",
      "a FUR PLATE",
      "BopDy ARMOUR",
      "ARMOUR: 110",
      "REQUIRES: 10 STRENGTH",
      "+23 TO ARMOUR",
      "24% INCREASED ARMOUR",
      "1.5 LIFE REGENERATION PER SECOND",
      "2 TO 4 PHYSICAL THORNS DAMAGE",
    ]);
  });

  it("keeps a row that is centred together with an icon beside it", () => {
    const words = [
      ...row(0, 100, 500, "SERRATED CLAMPING TRAP"),
      ...row(1, 122, 500, "PHYSICAL DAMAGE: 17-31"),
      ...row(2, 144, 500, "ATTACKS PER SECOND: 1.70"),
      // the skill icon to its left moves the text 16 px to the right
      ...row(3, 174, 516, "GRANTS SKILL: SHRAPNEL TRAP"),
      ...row(4, 300, 700, "SHIFT COMPARE"),
    ];

    expect(findTooltipLines(words)).toEqual([
      "SERRATED CLAMPING TRAP",
      "PHYSICAL DAMAGE: 17-31",
      "ATTACKS PER SECOND: 1.70",
      "GRANTS SKILL: SHRAPNEL TRAP",
    ]);
  });

  it("keeps the rows below a separator the game draws as graphics", () => {
    expect(findTooltipLines(UNIQUE_RING_WORDS)).toEqual([
      "OBLIVION BAND",
      "xe AMETHYST RING : YY",
      "RING",
      "REQUIRES: LEVEL 45",
      "+110 TO MAXIMUM LIFE",
      "13% INCREASED RARITY OF ITEMS FOUND",
      "GAIN 24 MANA PER ENEMY KILLED",
    ]);
  });

  it("finds nothing when fewer than three rows share a centre", () => {
    const words = [
      ...row(0, 100, 500, "CLEARFELL ENCAMPMENT"),
      ...row(1, 122, 500, "CHECKPOINT"),
      ...row(2, 400, 180, "you use shop early?"),
      ...row(3, 422, 260, "a build that gets strong around act two"),
    ];

    expect(findTooltipLines(words)).toBeUndefined();
  });
});

describe("parseTsvWords", () => {
  it("reads the words with their boxes and lines, and skips the other rows", () => {
    const tsv = [
      "1\t1\t0\t0\t0\t0\t0\t0\t3840\t2160\t-1\t",
      "4\t1\t2\t1\t3\t0\t2330\t382\t244\t30\t-1\t",
      "5\t1\t2\t1\t3\t1\t2330\t384\t50\t28\t96.5\t+23",
      "5\t1\t2\t1\t3\t2\t2390\t386\t38\t24\t97.1\tTO",
      "5\t1\t2\t1\t4\t1\t2260\t424\t62\t30\t95\t ",
      "",
    ].join("\n");

    expect(parseTsvWords(tsv)).toEqual([
      { text: "+23", x: 2330, y: 384, width: 50, height: 28, line: "1-2-1-3" },
      { text: "TO", x: 2390, y: 386, width: 38, height: 24, line: "1-2-1-3" },
    ]);
  });
});

describe("findTooltipArea", () => {
  it("is wider than the tooltip found, most of all above it, for the second read", () => {
    const box = findTooltipBox(GAME_WINDOW_WORDS)!;
    const area = findTooltipArea(GAME_WINDOW_WORDS)!;
    const above = box.top - area.top;
    const below = area.bottom - box.bottom;
    const beside = box.left - area.left;

    // ten, three and two heights of a word; the words here are 14 px tall
    expect(above).toBeCloseTo(140);
    expect(below).toBeCloseTo(42);
    expect(beside).toBeCloseTo(28);
    expect(area.right - box.right).toBeCloseTo(beside);
  });

  it("is undefined when no tooltip stands out", () => {
    expect(findTooltipArea([])).toBeUndefined();
  });
});

describe("readTooltipLines", () => {
  // wide enough for the words of the capture, which was doubled: 3840 px
  const window = (height: number, width = 3840) => ({
    width,
    height,
    data: new Uint8Array(width * height),
  });
  const reader = (answers: OcrWord[][]) => {
    const calls: Array<{ width: number; height: number; pageMode: string }> =
      [];
    const read = (
      image: { width: number; height: number },
      pageMode: string,
    ) => {
      calls.push({ width: image.width, height: image.height, pageMode });
      return answers[calls.length - 1];
    };
    return { calls, read };
  };

  it("reads a small window, then only the area of the tooltip, enlarged", () => {
    const { calls, read } = reader([GAME_WINDOW_WORDS, GAME_WINDOW_WORDS]);
    const area = findTooltipArea(GAME_WINDOW_WORDS)!;

    const lines = readTooltipLines(window(1080), read);

    expect(calls).toEqual([
      { width: 3840, height: 1080, pageMode: "3" },
      {
        width: 2 * (Math.ceil(area.right) - Math.floor(area.left)),
        height:
          2 * (Math.ceil(area.bottom) - Math.max(0, Math.floor(area.top))),
        pageMode: "6",
      },
    ]);
    expect(lines).toEqual(findTooltipLines(GAME_WINDOW_WORDS));
  });

  it("reads a small window enlarged as a whole when no tooltip is found in it", () => {
    const other = toWords([["Clearfell Encampment", 100, 40, 300, 24, 1]]);
    const { calls, read } = reader([other, other]);

    const lines = readTooltipLines(window(1080, 400), read);

    expect(calls).toEqual([
      { width: 400, height: 1080, pageMode: "3" },
      { width: 800, height: 2160, pageMode: "3" },
    ]);
    expect(lines).toEqual(["Clearfell Encampment"]);
  });

  it("reads a large window once", () => {
    const { calls, read } = reader([GAME_WINDOW_WORDS]);

    const lines = readTooltipLines(window(2160), read);

    expect(calls).toEqual([{ width: 3840, height: 2160, pageMode: "3" }]);
    expect(lines).toEqual(findTooltipLines(GAME_WINDOW_WORDS));
  });
});
