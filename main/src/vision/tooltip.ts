import {
  cropImage,
  enlargeImage,
  halveImage,
  isSmallForOcr,
  liftBlue,
  stretchContrast,
  type Box,
  type GrayscaleImage,
} from "./image";
import { findTextLines } from "./text-lines";

/** A word as Tesseract reports it: its text and its box in the image. */
export interface OcrWord {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** The same for every word Tesseract put on one line. */
  line: string;
  /** How sure Tesseract is of the word, from 0 to 100. */
  confidence: number;
}

// Columns of Tesseract's TSV output; a row of level 5 is a word.
const TSV = {
  level: 0,
  line: [1, 2, 3, 4],
  left: 6,
  confidence: 10,
  text: 11,
  wordLevel: "5",
};

/** The words in the TSV text Tesseract returns for a recognized image. */
export function parseTsvWords(tsv: string): OcrWord[] {
  const words: OcrWord[] = [];
  for (const row of tsv.split("\n")) {
    const cells = row.split("\t");
    const text = cells[TSV.text]?.trim();
    if (cells[TSV.level] !== TSV.wordLevel || !text) continue;
    const [x, y, width, height] = cells
      .slice(TSV.left, TSV.left + 4)
      .map(Number);
    words.push({
      text,
      x,
      y,
      width,
      height,
      line: TSV.line.map((cell) => cells[cell]).join("-"),
      confidence: Number(cells[TSV.confidence]),
    });
  }
  return words;
}

/** A run of words on one line, as a row of the tooltip. */
interface Row {
  words: OcrWord[];
  score: number;
  centre: number;
  halfWidth: number;
  top: number;
  bottom: number;
}

/** The rows of the item tooltip, from the top, centred on one vertical line. */
export interface Tooltip {
  rows: Row[];
  axis: number;
  /** The height of a word: most sizes below are in it, so they hold for every window size. */
  unit: number;
  /** How much was read, and how surely: comparable between reads of any size. */
  score: number;
  /** The score, less for a place that does not look like a tooltip. */
  weight: number;
}

/** A tooltip found by its shape, with the rows of a gem's header above it. */
interface Located extends Tooltip {
  header: Row[];
}

// The numbers below were measured on 37 captures of the game with a complete
// tooltip, 181 modifiers in all, each compared with the text in the image:
// maintainers/ocr-benchmark.md. Measure again before changing one.

