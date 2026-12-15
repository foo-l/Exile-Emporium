import {
  cropImage,
  enlargeImage,
  isSmallForOcr,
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
}

// Columns of Tesseract's TSV output; a row of level 5 is a word.
const TSV = { level: 0, line: [1, 2, 3, 4], left: 6, text: 11, wordLevel: "5" };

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
    });
  }
  return words;
}

/** A run of words on one line, as a candidate row of the tooltip. */
interface Row {
  line: string;
  centre: number;
  halfWidth: number;
  top: number;
  bottom: number;
}

// All sizes are in heights of a word, so they hold for every window size.
// A gap this wide between two words separates the tooltip from other text.
const SEGMENT_GAP = 2.5;
// Rows of the tooltip are centred on one vertical line, to this distance.
const CENTRE_TOLERANCE = 0.5;
// A row with an icon beside it is centred together with the icon.
const ICON_TOLERANCE = 2.5;
// Rows farther apart than this are not one tooltip. The game leaves a gap for
// each separator it draws as graphics, with no row of text to measure it by:
// in the captures of the benchmark that gap reaches 4.7 word heights, where 4
// dropped the modifiers below it.
const ROW_GAP = 6;
const MIN_ROWS = 3;
// Kept around the rows found: marks there are cleaned up by the item finder.
const MARGIN = { side: 1.5, above: 0.5 };
// Added around a tooltip found in a small image for the second, enlarged read:
// the small read misses the name above the properties and rows at the ends.
// shortcut: measured on four 1920x1080 captures, where a wider area read worse.
const READ_MARGIN = { side: 2, above: 10, below: 3 };
// The read misses rows of small text inside a tooltip, the properties above its
// modifiers, and then the rows above them break off: on a capture of a real game
// window the name of the item was 18 word heights above the rows found. The
// second read therefore reaches every row on the tooltip's centre line, up to
// this distance from the rows found, so that a stray centred line cannot make
// the read huge.
const REACH_MAX = { above: 25, below: 8 };
// Tesseract page segmentation modes. Reading a tooltip's area as one block
// keeps the modifier rows under a separator that the column mode drops: on the
// benchmark captures it read the whole tooltip of a unique ring where the
// column mode left four rows out, for about 7 % more time in the second read.
const PAGE = { automatic: "3", block: "6" };

const LETTER = /\p{L}/gu;
const hasWord = (text: string) => (text.match(LETTER)?.length ?? 0) >= 3;
const isMark = (text: string) => !/[\p{L}\p{N}]/u.test(text);

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function toRow(words: OcrWord[]): Row {
  const left = words[0].x;
  const last = words[words.length - 1];
  const right = last.x + last.width;
  return {
    line: words[0].line,
    centre: (left + right) / 2,
    halfWidth: (right - left) / 2,
    top: Math.min(...words.map((word) => word.y)),
    bottom: Math.max(...words.map((word) => word.y + word.height)),
  };
}

/** Every run of words that can be a row of a tooltip, with and without the marks at its ends. */
function candidateRows(lines: Map<string, OcrWord[]>, unit: number): Row[] {
  const rows: Row[] = [];
  for (const words of lines.values()) {
    const segments: OcrWord[][] = [];
    for (const word of words) {
      const segment = segments[segments.length - 1];
      const previous = segment?.[segment.length - 1];
      if (
        previous &&
        word.x - (previous.x + previous.width) <= SEGMENT_GAP * unit
      ) {
        segment.push(word);
      } else {
        segments.push([word]);
      }
    }
    for (const segment of segments) {
      if (!segment.some((word) => hasWord(word.text))) continue;
      rows.push(toRow(segment));
      const first = segment.findIndex((word) => !isMark(word.text));
      let end = segment.length;
      while (isMark(segment[end - 1].text)) end--;
      if (first > 0 || end < segment.length) {
        rows.push(toRow(segment.slice(first, end)));
      }
    }
  }
  return rows;
}

/** Of the rows of each line the widest, then the longest run of rows close to each other. */
function longestRun(rows: Row[], unit: number): Row[] {
  const byLine = new Map<string, Row>();
  for (const row of rows) {
    const known = byLine.get(row.line);
    if (!known || row.halfWidth > known.halfWidth) byLine.set(row.line, row);
  }
  const sorted = [...byLine.values()].sort((a, b) => a.top - b.top);
  let best: Row[] = [];
  let run: Row[] = [];
  for (const row of sorted) {
    const previous = run[run.length - 1];
    if (previous && row.top - previous.bottom > ROW_GAP * unit) run = [];
    run.push(row);
    if (run.length > best.length) best = run;
  }
  return best;
}

function byLine(words: OcrWord[]): Map<string, OcrWord[]> {
  const lines = new Map<string, OcrWord[]>();
  for (const word of words) {
    const line = lines.get(word.line);
    if (line) line.push(word);
    else lines.set(word.line, [word]);
  }
  for (const line of lines.values()) line.sort((a, b) => a.x - b.x);
  return lines;
}

/**
 * The area of the item tooltip among all words read from the game window, or
 * undefined when no tooltip stands out. The game centres every row of a
 * tooltip on one vertical line; chat, area names and marks of the background
 * are not centred on it.
 */
export function findTooltipBox(words: OcrWord[]): Box | undefined {
  return locateTooltip(words)?.box;
}

