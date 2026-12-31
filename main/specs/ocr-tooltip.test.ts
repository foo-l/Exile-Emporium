import { describe, expect, it } from "vitest";
import type { GrayscaleImage } from "../src/vision/image";
import {
  allLines,
  findTooltip,
  parseTsvWords,
  readTooltipLines,
  tooltipArea,
  tooltipLines,
  type OcrWord,
} from "../src/vision/tooltip";
import RUBY_RING from "./fixtures/ocr-ruby-ring.json";

// text, left, top, width, height, line and, when it is known, the confidence
type WordRow = [string, number, number, number, number, number, number?];

const SURE = 96;
const toWords = (rows: WordRow[]) =>
  rows.map(
    ([text, x, y, width, height, line, confidence = SURE]): OcrWord => ({
      text,
      x,
      y,
      width,
      height,
      line: String(line),
      confidence,
    }),
  );

const linesOf = (words: OcrWord[]) => {
  const tooltip = findTooltip(words);
  return tooltip && tooltipLines(tooltip);
};

// Words the OCR worker read from a 1920x1080 GeForce NOW window with the
// tooltip of a rare body armour: text, left, top, width, height, line. The
// chat lines of other players are left out. The confidences were not kept.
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

// Words the worker read from a 607x897 capture of the game window with the
// tooltip of a rare ring. The game draws "Implicit", "Prefix" and the tiers of
// the modifiers beside their rows.
const RING_FIRST_READ = toWords(RUBY_RING["ruby-ring-first-read"] as WordRow[]);
const RING_SECOND_READ = toWords(
  RUBY_RING["ruby-ring-second-read"] as WordRow[],
);

/** One row of text, 14 px tall, with its middle at `centre`. */
function row(
  line: number,
  y: number,
  centre: number,
  text: string,
  confidence = SURE,
): OcrWord[] {
  const width = text.length * 9;
  return toWords([[text, centre - width / 2, y, width, 14, line, confidence]]);
}

const RING_ROWS = [
  "OBLIVION TURN",
  "RUBY RING",
  "RING: ITEM LEVEL 81",
  "REQUIRES: LEVEL 64",
  "+23(20-30)% TO FIRE RESISTANCE",
  "23(23-25)% INCREASED RARITY OF ITEMS FOUNDT1",
  "+104(90-104) TO MAXIMUM MANA",
  "21(21-24)% INCREASED CAST SPEED",
];