// A gap this wide between two words separates the tooltip from other text.
const SEGMENT_GAP = 2.5;
// A word counts for a row by its letters, more the surer Tesseract is, and
// against it below this confidence. Real words are read with about 96, letters
// made of the background with about 46, but some real words with less.
const CONFIDENCE_PIVOT = 20;
// A mark without a letter or digit counts against a row.
const MARK_SCORE = -1;
// Rows of the tooltip are centred on one vertical line, to this distance. A
// row with an icon beside it is centred together with the icon, so up to the
// second distance a row only counts less, by OFF_CENTRE_COST for each height.
const CENTRE_TOLERANCE = { free: 0.5, max: 2.5 };
const OFF_CENTRE_COST = 6;
// Rows that count less are marks of the background that happen to be centred.
const MIN_ROW_SCORE = { axis: 3, row: 1 };
// A row read alone counts when its words are at least this sure.
const MIN_ALONE_CONFIDENCE = 60;
// Rows farther apart than this are not one tooltip. The game leaves a gap for
// each separator it draws as graphics: it reaches 4.7 word heights.
const ROW_GAP = 6;
const MIN_ROWS = 3;
// Chat and lists are aligned on one side: their rows count for this part.
const ALIGNED_SHARE = 0.3;
// The game draws a tooltip on a nearly black box: at least about 0.7 of its
// pixels are below this level, and about 0.55 of other places with text.
const DARK_GROUND = 50;
const GROUND_STEP = 2;
// A washed-out image has no dark ground: its places count alike, not for nothing.
const MIN_DARK_SHARE = 0.1;
// Raises the share, so that a small tooltip counts more than much other text.
const GROUND_POWER = 6;
// Two rows of one tooltip are about half a word height apart.
const HALF_LINE_SPACE = 0.25;
// What finds the tooltip misses rows at both ends of it, and wide rows: the
// area that is read never goes farther than this beyond the rows found.
const READ_AREA = { above: 25, below: 25, side: 4, minHalfWidth: 18 };
// It starts this far above and below them, and grows by as much: every row of
// the window that is read and not needed takes time.
const READ_STEP = 8;
// A row that ends this near to a side of the area can go on beyond it: it is read
// again in an area that reaches farther by the step. It goes on when a word
// stands across the side, or when the side is no farther than the space between
// two words. Beyond a wider gap stands a label of the modifier, "Prefix" or its
// tier, and not the row.
const SIDE = { near: 2, step: 12, space: 0.6, gap: 1 };
// A pixel this light, with a dark one this close beside it, is part of a letter.
// The words of one row are closer than `gap` word heights; a label of the
// modifier ("Prefix", a tier) stands farther from a long row than that, but
// nearer than SEGMENT_GAP.
const INK = { light: 80, dark: 50, reach: 3, gap: 1.75 };
// The header of a gem starts at the left side of the box and not on the centre
// line: its rows start this near to the leftmost centred row. "Level: 20" is
// wider than most marks of the background that are in line by chance, and the
// last row is about one word height above the description.
const HEADER = { side: 4, minWidth: 5, gap: 2.5 };
// A place found by its shape is a tooltip when this part of its score is read.
const MIN_READ_SHARE = 0.4;
// With less than this part of its score as weight, it does not look like one.
const MIN_WEIGHT_SHARE = 0.05;
// Tesseract reads text of this height best; it varied from 26 to 64 px when
// every small window was doubled.
const READ_WORD_HEIGHT = 36;
const WHOLE_WINDOW_FACTOR = 2;
// A large window is halved to find the tooltip: its text is then as tall as in
// a window of 1080 px, and the read takes a quarter of the time.
const FIND_LARGE_SCALE = 2;
// The least brightness of a stroke. At 105 the orange, red and blue text of a
// tooltip was not seen. Some windows need 70, where others show too much of
// their background: the place that looks most like a tooltip counts.
const STROKE_LIGHT = [85, 70];
// An enlarged area never has more pixels than this: a stray wide row can make
// it as large as the window, and Tesseract needs time and memory by the pixel.
const MAX_ENLARGED_PIXELS = 8_000_000;
const CONTRAST = {
  find: { dark: 50, light: 160 },
  read: { dark: 50, light: 160 },
  // one row holds little background, and at 50 the dash of "19-32" is lost
  lost: { dark: 35, light: 160 },
  number: { dark: 30, light: 200 },
};
// A number that is less sure than this is read again, alone: beside other words
// Tesseract reads a part of the "%" or of a digit as one more digit. Every
// number read wrong in the owner's screenshots was below it, and about two
// numbers of an item are, most of them right.
const SURE_NUMBER = 94;
// The height of such a number, and how much is read with it: no other word.
const NUMBER_LOOK = { height: 30, side: 0.8, above: 0.4 };
// Tesseract page segmentation modes. Reading a tooltip's area as one block
// keeps the rows under a separator that the column mode drops.
const PAGE = { automatic: "3", block: "6", line: "7" };

// A digit, or the mark that a "5" is read as.
const HAS_DIGIT = /[\d§]/;
// A value as the game writes it: "+12", "5.00%", "10-57", "14(10-15)%".
const VALUE = /^[+-]?\d[\d.,%()+/:-]*$/;

const LETTER = /[\p{L}\p{N}]/gu;
const letterCount = (text: string) => text.match(LETTER)?.length ?? 0;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function wordScore(word: OcrWord): number {
  const letters = letterCount(word.text);
  if (!letters) return MARK_SCORE;
  return (
    (letters * (word.confidence - CONFIDENCE_PIVOT)) / (100 - CONFIDENCE_PIVOT)
  );
}