/** The area to read again, enlarged, around a tooltip found in a small image. */
export function findTooltipArea(words: OcrWord[]): Box | undefined {
  const found = locateTooltip(words);
  if (!found) return undefined;
  const { box, unit, reach } = found;
  return {
    left: Math.min(box.left, reach.left) - READ_MARGIN.side * unit,
    right: Math.max(box.right, reach.right) + READ_MARGIN.side * unit,
    top: Math.min(
      box.top - READ_MARGIN.above * unit,
      Math.max(
        reach.top - MARGIN.above * unit,
        box.top - REACH_MAX.above * unit,
      ),
    ),
    bottom: Math.max(
      box.bottom + READ_MARGIN.below * unit,
      Math.min(
        reach.bottom + MARGIN.above * unit,
        box.bottom + REACH_MAX.below * unit,
      ),
    ),
  };
}

function locateTooltip(
  words: OcrWord[],
): { box: Box; unit: number; reach: Box } | undefined {
  const heights = words
    .filter((word) => hasWord(word.text))
    .map((word) => word.height);
  if (!heights.length) return undefined;
  const unit = median(heights);

  const candidates = candidateRows(byLine(words), unit);
  let tooltip: Row[] = [];
  for (const { centre } of candidates) {
    const run = longestRun(
      candidates.filter(
        (row) => Math.abs(row.centre - centre) <= CENTRE_TOLERANCE * unit,
      ),
      unit,
    );
    if (run.length > tooltip.length) tooltip = run;
  }
  if (tooltip.length < MIN_ROWS) return undefined;

  const axis = median(tooltip.map((row) => row.centre));
  const found = new Set(tooltip.map((row) => row.line));
  const nearlyCentred = candidates
    .filter(
      (row) =>
        !found.has(row.line) &&
        Math.abs(row.centre - axis) <= ICON_TOLERANCE * unit,
    )
    .sort((a, b) => b.halfWidth - a.halfWidth);
  for (let grown = true; grown; ) {
    grown = false;
    const top = Math.min(...tooltip.map((row) => row.top));
    const bottom = Math.max(...tooltip.map((row) => row.bottom));
    for (const row of nearlyCentred) {
      if (found.has(row.line)) continue;
      if (
        row.top - bottom <= ROW_GAP * unit &&
        top - row.bottom <= ROW_GAP * unit
      ) {
        tooltip.push(row);
        found.add(row.line);
        grown = true;
      }
    }
  }

  const halfWidth =
    Math.max(
      ...tooltip.map((row) => row.halfWidth + Math.abs(row.centre - axis)),
    ) +
    MARGIN.side * unit;
  const box = {
    left: axis - halfWidth,
    right: axis + halfWidth,
    top: Math.min(...tooltip.map((row) => row.top)) - MARGIN.above * unit,
    bottom: Math.max(...tooltip.map((row) => row.bottom)) + MARGIN.above * unit,
  };
  // Every row of the tooltip's centre line, however far from the rows found: the
  // read of a small window misses rows, and the area read again must hold the
  // name above the rows it did find.
  const onAxis = candidates.filter(
    (row) => Math.abs(row.centre - axis) <= CENTRE_TOLERANCE * unit,
  );
  const reach = {
    left: Math.min(...onAxis.map((row) => row.centre - row.halfWidth)),
    right: Math.max(...onAxis.map((row) => row.centre + row.halfWidth)),
    top: Math.min(...onAxis.map((row) => row.top)),
    bottom: Math.max(...onAxis.map((row) => row.bottom)),
  };
  return { box, unit, reach };
}

const EVERYWHERE: Box = {
  left: -Infinity,
  right: Infinity,
  top: -Infinity,
  bottom: Infinity,
};

/** The lines made of the words whose middle is inside the area, from the top. */
export function linesInside(words: OcrWord[], box = EVERYWHERE): string[] {
  const kept: Array<{ top: number; text: string }> = [];
  for (const line of byLine(words).values()) {
    const inside = line.filter((word) => {
      const centre = word.x + word.width / 2;
      const middle = word.y + word.height / 2;
      return (
        centre >= box.left &&
        centre <= box.right &&
        middle >= box.top &&
        middle <= box.bottom
      );
    });
    if (inside.length) {
      kept.push({
        top: Math.min(...inside.map((word) => word.y)),
        text: inside.map((word) => word.text).join(" "),
      });
    }
  }
  return kept.sort((a, b) => a.top - b.top).map((line) => line.text);
}

/** The lines of the item tooltip, or undefined when no tooltip stands out. */
export function findTooltipLines(words: OcrWord[]): string[] | undefined {
  const box = findTooltipBox(words);
  return box && linesInside(words, box);
}

/**
 * The lines of the item tooltip in an image of the game window, or all lines
 * when no tooltip stands out. `read` recognizes the words of an image with a
 * page segmentation mode.
 *
 * A small window is read twice: as it is, which is enough to find the tooltip,
 * then only the area around the tooltip, enlarged. That took less than half
 * the time of reading the whole window enlarged, and gave cleaner text.
 */
export function readTooltipLines(
  image: GrayscaleImage,
  read: (image: GrayscaleImage, pageMode: string) => OcrWord[],
): string[] {
  let words = read(image, PAGE.automatic);
  if (isSmallForOcr(image)) {
    const area = findTooltipArea(words);
    words = area
      ? read(enlargeImage(cropImage(image, area)), PAGE.block)
      : read(enlargeImage(image), PAGE.automatic);
  }
  return findTooltipLines(words) ?? linesInside(words);
}