describe("findTooltip", () => {
  it("keeps the lines of the item tooltip and leaves the rest of the window out", () => {
    expect(linesOf(GAME_WINDOW_WORDS)).toEqual([
      "CORRUPTION SHROUD >",
      "FUR PLATE",
      "BopDy ARMOUR",
      "ARMOUR: 110",
      "REQUIRES: 10 STRENGTH",
      "+23 TO ARMOUR",
      "24% INCREASED ARMOUR",
      "1.5 LIFE REGENERATION PER SECOND",
      "2 TO 4 PHYSICAL THORNS DAMAGE",
    ]);
  });

  it("leaves out the labels of the modifiers and letters made of the background", () => {
    const lines = linesOf(RING_SECOND_READ)!;

    expect(lines.slice(-RING_ROWS.length)).toEqual(RING_ROWS);
    expect(allLines(RING_SECOND_READ)).not.toEqual(
      expect.arrayContaining(["RUBY RING"]),
    );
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

    expect(linesOf(words)).toEqual([
      "SERRATED CLAMPING TRAP",
      "PHYSICAL DAMAGE: 17-31",
      "ATTACKS PER SECOND: 1.70",
      "GRANTS SKILL: SHRAPNEL TRAP",
    ]);
  });

  it("keeps the rows below a separator the game draws as graphics", () => {
    const words = [
      ...row(0, 100, 500, "AMETHYST RING"),
      ...row(1, 122, 500, "REQUIRES: LEVEL 45"),
      // 4.7 word heights below the row above
      ...row(2, 202, 500, "+110 TO MAXIMUM LIFE"),
      ...row(3, 224, 500, "+8 TO ALL ATTRIBUTES"),
    ];

    expect(linesOf(words)).toHaveLength(4);
    const apart = words.map((word) =>
      word.y > 200 ? { ...word, y: word.y + 30 } : word,
    );
    expect(linesOf(apart)).toBeUndefined();
  });

  it("keeps an unsure word at the end of a row when the row is not centred without it", () => {
    const words = [
      ...row(0, 100, 500, "KRAKEN GRIP"),
      ...row(1, 122, 500, "GLOVES"),
      ...row(2, 144, 500, "QUALITY: +20%"),
      ...toWords([
        ["FIRM", 440, 166, 36, 14, 3],
        ["BRACERS", 485, 166, 75, 14, 3, 5],
      ]),
    ];

    expect(linesOf(words)!.at(-1)).toBe("FIRM BRACERS");
  });

  it("takes surely read rows for the tooltip over more rows of background", () => {
    const words = [
      ...[0, 1, 2, 3, 4].flatMap((i) => row(i, 40 + i * 22, 200, "eel ee", 25)),
      ...row(10, 100, 600, "SAPPHIRE RING"),
      ...row(11, 122, 600, "REQUIRES: LEVEL 45"),
      ...row(12, 144, 600, "+29% TO COLD RESISTANCE"),
    ];

    expect(linesOf(words)![0]).toBe("SAPPHIRE RING");
  });

  it("ignores words without a size or a confidence", () => {
    const broken = GAME_WINDOW_WORDS.map((word) => ({
      ...word,
      height: 0,
      confidence: Number.NaN,
    }));

    expect(findTooltip(broken)).toBeUndefined();
  });

  it("finds nothing when fewer than three rows share a centre", () => {
    const words = [
      ...row(0, 100, 500, "CLEARFELL ENCAMPMENT"),
      ...row(1, 122, 500, "CHECKPOINT"),
      ...row(2, 400, 180, "you use shop early?"),
      ...row(3, 422, 260, "a build that gets strong around act two"),
    ];

    expect(findTooltip(words)).toBeUndefined();
    expect(findTooltip([])).toBeUndefined();
  });
});

describe("parseTsvWords", () => {
  it("reads the words with their boxes, lines and confidence, and skips the other rows", () => {
    const tsv = [
      "1\t1\t0\t0\t0\t0\t0\t0\t3840\t2160\t-1\t",
      "4\t1\t2\t1\t3\t0\t2330\t382\t244\t30\t-1\t",
      "5\t1\t2\t1\t3\t1\t2330\t384\t50\t28\t96.5\t+23",
      "5\t1\t2\t1\t3\t2\t2390\t386\t38\t24\t97.1\tTO",
      "5\t1\t2\t1\t4\t1\t2260\t424\t62\t30\t95\t ",
      "",
    ].join("\n");
    const line = "1-2-1-3";

    expect(parseTsvWords(tsv)).toEqual([
      {
        ...{ text: "+23", x: 2330, y: 384, width: 50, height: 28, line },
        confidence: 96.5,
      },
      {
        ...{ text: "TO", x: 2390, y: 386, width: 38, height: 24, line },
        confidence: 97.1,
      },
    ]);
  });
});

describe("tooltipArea", () => {
  it("holds the rows the first read missed", () => {
    const first = findTooltip(RING_FIRST_READ)!;
    const area = tooltipArea(first);

    // the name is at 433 px in the capture, the last modifier at 660 px
    expect(first.rows.length).toBeLessThan(RING_ROWS.length);
    expect(area.top).toBeLessThan(433);
    expect(area.bottom).toBeGreaterThan(660);
  });

  it("is centred on the tooltip and wide enough for a long modifier", () => {
    const tooltip = findTooltip(GAME_WINDOW_WORDS)!;
    const { axis, unit } = tooltip;
    const area = tooltipArea(tooltip);

    expect((area.left + area.right) / 2).toBeCloseTo(axis);
    expect(area.right - axis).toBeGreaterThanOrEqual(18 * unit);
  });
});