function byLine(words: OcrWord[]): OcrWord[][] {
  const lines = new Map<string, OcrWord[]>();
  for (const word of words) {
    const line = lines.get(word.line);
    if (line) line.push(word);
    else lines.set(word.line, [word]);
  }
  return [...lines.values()].map((line) => line.sort((a, b) => a.x - b.x));
}

/** From the start of the first word to the end of the last. */
function widthOf(words: OcrWord[]): number {
  const last = words.at(-1);
  return last ? last.x + last.width - words[0].x : 0;
}

/** The lines, cut where a wide gap separates text of two parts of the window. */
function toSegments(
  words: OcrWord[],
  unit: number,
  gap = SEGMENT_GAP,
): OcrWord[][] {
  return byLine(words).flatMap((line) => {
    const segments: OcrWord[][] = [];
    for (const word of line) {
      const segment = segments.at(-1);
      const previous = segment?.at(-1);
      if (previous && word.x - (previous.x + previous.width) <= gap * unit) {
        segment!.push(word);
      } else {
        segments.push([word]);
      }
    }
    return segments;
  });
}

/**
 * The run of words of a segment that makes the best row: surely read, and
 * centred on the axis when one is given. Marks and letters of the background
 * at its ends are read with little confidence and move it off the centre.
 */
function bestRow(
  segment: OcrWord[],
  unit: number,
  axis?: number,
): Row | undefined {
  let best: { from: number; to: number; score: number } | undefined;
  for (let from = 0; from < segment.length; from++) {
    let sum = 0;
    for (let to = from; to < segment.length; to++) {
      const last = segment[to];
      sum += wordScore(last);
      const centre = (segment[from].x + last.x + last.width) / 2;
      const off = axis === undefined ? 0 : Math.abs(centre - axis) / unit;
      if (off > CENTRE_TOLERANCE.max) continue;
      const score =
        sum - OFF_CENTRE_COST * Math.max(0, off - CENTRE_TOLERANCE.free);
      if (score > (best?.score ?? 0)) best = { from, to, score };
    }
  }
  if (!best) return undefined;
  const words = segment.slice(best.from, best.to + 1);
  const left = words[0].x;
  const last = words[words.length - 1];
  const right = last.x + last.width;
  return {
    words,
    score: best.score,
    centre: (left + right) / 2,
    halfWidth: (right - left) / 2,
    top: Math.min(...words.map((word) => word.y)),
    bottom: Math.max(...words.map((word) => word.y + word.height)),
  };
}

/** The groups of rows, from the top, that are close enough to be one tooltip. */
function groupRows(rows: Row[], unit: number): Row[][] {
  const groups: Row[][] = [];
  let bottom = -Infinity;
  for (const row of [...rows].sort((a, b) => a.top - b.top)) {
    if (row.top - bottom > ROW_GAP * unit) {
      groups.push([]);
      bottom = row.bottom;
    }
    groups[groups.length - 1].push(row);
    bottom = Math.max(bottom, row.bottom);
  }
  return groups;
}

/** Whether most rows start, or end, at the same place. */
function isAligned(rows: Row[], unit: number): boolean {
  const together = (sides: number[]) => {
    const side = median(sides);
    const near = sides.filter(
      (at) => Math.abs(at - side) < CENTRE_TOLERANCE.free * unit,
    );
    return near.length > rows.length / 2;
  };
  return (
    together(rows.map((row) => row.centre - row.halfWidth)) ||
    together(rows.map((row) => row.centre + row.halfWidth))
  );
}

