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

// Words the worker read from a 1238x850 capture of the game window with the
// tooltip of a unique shield: text, left, top, width, height, line. The window
// is small, so this is the first read, and it missed the properties of the item
// (its block chance, its armour and evasion) and the rest of the name: the rows
// it did find start at the modifiers and the name stands alone far above them.
const UNIQUE_SHIELD_WORDS = toWords([
  [">", 25, 0, 44, 54, 0],
  ["&", 441, 0, 45, 54, 0],
  ["ARVIL'S", 185, 9, 53, 16, 1],
  ["WHEEL", 259, 9, 65, 17, 1],
  ["7%", 492, 28, 26, 13, 0],
  ["HARDWOOD", 167, 32, 112, 16, 2],
  ["TARGE", 286, 33, 58, 15, 2],
  ["VA", 15, 100, 10, 20, 3],
  ["'81(60-100)%", 66, 203, 94, 18, 4],
  ["INCREASED", 168, 205, 83, 11, 4],
  ["LOSE", 157, 225, 36, 18, 5],
  ["1%", 201, 225, 22, 13, 5],
  ["OF", 230, 228, 18, 10, 5],
  ["LOSE", 149, 247, 34, 13, 6],
  ["1%", 191, 247, 22, 13, 6],
  ["MANA", 246, 247, 48, 14, 6],
  ["KILL", 331, 247, 31, 13, 6],
  ["OF", 220, 250, 18, 10, 6],
  ["ON", 300, 250, 22, 10, 6],
  ["{", 23, 255, 2, 5, 6],
  ["50(40-60)%", 105, 269, 84, 18, 7],
  ["BLOCK", 289, 269, 49, 13, 7],
  ["INCREASED", 197, 271, 83, 11, 7],
  ["CHANCE", 344, 271, 63, 11, 7],
  ["[EGR", 487, 274, 27, 14, 7],
  ["nora,", 69, 275, 42, 26, 8],
  ["eas", 117, 275, 33, 26, 8],
  ["1.1", 158, 275, 21, 26, 8],
  ["fe", 184, 275, 70, 26, 8],
  ["GM", 24, 284, 1, 7, 8],
  ["eee", 287, 285, 52, 2, 8],
  ["38(30-50)%", 68, 291, 85, 18, 9],
  ["SKILL", 252, 291, 40, 13, 9],
  ["EFFECT", 299, 291, 52, 13, 9],
  ["DURATION", 358, 291, 81, 13, 9],
  ["INCREASED", 161, 293, 83, 11, 9],
  ["GOR", 487, 295, 27, 14, 9],
  [":", 132, 321, 2, 2, 10],
  ["THE", 124, 322, 29, 12, 11],
  ["UNENDING", 160, 324, 87, 10, 11],
  ["CARNAGE", 253, 324, 72, 10, 11],
  ["OF", 331, 324, 20, 10, 11],
  ["WAR", 358, 324, 33, 10, 11],
  ["MERCILESSLY", 150, 346, 102, 10, 12],
  ["GRINDS", 255, 346, 60, 10, 12],
  ["AWAY", 332, 346, 33, 10, 12],
  ["BODY", 202, 359, 38, 28, 13],
  ["AT", 174, 368, 20, 10, 13],
  ["AND", 236, 368, 44, 10, 13],
  ["MIND.", 287, 368, 48, 10, 13],
  ["(", 22, 369, 3, 9, 13],
  ["EXACT", 205, 396, 46, 13, 14],
  ["PRICE:", 258, 396, 48, 13, 14],
  ["KD", 178, 419, 48, 29, 15],
  ["EXALTED", 231, 428, 64, 13, 15],
  ["ORB}", 302, 428, 31, 14, 15],
]);