describe("readTooltipLines", () => {
  const window = (height: number, width = 2000) => ({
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
      return answers[calls.length - 1] ?? [];
    };
    return { calls, read };
  };

  // rows of strokes as tall as text, centred in a window 900 px tall, or, as
  // chat lines are, from one left side, or between two given sides; from the top
  const drawn = (
    rows: Array<{
      y: number;
      light: number;
      chat?: boolean;
      sides?: [number, number];
    }>,
    scale = 1,
    columns = 600,
  ) => {
    const [width, height] = [columns * scale, 900 * scale];
    const data = new Uint8Array(width * height).fill(20);
    for (const [row, { y, light, chat, sides }] of rows.entries()) {
      const inset = 12 * (row % 4);
      const [from, to] = sides ?? [chat ? 100 : 150 + inset, 450 - inset];
      for (let dy = 0; dy < 14 * scale; dy++)
        for (let x = from * scale; x < to * scale; x += 6 * scale)
          data
            .fill(light, (y * scale + dy) * width + x)
            .fill(20, (y * scale + dy) * width + x + 2 * scale);
    }
    return { width, height, data };
  };
  // reads a word in every row of pixels that is not dark
  const readDrawn = () => {
    const calls: Array<{ height: number; pageMode: string }> = [];
    const read = (image: GrayscaleImage, pageMode: string): OcrWord[] => {
      calls.push({ height: image.height, pageMode });
      const words: OcrWord[] = [];
      for (let y = 0; y < image.height; y++) {
        const row = image.data.subarray(y * image.width, (y + 1) * image.width);
        const x = row.findIndex((value) => value > 40);
        if (x < 0) continue;
        const last = words.at(-1);
        if (last && last.y + last.height === y) last.height++;
        else {
          let end = image.width;
          while (row[end - 1] <= 40) end--;
          const width = end - x;
          const line = String(words.length);
          const text = "INCREASED RARITY OF ITEMS FOUND";
          words.push({ text, x, y, width, height: 1, line, confidence: SURE });
        }
      }
      return words;
    };
    return { calls, read };
  };
  // read by Tesseract, and too dim to be seen by its shape
  const UNSEEN = 68;
  const ROWS = [400, 420, 440, 460, 480].map((y) => ({ y, light: 190 }));

  it.each([1, 2])(
    "finds the tooltip by its shape and reads only its area, window size x%i",
    (scale) => {
      const { calls, read } = readDrawn();

      expect(readTooltipLines(drawn(ROWS, scale), read)).toHaveLength(5);
      expect(calls).toHaveLength(1);
      expect(calls[0].pageMode).toBe("6");
      // 94 px of text with 8 heights of 14 px above and below, enlarged to 36
      expect(calls[0].height / (36 / 14)).toBeCloseTo(94 + 2 * 8 * 14, -1);
    },
  );

  // the brightness of the orange name of a unique, and of the dimmest text of a
  // stream; the labels on the ground are brighter than both
  it.each([95, 75])(
    "finds a tooltip of dim text, brightness %i, beside brighter labels",
    (light) => {
      const image = drawn([
        ...[100, 125, 150].map((y) => ({ y, light: 200 })),
        ...ROWS.map((row) => ({ ...row, light })),
      ]);
      const scene = image.data.map((value, i) =>
        i < 200 * image.width && value === 20 ? 55 : value,
      );
      const { calls, read } = readDrawn();

      expect(readTooltipLines({ ...image, data: scene }, read)).toHaveLength(5);
      expect(calls.map((call) => call.pageMode)).toEqual(["6"]);
    },
  );

  it("reads a tooltip directly when a part of its ground is not dark", () => {
    const image = drawn(ROWS);
    const lit = image.data.map((value, i) =>
      value === 20 && i % image.width < 190 ? 55 : value,
    );
    const { calls, read } = reader([[]]);

    readTooltipLines({ ...image, data: lit }, read);

    expect(calls[0].pageMode).toBe("6");
  });

  describe("the header of a gem", () => {
    // from the left side of the box: the name and tag beside the icon, then
    // the level, the cost and the requirements
    const HEADER = [
      { y: 296, light: UNSEEN, sides: [170, 260] },
      { y: 316, light: UNSEEN, sides: [170, 200] },
      { y: 340, light: 190, sides: [130, 230] },
      { y: 360, light: 190, sides: [130, 210] },
      { y: 380, light: 190, sides: [130, 250] },
    ] as Array<{ y: number; light: number; sides: [number, number] }>;

    it("is read as an area of its own, above the centred rows", () => {
      const { calls, read } = readDrawn();

      expect(readTooltipLines(drawn([...HEADER, ...ROWS]), read)).toHaveLength(
        10,
      );
      expect(calls.at(-1)!.pageMode).toBe("6");
    });

    it.each([
      ["far above the tooltip", { y: -50, width: 1, x: 0 }],
      ["as narrow as marks of the background", { y: 0, width: 0.3, x: 0 }],
      ["at the other side of the window", { y: 0, width: 1, x: 330 }],
    ])("is not taken from rows %s", (_, { y, width, x }) => {
      const other = HEADER.map((row) => ({
        ...row,
        y: row.y + y,
        sides: [
          row.sides[0] + x,
          row.sides[0] + x + (row.sides[1] - row.sides[0]) * width,
        ] as [number, number],
      }));
      const { calls, read } = readDrawn();
      readTooltipLines(drawn(ROWS), read);
      const alone = calls.length;

      readTooltipLines(drawn([...other, ...ROWS]), read);

      expect(calls.length - alone).toBe(alone);
    });
  });

  it("prefers the rows on a dark box to more rows on a lighter ground", () => {
    const image = drawn([
      ...ROWS,
      ...[700, 720, 740, 760, 780, 800].map((y) => ({ y, light: 190 })),
    ]);
    // the part of the window below the tooltip is as light as a game scene
    const scene = image.data.map((value, i) =>
      i >= 650 * image.width && value === 20 ? 55 : value,
    );

    const { calls, read } = readDrawn();
    readTooltipLines({ ...image, data: scene }, read);

    expect(calls[0].height / (36 / 14)).toBeCloseTo(94 + 2 * 8 * 14, -1);
  });

  it("finds the tooltip of a washed-out image, where nothing is dark", () => {
    const image = {
      ...window(1080),
      data: new Uint8Array(2000 * 1080).fill(80),
    };

    expect(findTooltip(GAME_WINDOW_WORDS, image)?.rows).toEqual(
      findTooltip(GAME_WINDOW_WORDS)!.rows,
    );
  });

  it("prefers centred rows to more rows with one left side", () => {
    const chat = [700, 720, 740, 760, 780, 800].map((y) => ({
      y,
      light: 190,
      chat: true,
    }));
    const { read } = readDrawn();

    expect(readTooltipLines(drawn([...ROWS, ...chat]), read)).toHaveLength(5);
  });

  it("reads on while rows follow that were not seen by their shape", () => {
    const { calls, read } = readDrawn();
    const dim = Array.from({ length: 16 }, (_, i) => 500 + 20 * i);
    const rows = [...ROWS, ...dim.map((y) => ({ y, light: UNSEEN }))];

    expect(readTooltipLines(drawn(rows), read)).toHaveLength(21);
    expect(calls.length).toBeGreaterThan(1);
    expect(calls.every((call) => call.pageMode === "6")).toBe(true);
  });

  const CENTRED = ROWS.map((row, i) => ({
    ...row,
    sides: [650 + 10 * i, 950 - 10 * i] as [number, number],
  }));

  it.each([
    ["once", [500, 1100], ["6", "7"]],
    ["until it is whole", [250, 1350], ["6", "7", "7"]],
  ] as Array<[string, [number, number], string[]]>)(
    "reads a row again in a wider area when a side cuts it: %s",
    (_, sides, pageModes) => {
      const { calls, read } = readDrawn();
      const readCut = (image: GrayscaleImage, pageMode: string) =>
        read(image, pageMode).map((word) =>
          word.x === 0 || word.x + word.width === image.width
            ? { ...word, text: word.text.slice(pageMode === "6" ? 9 : 2) }
            : word,
        );
      // too dim to be seen by its shape, so the area is not made for it
      const wide = { y: 500, light: UNSEEN, sides };

      expect(
        readTooltipLines(drawn([...CENTRED, wide], 1, 1600), readCut),
      ).toEqual(Array(6).fill("INCREASED RARITY OF ITEMS FOUND"));
      expect(calls.map((call) => call.pageMode)).toEqual(pageModes);
    },
  );

  it("keeps the first read of a row with a label of the modifier beside it", () => {
    const { calls, read } = readDrawn();
    // the game draws "Prefix" one word height before the row
    const withLabel = (image: GrayscaleImage, pageMode: string) =>
      read(image, pageMode).flatMap((word) =>
        pageMode === "7"
          ? [
              { ...word, text: "PREFIX", x: word.x - 236, width: 200 },
              { ...word, text: "READ AGAIN" },
            ]
          : [word],
      );
    const wide = {
      y: 500,
      light: UNSEEN,
      sides: [560, 1040] as [number, number],
    };

    expect(
      readTooltipLines(drawn([...CENTRED, wide], 1, 1600), withLabel),
    ).toEqual(Array(6).fill("INCREASED RARITY OF ITEMS FOUND"));
    expect(calls.map((call) => call.pageMode)).toEqual(["6", "7"]);
  });

  describe("a row that lost a part of its words", () => {
    const y = 500;
    const row = (from: number, to: number) => ({
      y,
      light: 190,
      sides: [from, to] as [number, number],
    });
    // what the read sees, and what only the blue of the capture shows
    const capture = (seen: [number, number], dark: [number, number]) => ({
      ...drawn([...CENTRED, row(...seen)], 1, 1600),
      blue: drawn([...CENTRED, row(...seen), row(...dark)], 1, 1600).data,
    });
    const LOST = "ELEMENTAL DAMAGE: 10-57";
    const WHOLE = "ELEMENTAL DAMAGE: 10-57, 103-172";
    const readRow = (alone: Partial<OcrWord> = {}) => {
      const { calls, read } = readDrawn();
      const answer = (image: GrayscaleImage, pageMode: string) =>
        read(image, pageMode).map((word, i) => {
          if (pageMode === "7") return { ...word, text: WHOLE, ...alone };
          return i === CENTRED.length ? { ...word, text: LOST } : word;
        });
      return { calls, answer };
    };

    it("is read again with the dark blue value beside it", () => {
      const { calls, answer } = readRow();

      const lines = readTooltipLines(capture([700, 850], [860, 900]), answer);

      expect(lines.at(-1)).toBe(WHOLE);
      expect(calls.map((call) => call.pageMode)).toEqual(["6", "7"]);
    });

    it("is read again when the box of a word is too short", () => {
      const { answer } = readRow({ text: "PHYSICAL DAMAGE: 46-107" });
      const shortBox = (image: GrayscaleImage, pageMode: string) =>
        answer(image, pageMode).flatMap((word) => {
          if (word.text !== LOST) return [word];
          const third = word.width / 3;
          return [
            { ...word, text: "PHYSICAL", width: third * 0.8 },
            {
              ...word,
              text: "DAMAGE:",
              x: word.x + third * 1.11,
              width: third,
            },
          ];
        });
      const image = drawn([...CENTRED, row(600, 1000)], 1, 1600);

      expect(readTooltipLines(image, shortBox).at(-1)).toBe(
        "PHYSICAL DAMAGE: 46-107",
      );
    });

    it("is not read again for a label of the modifier beside it", () => {
      const { calls, answer } = readRow();

      const lines = readTooltipLines(capture([720, 880], [580, 710]), answer);

      expect(lines.at(-1)).toBe(LOST);
      expect(calls.map((call) => call.pageMode)).toEqual(["6"]);
    });

    it("keeps its first read when the second is not centred", () => {
      const { calls, answer } = readRow();
      const leftPart = (image: GrayscaleImage, pageMode: string) =>
        answer(image, pageMode).map((word) =>
          pageMode === "7" ? { ...word, width: word.width * 0.7 } : word,
        );

      const lines = readTooltipLines(capture([700, 850], [860, 900]), leftPart);

      expect(lines.at(-1)).toBe(LOST);
      expect(calls.map((call) => call.pageMode)).toEqual(["6", "7"]);
    });

    it("keeps its first read when the second has no more letters", () => {
      const { answer } = readRow({ text: "&¥EMENTAL DAMAGE 10-57" });
      const unsure = (image: GrayscaleImage, pageMode: string) =>
        answer(image, pageMode).map((word) =>
          pageMode === "6" ? { ...word, confidence: 80 } : word,
        );

      const lines = readTooltipLines(capture([700, 850], [860, 900]), unsure);

      expect(lines.at(-1)).toBe(LOST);
    });

    it("keeps its first read when the second is less sure", () => {
      const { answer } = readRow({ confidence: 40 });

      const lines = readTooltipLines(capture([700, 850], [860, 900]), answer);

      expect(lines.at(-1)).toBe(LOST);
    });

    it("is not read again for ink as far away as the label of a long modifier", () => {
      const { calls, answer } = readRow();

      // nearer than what separates the tooltip from other text, farther than a word
      readTooltipLines(capture([700, 850], [876, 916]), answer);

      expect(calls.map((call) => call.pageMode)).toEqual(["6"]);
    });

    it("is not read again for ink farther away than a gap in a row", () => {
      const { calls, answer } = readRow();

      readTooltipLines(capture([700, 850], [900, 940]), answer);

      expect(calls.map((call) => call.pageMode)).toEqual(["6"]);
    });
  });

  it("reads a row alone that was seen by its shape and not read with the others", () => {
    const { calls, read } = readDrawn();
    // as beside ornaments: the second row is read with no confidence
    const unsure = (image: GrayscaleImage, pageMode: string) =>
      read(image, pageMode).map((word, i) =>
        pageMode === "6" && i === 1 ? { ...word, confidence: 0 } : word,
      );

    expect(readTooltipLines(drawn(ROWS), unsure)).toHaveLength(5);
    expect(calls.map((call) => call.pageMode)).toEqual(["6", "7"]);
  });

  describe("reads an unsure number a second time, alone", () => {
    // a number at the start of the second row, and what is read of it alone
    const readNumber = (
      first: [text: string, confidence: number],
      ...second: Array<[text: string, confidence: number]>
    ) => {
      const { calls, read } = readDrawn();
      const withNumber = (image: GrayscaleImage, pageMode: string) => {
        const words = read(image, pageMode);
        if (pageMode === "7")
          return second.map(([text, confidence], i) => ({
            ...words[0],
            text,
            confidence,
            x: words[0].x + i * words[0].width,
          }));
        return words.flatMap((word, i) => {
          if (i !== 1) return [word];
          const width = word.width / 8;
          return [
            { ...word, text: first[0], confidence: first[1], width },
            { ...word, x: word.x + 1.5 * width, width: 6.5 * width },
          ];
        });
      };
      const lines = readTooltipLines(drawn(ROWS), withNumber);
      return { calls, number: lines[1].split(" ")[0] };
    };

    it.each([
      ["949%", 77, "94%", 97],
      ["149", 89, "14%", 96],
      ["+17", 75, "+1", 94],
      ["19%", 82, "15%", 95],
      ["1591", 64, "151", 94],
      ["\u00a71", 89, "51", 97],
      ["1.1\u00a7", 53, "1.15", 92],
      ["821%", 82, "8.21%", 94],
      ["-189%", 70, "-18%", 95],
      ["595-83", 72, "55-83", 96],
      ["27(26-30)%o0", 31, "27(26-30)%", 93],
    ])("takes the surer read: %s (%i) as %s", (text, sure, alone, surer) => {
      const { calls, number } = readNumber([text, sure], [alone, surer]);

      expect(number).toBe(alone);
      expect(calls.map((call) => call.pageMode)).toEqual(["6", "7"]);
    });

    it.each(["109%", "149%", "190%", "+17", "1.15", "5.00%", "10-57"])(
      "keeps %s when both reads agree",
      (text) => {
        expect(readNumber([text, 80], [text, 96]).number).toBe(text);
      },
    );

    it("does not read a sure number again", () => {
      const { calls, number } = readNumber(["149%", 95], ["14%", 97]);

      expect(number).toBe("149%");
      expect(calls).toHaveLength(1);
    });

    it.each([
      ["is less sure", ["94%", 76]],
      ["lost the percent sign", ["949", 96]],
      ["is no number", ["(%", 96]],
      ["is a word", ["AT%", 96]],
      ["lost its first digit", ["4%", 96]],
    ] as Array<[string, [string, number]]>)(
      "keeps the first read when the second %s",
      (_, second) => {
        expect(readNumber(["94%", 78], second).number).toBe("94%");
      },
    );

    it("keeps the first read when the second is empty or more than one word", () => {
      expect(readNumber(["94%", 78]).number).toBe("94%");
      expect(readNumber(["94%", 78], ["9", 96], ["4%", 96]).number).toBe("94%");
    });
  });

  it("looks for the tooltip by its words when little is read at the place found", () => {
    const { calls, read } = reader([[], GAME_WINDOW_WORDS, []]);

    expect(readTooltipLines(drawn(ROWS, 1, 1600), read)).toEqual(
      linesOf(GAME_WINDOW_WORDS),
    );
    expect(calls.map((call) => call.pageMode)).toEqual(["6", "3", "6"]);
  });

  it("reads a small window, then the area of the tooltip with its words 36 px tall", () => {
    const first = findTooltip(GAME_WINDOW_WORDS)!;
    const area = tooltipArea(first);
    const top = Math.floor(first.rows[0].top - 8 * first.unit);
    // the same words where the enlarged area has them, read better
    const again = GAME_WINDOW_WORDS.map((word) => ({
      ...word,
      text: word.text.toLowerCase(),
      x: ((word.x - Math.floor(area.left)) * 36) / first.unit,
      y: ((word.y - Math.max(0, top)) * 36) / first.unit,
      width: (word.width * 36) / first.unit,
      height: (word.height * 36) / first.unit,
    }));
    const unsure = GAME_WINDOW_WORDS.map((w) => ({ ...w, confidence: 80 }));
    const { calls, read } = reader([unsure, again]);

    const lines = readTooltipLines(window(1080), read);

    expect(calls[0]).toEqual({ width: 2000, height: 1080, pageMode: "3" });
    expect(calls[1].pageMode).toBe("6");
    const width = Math.ceil(area.right) - Math.floor(area.left);
    expect(calls[1].width / width).toBeCloseTo(36 / first.unit, 1);
    expect(lines.slice(1)).toEqual(
      linesOf(GAME_WINDOW_WORDS)!
        .slice(1)
        .map((line) => line.toLowerCase()),
    );
  });

  it("finds the tooltip of a large window at half its size", () => {
    const { calls, read } = reader([GAME_WINDOW_WORDS, RING_SECOND_READ]);
    const { unit } = findTooltip(GAME_WINDOW_WORDS)!;

    readTooltipLines(window(2160, 4000), read);

    expect(calls[0]).toEqual({ width: 2000, height: 1080, pageMode: "3" });
    // the area is cut from the full window, where the words are twice as tall
    const area = tooltipArea(findTooltip(GAME_WINDOW_WORDS)!);
    const width = 2 * (area.right - area.left);
    expect(calls[1].width / width).toBeCloseTo(36 / (2 * unit), 1);
  });

  it("does not enlarge an area beyond what Tesseract reads in a short time", () => {
    const tiny = [0, 1, 2, 3].flatMap((i) =>
      toWords([["SMALL TEXT IN A WIDE ROW", 0, 20 + i * 12, 3000, 6, i]]),
    );
    const { calls, read } = reader([tiny, []]);

    readTooltipLines(window(1500, 3000), read);

    expect(calls[1].width).toBeGreaterThan(3000);
    expect(calls[1].width * calls[1].height).toBeLessThan(8_100_000);
  });

  it("does not shrink text that is taller than that", () => {
    const tall = GAME_WINDOW_WORDS.map((word) => ({ ...word, height: 50 }));
    const { calls, read } = reader([tall, RING_SECOND_READ]);

    readTooltipLines(window(1080), read);

    const area = tooltipArea(findTooltip(tall)!);
    const left = Math.max(0, Math.floor(area.left));
    expect(calls[1].width).toBe(Math.min(2000, Math.ceil(area.right)) - left);
  });

  it.each([
    ["finds no tooltip", []],
    ["reads less of it", GAME_WINDOW_WORDS.filter((word) => word.y < 150)],
  ])("keeps the rows of the first read when the second %s", (_, second) => {
    const { read } = reader([GAME_WINDOW_WORDS, second]);

    expect(readTooltipLines(window(1080), read)).toEqual(
      linesOf(GAME_WINDOW_WORDS),
    );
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

  it("returns every line of a large window without a tooltip", () => {
    const other = toWords([["Clearfell Encampment", 100, 40, 300, 24, 1]]);
    const { calls, read } = reader([other, other]);

    expect(readTooltipLines(window(2160), read)).toEqual([
      "Clearfell Encampment",
    ]);
    expect(calls[1]).toEqual({ width: 2000, height: 2160, pageMode: "3" });
  });
});
