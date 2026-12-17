import {
  cropImage,
  enlargeImage,
  halveImage,
  isSmallForOcr,
  stretchContrast,
  type Box,
  type GrayscaleImage,
} from "./image";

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
// Rows farther apart than this are not one tooltip. The game leaves a gap for
// each separator it draws as graphics: it reaches 4.7 word heights.
const ROW_GAP = 6;
const MIN_ROWS = 3;
// The first read misses rows at both ends of a tooltip, and wide rows: the
// area read again goes this far beyond the rows it found.
const READ_AREA = { above: 25, below: 25, side: 4, minHalfWidth: 18 };
// Tesseract reads text of this height best; it varied from 26 to 64 px when
// every small window was doubled.
const READ_WORD_HEIGHT = 36;
const WHOLE_WINDOW_FACTOR = 2;
// A large window is halved to find the tooltip: its text is then as tall as in
// a window of 1080 px, and the read takes a quarter of the time.
const FIND_LARGE_SCALE = 2;
// An enlarged area never has more pixels than this: a stray wide row can make
// it as large as the window, and Tesseract needs time and memory by the pixel.
const MAX_ENLARGED_PIXELS = 8_000_000;
const CONTRAST = {
  find: { dark: 50, light: 160 },
  read: { dark: 70, light: 150 },
};
// Tesseract page segmentation modes. Reading a tooltip's area as one block
// keeps the rows under a separator that the column mode drops.
const PAGE = { automatic: "3", block: "6" };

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

/** The lines, cut where a wide gap separates text of two parts of the window. */
function toSegments(words: OcrWord[], unit: number): OcrWord[][] {
  return byLine(words).flatMap((line) => {
    const segments: OcrWord[][] = [];
    for (const word of line) {
      const segment = segments.at(-1);
      const previous = segment?.at(-1);
      if (
        previous &&
        word.x - (previous.x + previous.width) <= SEGMENT_GAP * unit
      ) {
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

/**
 * The item tooltip among all words read from the game window, or undefined
 * when none stands out. The game centres every row of a tooltip on one
 * vertical line; chat, area names and marks of the background are not centred
 * on it, so the tooltip is the group of rows that counts most on one line.
 */
export function findTooltip(words: OcrWord[]): Tooltip | undefined {
  const heights = words
    .filter((word) => letterCount(word.text) >= 3 && wordScore(word) > 0)
    .map((word) => word.height)
    .filter((height) => height > 0);
  if (!heights.length) return undefined;
  const unit = median(heights);
  const segments = toSegments(words, unit);

  let best: { rows: Row[]; axis: number; score: number } | undefined;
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
      if (group.length >= MIN_ROWS && score > (best?.score ?? 0)) {
        best = { rows: group, axis, score };
      }
    }
  }
  return best && { ...best, unit };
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
  ).map((word) => ({
    ...word,
    x: word.x * scale,
    y: word.y * scale,
    width: word.width * scale,
    height: word.height * scale,
  }));
  return findTooltip(words);
}

/** The tooltip read again: only its area, with its text at the best height. */
function readAgain(
  image: GrayscaleImage,
  found: Tooltip,
  read: ReadWords,
): Tooltip {
  const area = cropImage(image, tooltipArea(found));
  const factor = Math.max(
    1,
    Math.min(
      READ_WORD_HEIGHT / found.unit,
      Math.sqrt(MAX_ENLARGED_PIXELS / (area.width * area.height)),
    ),
  );
  const again = findTooltip(
    read(
      stretchContrast(enlargeImage(area, factor), CONTRAST.read),
      PAGE.block,
    ),
  );
  return again && again.score > found.score ? again : found;
}

/**
 * The lines of the item tooltip in an image of the game window, or all lines
 * when no tooltip stands out. `read` recognizes the words of an image with a
 * page segmentation mode.
 *
 * The window is read twice: the whole of it, which is enough to find the
 * tooltip, then only the area around the tooltip, with its text at the height
 * that Tesseract reads best.
 */
export function readTooltipLines(
  image: GrayscaleImage,
  read: ReadWords,
): string[] {
  const found = findInWindow(image, read);
  if (found) return tooltipLines(readAgain(image, found, read));
  const words = read(
    isSmallForOcr(image) ? enlargeImage(image, WHOLE_WINDOW_FACTOR) : image,
    PAGE.automatic,
  );
  const tooltip = findTooltip(words);
  return tooltip ? tooltipLines(tooltip) : allLines(words);
}