// The same capture read again, doubled, from the area the words above chose:
// the same columns. This is what the item finder gets.
const UNIQUE_SHIELD_READ_WORDS = toWords([
  ["we", 1, 0, 87, 90, 0],
  ["ES", 839, 0, 90, 90, 0],
  ["ARVIL'S", 325, 9, 137, 39, 0],
  ["WHEEL", 473, 13, 132, 35, 0],
  ["HARDWOOD", 289, 59, 225, 34, 1],
  ["TARGE", 527, 60, 117, 33, 1],
  ["RX", 8, 78, 47, 31, 1],
  ["FL", 869, 79, 65, 48, 1],
  ["ITEM", 424, 110, 70, 75, 2],
  ["LEVEL", 512, 110, 94, 75, 2],
  ["ayn", 618, 114, 313, 58, 2],
  ["SHELDS", 285, 135, 41, 37, 2],
  ["|", 928, 176, 6, 47, 3],
  ["CHANGE:", 415, 178, 142, 35, 3],
  ["BLOCK", 301, 179, 105, 37, 3],
  ["37%", 565, 179, 64, 32, 3],
  ["ARMOUR:", 363, 223, 150, 37, 4],
  ["18", 527, 223, 35, 28, 4],
  ["9", 0, 229, 71, 34, 4],
  ["EVASION", 303, 268, 138, 36, 5],
  ["RATING:", 447, 268, 134, 36, 5],
  ["13", 596, 270, 32, 28, 5],
  ["eet", 398, 277, 44, 52, 6],
  ["(he", 0, 310, 53, 23, 6],
  ["seePo", 320, 311, 295, 4, 6],
  ["Sato", 458, 311, 110, 4, 6],
  ["GRANTS", 277, 335, 122, 28, 7],
  ["SKILL:", 411, 335, 89, 28, 7],
  ["RAISE", 511, 335, 89, 37, 7],
  ["SHIELD", 607, 335, 119, 37, 7],
  ["INCREASED", 290, 398, 169, 33, 8],
  ["5uFF™81(60-100)%", 15, 401, 262, 37, 8],
  ["ARMOURAND", 471, 401, 220, 37, 8],
  ["EVASION", 703, 401, 138, 37, 8],
  ["u)", 904, 439, 21, 26, 9],
  ["Lose", 269, 445, 75, 37, 9],
  ["1%.", 357, 445, 47, 29, 9],
  ["LIFE", 466, 445, 59, 27, 9],
  ["KILL", 600, 445, 64, 27, 9],
  ["OF", 415, 450, 38, 23, 9],
  ["ON", 539, 450, 46, 23, 9],
  ["|", 8, 483, 1, 4, 9],
  ["u)", 904, 483, 21, 26, 10],
  ["‘", 0, 485, 9, 40, 10],
  ["LOSE", 252, 489, 71, 28, 10],
  ["1%", 337, 489, 46, 28, 10],
  ["MANA", 447, 489, 97, 28, 10],
  ["KILL", 615, 489, 65, 27, 10],
  ["OF", 395, 494, 38, 23, 10],
  ["ON", 555, 494, 46, 23, 10],
  ["u|", 904, 527, 21, 27, 11],
  ["a", 3, 530, 55, 47, 11],
  ["50(40-60)%", 164, 533, 171, 37, 11],
  ["BLOCK", 529, 533, 105, 37, 11],
  ["INCREASED", 348, 537, 169, 24, 11],
  ["CHANCE", 643, 538, 127, 23, 11],
  ["°,", 3, 555, 21, 56, 12],
  ["38(30-50)%", 91, 577, 172, 37, 12],
  ["SKILL", 459, 577, 81, 28, 12],
  ["EFFECT", 552, 577, 106, 28, 12],
  ["DURATION", 670, 577, 165, 29, 12],
  ["=U", 904, 580, 30, 34, 12],
  ["INCREASED", 276, 581, 169, 24, 12],
  ["-", 46, 606, 3, 1, 12],
  ["THE", 203, 638, 60, 26, 13],
  ["UNENDING", 275, 642, 176, 23, 13],
  ["CARNAGE", 461, 642, 146, 23, 13],
  ["OF", 618, 642, 41, 23, 13],
  ["WAR", 670, 642, 68, 22, 13],
  ["L", 1, 665, 16, 20, 13],
  [".", 58, 684, 8, 11, 14],
  ["MERCILESSLY", 255, 686, 205, 23, 14],
  ["GRINDS", 465, 686, 120, 23, 14],
  ["AWAY", 618, 686, 69, 22, 14],
  ["AT", 304, 730, 44, 22, 15],
  ["BODY", 355, 730, 66, 23, 15],
  ["AND", 426, 730, 91, 22, 15],
  ["MIND.", 529, 730, 97, 23, 15],
  ["EXACT", 364, 788, 94, 27, 16],
  ["PRICE:", 470, 788, 97, 27, 16],
  ["1x", 312, 833, 97, 60, 17],
  ["EXALTED", 416, 851, 129, 27, 17],
  ["ORB", 559, 851, 62, 28, 17],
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

  it("keeps the name and the properties of an item that the small read missed", () => {
    expect(findTooltipLines(UNIQUE_SHIELD_READ_WORDS)).toEqual([
      "we ARVIL'S WHEEL ES",
      "RX HARDWOOD TARGE FL",
      "SHELDS ITEM LEVEL ayn",
      "BLOCK CHANGE: 37% |",
      "9 ARMOUR: 18",
      "EVASION RATING: 13",
      "(he seePo eet Sato",
      "GRANTS SKILL: RAISE SHIELD",
      "5uFF™81(60-100)% INCREASED ARMOURAND EVASION",
      "| Lose 1%. OF LIFE ON KILL u)",
      "‘ LOSE 1% OF MANA ON KILL u)",
      "a 50(40-60)% INCREASED BLOCK CHANCE u|",
      "°, - 38(30-50)% INCREASED SKILL EFFECT DURATION =U",
      "L THE UNENDING CARNAGE OF WAR",
      ". MERCILESSLY GRINDS AWAY",
      "AT BODY AND MIND.",
      "EXACT PRICE:",
      "1x EXALTED ORB",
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

  it("holds the name of the item, far above the rows the first read found", () => {
    const box = findTooltipBox(UNIQUE_SHIELD_WORDS)!;
    const area = findTooltipArea(UNIQUE_SHIELD_WORDS)!;

    expect(box.top).toBeCloseTo(240.5);
    // the name starts at 9 px, which a fixed margin above 240.5 px missed
    expect(area.top).toBeLessThan(9);
    expect(area.bottom).toBeGreaterThan(428);
  });

  it("does not follow a row on the centre line far beyond the tooltip", () => {
    const far = toWords([["WAYPOINT DISCOVERED", 60, 0, 280, 14, 9]]);
    const area = findTooltipArea([...UNIQUE_SHIELD_WORDS, ...far])!;
    const box = findTooltipBox([...UNIQUE_SHIELD_WORDS, ...far])!;

    // 25 word heights above the rows found, the cap of the reach
    expect(box.top - area.top).toBeLessThanOrEqual(25 * 14 + 0.5);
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