/** The part of the pixels behind the rows that is as dark as a tooltip's box. */
function darkShare(
  image: GrayscaleImage,
  { rows, axis, unit }: Omit<Tooltip, "weight">,
) {
  const halfWidth = Math.max(...rows.map((row) => row.halfWidth)) + unit;
  const left = Math.max(0, Math.round(axis - halfWidth));
  const right = Math.min(image.width, axis + halfWidth);
  const top = Math.max(0, Math.round(rows[0].top - unit / 2));
  const bottom = Math.min(image.height, rows.at(-1)!.bottom + unit / 2);
  let dark = 0;
  let all = 0;
  for (let y = top; y < bottom; y += GROUND_STEP) {
    for (let x = left; x < right; x += GROUND_STEP) {
      all++;
      if (image.data[y * image.width + x] < DARK_GROUND) dark++;
    }
  }
  return Math.max(MIN_DARK_SHARE, dark / Math.max(1, all));
}

/**
 * The item tooltip among all words read from the game window, or undefined
 * when none stands out. The game centres every row of a tooltip on one
 * vertical line; chat, area names and marks of the background are not centred
 * on it, so the tooltip is the group of rows that counts most on one line.
 * With `image`, which the words are in, a group on a dark box counts more.
 */
export function findTooltip(
  words: OcrWord[],
  image?: GrayscaleImage,
): Tooltip | undefined {
  const heights = words
    .filter((word) => letterCount(word.text) >= 3 && wordScore(word) > 0)
    .map((word) => word.height)
    .filter((height) => height > 0);
  if (!heights.length) return undefined;
  const unit = median(heights);
  const segments = toSegments(words, unit);

  let best: Tooltip | undefined;
  for (const segment of segments) {
    const start = bestRow(segment, unit);
    if (!start || start.score <= MIN_ROW_SCORE.axis) continue;
    const axis = start.centre;
    const rows = segments
      .map((other) => bestRow(other, unit, axis))
      .filter((row) => row !== undefined)
      .filter((row) => row.score > MIN_ROW_SCORE.row);
    for (const group of groupRows(rows, unit)) {
      const score = group.reduce((sum, row) => sum + row.score, 0);
      const tooltip = { rows: group, axis, unit, score };
      if (group.length < MIN_ROWS || score <= (best?.weight ?? 0)) continue;
      const weight =
        score *
        (isAligned(group, unit) ? ALIGNED_SHARE : 1) *
        (image ? darkShare(image, tooltip) ** GROUND_POWER : 1);
      if (weight > (best?.weight ?? 0)) best = { ...tooltip, weight };
    }
  }
  return best;
}

/** The area to read again around a tooltip found by the first read. */
export function tooltipArea({ rows, axis, unit }: Tooltip): Box {
  const halfWidth = Math.max(
    READ_AREA.minHalfWidth * unit,
    Math.max(...rows.map((row) => row.halfWidth)) + READ_AREA.side * unit,
  );
  return {
    left: axis - halfWidth,
    right: axis + halfWidth,
    top: Math.min(...rows.map((row) => row.top)) - READ_AREA.above * unit,
    bottom: Math.max(...rows.map((row) => row.bottom)) + READ_AREA.below * unit,
  };
}

const textOf = (words: OcrWord[]) => words.map((word) => word.text).join(" ");

export const tooltipLines = (tooltip: Tooltip): string[] =>
  tooltip.rows.map((row) => textOf(row.words));

/** Every line of the words, from the top. */
export function allLines(words: OcrWord[]): string[] {
  return byLine(words)
    .map((line) => ({
      top: Math.min(...line.map((word) => word.y)),
      text: textOf(line),
    }))
    .sort((a, b) => a.top - b.top)
    .map((line) => line.text);
}

type ReadWords = (image: GrayscaleImage, pageMode: string) => OcrWord[];

const scaleWords = (words: OcrWord[], scale: number): OcrWord[] =>
  words.map((word) => ({
    ...word,
    x: word.x * scale,
    y: word.y * scale,
    width: word.width * scale,
    height: word.height * scale,
  }));

const startOf = (row: Row) => row.centre - row.halfWidth;

/**
 * The rows of a gem's header: right above the centred rows, at least three of
 * them from one left side. No other tooltip has such rows.
 */
