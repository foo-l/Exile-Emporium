import type { GrayscaleImage } from "./image";
import type { OcrWord } from "./tooltip";

// Light strokes on a dark ground: the text of a tooltip, and little else.
const STROKE = { dark: 60, reach: 3 };
// Strokes this close on a pixel row belong to one line of text.
const WORD_GAP = 14;
const LINE_HEIGHT = { min: 7, max: 40 };
// A line of text is wide, and its strokes fill a part of it, never all.
const MIN_ASPECT = 1.5;
const FILL = { min: 0.08, max: 0.6 };
const LETTER_ASPECT = 0.65;
const SURE = 96;

interface Part {
  parent: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  strokes: number;
}

/**
 * The places of the image that look like a line of text, as words without
 * their letters. `light` is the least brightness of a stroke. It takes a
 * hundredth of the time Tesseract needs to read it.
 */
export function findTextLines(
  { data, width, height }: GrayscaleImage,
  light: number,
): OcrWord[] {
  const parts: Part[] = [];
  const root = (at: number): number => {
    while (parts[at].parent !== at) {
      parts[at].parent = parts[parts[at].parent].parent;
      at = parts[at].parent;
    }
    return at;
  };
  const join = (from: number, to: number) => {
    const a = root(from);
    const b = root(to);
    if (a === b) return;
    const [A, B] = [parts[a], parts[b]];
    B.parent = a;
    A.left = Math.min(A.left, B.left);
    A.right = Math.max(A.right, B.right);
    A.top = Math.min(A.top, B.top);
    A.bottom = Math.max(A.bottom, B.bottom);
    A.strokes += B.strokes;
  };
  let above: Array<{ left: number; right: number; part: number }> = [];
  for (let y = 0; y < height; y++) {
    const row: typeof above = [];
    const start = y * width;
    let left = -1;
    let right = -1;
    let strokes = 0;
    const close = () => {
      if (strokes > 1) {
        const part = parts.length;
        parts.push({
          parent: part,
          left,
          right,
          top: y,
          bottom: y + 1,
          strokes,
        });
        row.push({ left, right, part });
      }
    };
    for (let x = STROKE.reach; x < width - STROKE.reach; x++) {
      const at = start + x;
      if (
        data[at] < light ||
        (data[at - STROKE.reach] > STROKE.dark &&
          data[at + STROKE.reach] > STROKE.dark)
      )
        continue;
      if (left < 0 || x - right > WORD_GAP) {
        if (left >= 0) close();
        left = x;
        strokes = 0;
      }
      right = x + 1;
      strokes++;
    }
    if (left >= 0) close();
    let from = 0;
    for (const run of row) {
      while (from < above.length && above[from].right <= run.left) from++;
      for (let i = from; i < above.length && above[i].left < run.right; i++)
        join(above[i].part, run.part);
    }
    above = row;
  }
  return parts.flatMap((part, index) => {
    if (part.parent !== index) return [];
    const w = part.right - part.left;
    const h = part.bottom - part.top;
    const fill = part.strokes / (w * h);
    if (
      h < LINE_HEIGHT.min ||
      h > LINE_HEIGHT.max ||
      w < MIN_ASPECT * h ||
      fill < FILL.min ||
      fill > FILL.max
    )
      return [];
    return [
      {
        text: "x".repeat(Math.max(1, Math.round(w / (LETTER_ASPECT * h)))),
        x: part.left,
        y: part.top,
        width: w,
        height: h,
        line: String(index),
        confidence: SURE,
      },
    ];
  });
}
