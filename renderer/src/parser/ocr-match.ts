// Characters that are a syllable or a word: a text has fewer of them.
const DENSE =
  /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
// Misread characters allowed in a folded text. A long text stays far from every other one.
const maxMisread = (key: string) =>
  (DENSE.test(key) ? [4, 10, 20, 30] : [7, 13, 27, 40]).filter(
    (from) => key.length >= from,
  ).length;
// Answers kept for texts already compared with the game data.
export const REMEMBERED_TEXTS = 16384;

let distanceRows = [new Uint16Array(64), new Uint16Array(64)];

/**
 * The edit distance of two texts, or undefined when it is above `max`. Only
 * the cells within `max` of the diagonal are computed: this runs for every
 * known text of a similar length.
 */
function editDistance(a: string, b: string, max: number): number | undefined {
  if (Math.abs(a.length - b.length) > max) return undefined;
  if (distanceRows[0].length <= b.length) {
    distanceRows = [
      new Uint16Array(b.length * 2),
      new Uint16Array(b.length * 2),
    ];
  }
  let [previous, row] = distanceRows;
  const far = max + 1;
  for (let j = 0; j <= Math.min(max, b.length); j += 1) previous[j] = j;
  if (max < b.length) previous[max + 1] = far;
  for (let i = 1; i <= a.length; i += 1) {
    const from = Math.max(1, i - max);
    const to = Math.min(b.length, i + max);
    row[from - 1] = from === 1 ? i : far;
    let least = row[from - 1];
    for (let j = from; j <= to; j += 1) {
      row[j] = Math.min(
        previous[j] + 1,
        row[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        far,
      );
      if (row[j] < least) least = row[j];
    }
    if (least > max) return undefined;
    if (to < b.length) row[to + 1] = far;
    [previous, row] = [row, previous];
  }
  return previous[b.length] <= max ? previous[b.length] : undefined;
}

// Scripts written without spaces between words, or, for Korean, with spaces that
// OCR puts anywhere: it separates their characters like words.
const UNSPACED = String.raw`[\p{Script=Thai}\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]`;
const FALSE_SPACE = new RegExp(`(?<=${UNSPACED})\\s+(?=${UNSPACED})`, "gu");
export const HAS_UNSPACED = new RegExp(UNSPACED, "u");

/** The text without the spaces OCR puts between the characters of a word. */
export const joinCharacters = (text: string) => text.replace(FALSE_SPACE, "");

/**
 * What two spellings of a text have in common, to compare a read with the game
 * data: its letters and digits, "#" for a value and "%". OCR adds and drops
 * spaces, marks and accents. No two modifiers or names of the data, in any
 * language, differ in those alone.
 */
export const fold = (text: string) =>
  text
    .replace(/ß/gi, "ss") // its upper case is "SS"
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}#%]/gu, "")
    .normalize("NFC"); // a Korean syllable is one character again

// Without spaces, so that "+ 57" and "+57" are the same number.
const numbersOf = (text: string) =>
  (text.replace(/\s/g, "").match(/[+-]?\d+(?:\.\d+)?/g) ?? []).join(" ");

/**
 * Whether the read holds the text as it is: the same letters, and no number
 * changed or left out. Other marks around the text do not count.
 */
export const isAsRead = (read: string, text: string): boolean =>
  fold(read).includes(fold(text)) && numbersOf(read) === numbersOf(text);

const count = (text: string, char: string) => text.split(char).length - 1;

interface Known {
  key: string;
  text: string;
  values: number;
}
const knownByLength = new WeakMap<Map<string, string>, Map<number, Known[]>>();
const nearestKnown = new WeakMap<
  Map<string, string>,
  Map<string, string | undefined>
>();

// Only texts of nearly the same length can be a misreading of each other.
function byLength(known: Map<string, string>): Map<number, Known[]> {
  let lengths = knownByLength.get(known);
  if (!lengths) {
    lengths = new Map();
    for (const [key, text] of known) {
      const entry = { key, text, values: count(key, "#") };
      const sameLength = lengths.get(key.length);
      if (sameLength) sameLength.push(entry);
      else lengths.set(key.length, [entry]);
    }
    knownByLength.set(known, lengths);
  }
  return lengths;
}

/**
 * The known text that `key` is a misreading of: the one nearest to it within
 * the misread characters allowed for its length and `extra` more, when no other
 * is as near. A value is never taken for a letter, so both have the same number
 * of "#".
 */
export function nearest(
  key: string,
  known: Map<string, string>,
  extra = 0,
): string | undefined {
  const misread = maxMisread(key) + extra;
  if (!misread) return undefined;
  let cache = nearestKnown.get(known);
  if (!cache) nearestKnown.set(known, (cache = new Map()));
  if (cache.has(key)) return cache.get(key);
  if (cache.size >= REMEMBERED_TEXTS) cache.clear();

  const lengths = byLength(known);
  const values = count(key, "#");
  let best: { text: string; distance: number } | undefined;
  let tie = false;
  let max = misread;
  for (let length = key.length - misread; length <= key.length + misread;) {
    for (const candidate of lengths.get(length++) ?? []) {
      if (candidate.values !== values) continue;
      const distance = editDistance(key, candidate.key, max);
      if (distance === undefined) continue;
      if (best && distance === best.distance) {
        tie ||= candidate.text !== best.text;
      } else {
        best = { text: candidate.text, distance };
        tie = false;
        max = distance;
      }
    }
  }
  const found = tie ? undefined : best?.text;
  cache.set(key, found);
  return found;
}

/**
 * The known texts most like `key`, nearest first, by the distance `nearest`
 * uses and with the same number of "#". A text with half of its characters
 * different is not like it.
 */
export function closest(key: string, known: Map<string, string>): string[] {
  const max = Math.floor(key.length / 2);
  const values = count(key, "#");
  const found: Array<{ text: string; distance: number }> = [];
  for (const [length, candidates] of byLength(known)) {
    if (Math.abs(length - key.length) > max) continue;
    for (const candidate of candidates) {
      if (candidate.values !== values) continue;
      const distance = editDistance(key, candidate.key, max);
      if (distance !== undefined)
        found.push({ text: candidate.text, distance });
    }
  }
  return found.sort((a, b) => a.distance - b.distance).map(({ text }) => text);
}