function headerRows(words: OcrWord[], { rows, axis, unit }: Tooltip): Row[] {
  const side = Math.min(...rows.map(startOf));
  const above = toSegments(words, unit)
    .map((segment) => bestRow(segment, unit))
    .filter((row) => row !== undefined)
    .filter(
      (row) =>
        row.bottom <= rows[0].top &&
        row.centre < axis &&
        Math.abs(startOf(row) - side) < HEADER.side * unit,
    );
  const header = groupRows([...above, rows[0]], unit)
    .at(-1)!
    .slice(0, -1);
  if (!header.length || rows[0].top - header.at(-1)!.bottom > HEADER.gap * unit)
    return [];
  const start = median(header.map(startOf));
  const together = header.filter(
    (row) =>
      Math.abs(startOf(row) - start) < CENTRE_TOLERANCE.free * unit &&
      2 * row.halfWidth > HEADER.minWidth * unit,
  );
  return together.length < MIN_ROWS ? [] : header;
}

/** The tooltip by the shape of its lines alone, in the pixels of the image. */
function locateTooltip(image: GrayscaleImage): Located | undefined {
  const scale = isSmallForOcr(image) ? 1 : FIND_LARGE_SCALE;
  const full = scale === 1 ? image : halveImage(image);
  // text that is tall for its window has strokes too wide to be seen as such
  const half = halveImage(full);
  return STROKE_LIGHT.flatMap((light) => [
    scaleWords(findTextLines(full, light), scale),
    scaleWords(findTextLines(half, light), scale * 2),
  ]).reduce<Located | undefined>((best, words) => {
    const tooltip = findTooltip(words, image);
    return tooltip && tooltip.weight > (best?.weight ?? 0)
      ? { ...tooltip, header: headerRows(words, tooltip) }
      : best;
  }, undefined);
}

/** The tooltip as the first read finds it, in the pixels of the image. */
function findInWindow(
  image: GrayscaleImage,
  read: ReadWords,
): Tooltip | undefined {
  const small = isSmallForOcr(image);
  const scale = small ? 1 : FIND_LARGE_SCALE;
  const words = read(
    stretchContrast(small ? image : halveImage(image), CONTRAST.find),
    PAGE.automatic,
  );
  return findTooltip(scaleWords(words, scale), image);
}

/** The words of an area of the image, read with its text at the best height. */
function readArea(
  image: GrayscaleImage,
  box: Box,
  unit: number,
  read: ReadWords,
  pageMode = PAGE.block,
  { height, contrast } = {
    height: READ_WORD_HEIGHT,
    contrast: CONTRAST.read,
  },
): OcrWord[] {
  // too low for a line of text
  if (box.bottom - box.top < unit) return [];
  const area = cropImage(image, box);
  const factor = Math.max(
    1,
    Math.min(
      height / unit,
      Math.sqrt(MAX_ENLARGED_PIXELS / (area.width * area.height)),
    ),
  );
  const left = Math.max(0, Math.floor(box.left));
  const top = Math.max(0, Math.floor(box.top));
  const words = read(
    stretchContrast(enlargeImage(area, factor), contrast),
    pageMode,
  );
  return scaleWords(words, 1 / factor).map((word) => ({
    ...word,
    x: left + word.x,
    y: top + word.y,
    // the lines of every area are numbered from the same start
    line: `${top}-${word.line}`,
  }));
}

/**
 * The tooltip with the rows that were found and not read. Tesseract takes the
 * ornaments beside the name and base type for a part of their line, and then
 * reads neither: each of these rows is read again without what is beside it.
 */
function withMissedRows(
  image: GrayscaleImage,
  tooltip: Tooltip,
  found: Tooltip,
  read: ReadWords,
): Tooltip {
  const { unit } = found;
  const space = HALF_LINE_SPACE * unit;
  const missed = found.rows.filter((row) => {
    const middle = (row.top + row.bottom) / 2;
    return !tooltip.rows.some((r) => r.top < middle && middle < r.bottom);
  });
  const rows = missed.flatMap((row) => {
    const box = {
      left: row.centre - row.halfWidth - unit,
      right: row.centre + row.halfWidth + unit,
      top: row.top - space,
      bottom: row.bottom + space,
    };
    const words = readArea(image, box, unit, read, PAGE.line).filter(
      (word) => word.confidence >= MIN_ALONE_CONFIDENCE,
    );
    const again = bestRow(words, unit, tooltip.axis);
    return again && again.score > MIN_ROW_SCORE.axis ? [again] : [];
  });
  return {
    ...tooltip,
    rows: [...tooltip.rows, ...rows].sort((a, b) => a.top - b.top),
  };
}

/** The tooltip with the header of a gem, which is read as an area of its own. */
function withHeader(
  image: GrayscaleImage,
  tooltip: Tooltip,
  { header, rows: [first], unit }: Located,
  read: ReadWords,
): Tooltip {
  if (!header.length) return tooltip;
  const box = {
    left: Math.min(...header.map(startOf)) - unit,
    right: tooltip.axis,
    // the name beside the icon is not among the rows found
    top: header[0].top - READ_STEP * unit,
    bottom: first.top - HALF_LINE_SPACE * unit,
  };
  const rows = toSegments(readArea(image, box, unit, read), unit)
    .map((segment) => bestRow(segment, unit))
    .filter((row) => row !== undefined)
    .filter((row) => row.score > MIN_ROW_SCORE.axis);
  return {
    ...tooltip,
    rows: [
      ...rows,
      ...tooltip.rows.filter((row) => row.top + row.bottom > 2 * box.bottom),
    ],
  };
}

/**
 * The tooltip with its rows whole. The shapes it was found by can miss its
 * widest rows, or be centred beside it, and the area then cuts rows at a side:
 * each row that ends near a side is read again, alone, in a wider area.
 */
function withWholeRows(
  image: GrayscaleImage,
  tooltip: Tooltip,
  words: OcrWord[],
  { left, right }: Pick<Box, "left" | "right">,
  unit: number,
  read: ReadWords,
): Tooltip {
  const space = HALF_LINE_SPACE * unit;
  const wider = {
    left: left - SIDE.step * unit,
    right: right + SIDE.step * unit,
  };
  const reaches = ({ centre, halfWidth }: Row, near: number) =>
    (left > 0 && centre - halfWidth - left < near * unit) ||
    (right < image.width && right - centre - halfWidth < near * unit);
  let all = words;
  for (const row of tooltip.rows.filter((row) => reaches(row, SIDE.near))) {
    const box = { ...wider, top: row.top - space, bottom: row.bottom + space };
    const again = readArea(image, box, unit, read, PAGE.line);
    const widest = toSegments(again, unit, SIDE.gap).reduce<OcrWord[]>(
      (a, b) => (widthOf(b) > widthOf(a) ? b : a),
      [],
    );
    // a row that ends beside the side was whole: its first read stays
    const isBetweenWords = reaches(row, SIDE.space);
    const goesOn = widest.some((word) => {
      const end = word.x + word.width;
      const isAcross = word.x < right && end > left;
      return (
        wordScore(word) > 0 &&
        (word.x < left || end > right) &&
        (isAcross || isBetweenWords)
      );
    });
    if (!goesOn) continue;
    const isOther = (word: OcrWord) => {
      const middle = word.y + word.height / 2;
      return middle < row.top || middle > row.bottom;
    };
    all = [...all.filter(isOther), ...widest];
  }
  const whole = all === words ? undefined : findTooltip(all);
  return whole && whole.score > tooltip.score
    ? withWholeRows(image, whole, all, wider, unit, read)
    : tooltip;
}

/** Whether a letter crosses this column of the row. */
function hasInk(image: GrayscaleImage, x: number, row: Row): boolean {
  let pixels = 0;
  for (let y = Math.ceil(row.top); y < row.bottom; y++) {
    const at = y * image.width + x;
    const beside = Math.min(
      image.data[at - INK.reach],
      image.data[at + INK.reach],
    );
    if (image.data[at] >= INK.light && beside < INK.dark) pixels++;
  }
  return pixels > 1;
}

/** Where the letters from the end of a row on stop: at a wide gap, or at `side`. */
function inkEnd(
  image: GrayscaleImage,
  row: Row,
  { from, side, gap }: { from: number; side: number; gap: number },
): number {
  const step = Math.sign(side - from);
  let end = from;
  for (
    let x = from;
    (side - x) * step > 0 && Math.abs(x - end) <= gap;
    x += step
  ) {
    if (hasInk(image, x, row)) end = x;
  }
  return end;
}

/**
 * The tooltip with the words its rows lost inside the area. The read takes the
 * dark blue of cold damage for background, and the gap it leaves, or a word
 * whose box is too short, cuts the row in two. A row with letters beside it is
 * read again, alone, with blue lifted. It must be centred with them, so a label of
 * the modifier ("Prefix") stays out, and the new read must have more letters.
 */
function withLostWords(
  image: GrayscaleImage,
  tooltip: Tooltip,
  { left, right }: Pick<Box, "left" | "right">,
  unit: number,
  read: ReadWords,
): Tooltip {
  const lifted = liftBlue(image);
  const gap = INK.gap * unit;
  const space = HALF_LINE_SPACE * unit;
  const sides = {
    left: Math.max(INK.reach, left),
    right: Math.min(image.width - INK.reach, right),
  };
  const lettersOf = (row: Row) => letterCount(textOf(row.words));
  const offCentre = (centre: number) => Math.abs(centre - tooltip.axis) / unit;
  const rows = tooltip.rows.map((row) => {
    const start = Math.round(row.centre - row.halfWidth);
    const end = Math.round(row.centre + row.halfWidth);
    const first = inkEnd(lifted, row, { from: start, side: sides.left, gap });
    const last = inkEnd(lifted, row, { from: end, side: sides.right, gap });
    const allowed = Math.max(CENTRE_TOLERANCE.free, offCentre(row.centre));
    if (
      (start - first < unit && last - end < unit) ||
      offCentre((first + last) / 2) > allowed
    )
      return row;
    const box = {
      left: first - unit,
      right: last + unit,
      top: row.top - space,
      bottom: row.bottom + space,
    };
    const words = readArea(lifted, box, unit, read, PAGE.line, {
      height: READ_WORD_HEIGHT,
      contrast: CONTRAST.lost,
    });
    const again = bestRow(words, unit, tooltip.axis);
    const isWhole =
      again &&
      again.score > row.score &&
      lettersOf(again) > lettersOf(row) &&
      offCentre(again.centre) <= allowed;
    return isWhole ? again : row;
  });
  return { ...tooltip, rows };
}

/** The tooltip with each unsure number read again alone, when that is surer. */
function withSureNumbers(
  image: GrayscaleImage,
  tooltip: Tooltip,
  unit: number,
  read: ReadWords,
): Tooltip {
  const side = NUMBER_LOOK.side * unit;
  const above = NUMBER_LOOK.above * unit;
  // as far as the middle of the space to the next word
  const reach = (space: number) => Math.min(side, Math.max(0, space / 2));
  const readAgain = (word: OcrWord, i: number, words: OcrWord[]): OcrWord => {
    if (word.confidence >= SURE_NUMBER || !HAS_DIGIT.test(word.text))
      return word;
    const [before, after] = [words[i - 1], words[i + 1]];
    const end = word.x + word.width;
    const box = {
      left:
        word.x - reach(before ? word.x - before.x - before.width : Infinity),
      right: end + reach(after ? after.x - end : Infinity),
      top: word.y - above,
      bottom: word.y + word.height + above,
    };
    const again = readArea(image, box, unit, read, PAGE.line, {
      height: NUMBER_LOOK.height,
      contrast: CONTRAST.number,
    });
    const [{ text, confidence }] = again.length === 1 ? again : [word];
    // a "%" is read as a digit, but nothing else is read as a "%"; and a value
    // without its start was cut: the box of a word can be off in Chinese
    const isBetter =
      confidence > word.confidence &&
      VALUE.test(text) &&
      !word.text.endsWith(text) &&
      (text.includes("%") || !word.text.includes("%"));
    return isBetter ? { ...word, text, confidence } : word;
  };
  return {
    ...tooltip,
    rows: tooltip.rows.map((row) => ({
      ...row,
      words: row.words.map(readAgain),
    })),
  };
}

/**
 * The tooltip at a place where one was found. The area that is read is close
 * around the rows found, and grows while a row is so near to its edge that
 * another one could follow.
 */
function readTooltip(
  image: GrayscaleImage,
  found: Tooltip,
  read: ReadWords,
): Tooltip | undefined {
  const { unit } = found;
  const limit = tooltipArea(found);
  const highest = Math.max(0, limit.top);
  const lowest = Math.min(image.height, limit.bottom);
  const step = READ_STEP * unit;
  const edge = ROW_GAP * unit;
  const space = HALF_LINE_SPACE * unit;
  const readRows = (top: number, bottom: number) =>
    readArea(image, { ...limit, top, bottom }, unit, read);

  let top = Math.max(highest, found.rows[0].top - step);
  let bottom = Math.min(lowest, found.rows.at(-1)!.bottom + step);
  let words = readRows(top, bottom);
  let tooltip = findTooltip(words);
  while (tooltip) {
    // an area grows from the space beside its outermost row that is not cut
    const isWhole = (row: Row) =>
      row.top - top > space && bottom - row.bottom > space;
    const first = tooltip.rows.find(isWhole)?.top ?? top;
    const last = [...tooltip.rows].reverse().find(isWhole)?.bottom ?? bottom;
    if (tooltip.rows[0].top - top < edge && top > highest) {
      top = Math.max(highest, top - step);
      words = [
        ...readRows(top, first - space),
        ...words.filter((word) => word.y >= first - space),
      ];
    } else if (bottom - tooltip.rows.at(-1)!.bottom < edge && bottom < lowest) {
      bottom = Math.min(lowest, bottom + step);
      words = [
        ...words.filter((word) => word.y < last + space),
        ...readRows(last + space, bottom),
      ];
    } else {
      const whole = withWholeRows(image, tooltip, words, limit, unit, read);
      const all = withMissedRows(image, whole, found, read);
      const kept = withLostWords(image, all, limit, unit, read);
      return withSureNumbers(image, kept, unit, read);
    }
    tooltip = findTooltip(words);
  }
  return undefined;
}

/**
 * The lines of the item tooltip in an image of the game window, or all lines
 * when no tooltip stands out. `read` recognizes the words of an image with a
 * page segmentation mode.
 *
 * The tooltip is found by the shape of its lines, and only its area is read,
 * with its text at the height that Tesseract reads best. Where that fails, the
 * whole window is read to find the tooltip by its words.
 */
export function readTooltipLines(
  image: GrayscaleImage,
  read: ReadWords,
): string[] {
  const located = locateTooltip(image);
  const direct =
    located &&
    located.weight > MIN_WEIGHT_SHARE * located.score &&
    readTooltip(image, located, read);
  if (direct && direct.score > MIN_READ_SHARE * located.score) {
    return tooltipLines(withHeader(image, direct, located, read));
  }
  const found = findInWindow(image, read);
  if (found) {
    const again = readTooltip(image, found, read);
    const best = [direct, again].reduce<Tooltip>(
      (a, b) => (b && b.score > a.score ? b : a),
      found,
    );
    return tooltipLines(best);
  }
  const words = read(
    isSmallForOcr(image) ? enlargeImage(image, WHOLE_WINDOW_FACTOR) : image,
    PAGE.automatic,
  );
  const tooltip = findTooltip(words);
  return tooltip ? tooltipLines(tooltip) : allLines(words);
}
