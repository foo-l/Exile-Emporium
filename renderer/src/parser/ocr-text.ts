import {
  CLIENT_STRINGS as _$,
  ITEM_BY_REF,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
  STATS_ITERATOR,
  UNIQUE_NS_NAMES,
} from "@/assets/data";
import { ACCESSORY, ARMOUR, ItemCategory, WEAPON } from "./meta";
import { ItemRarity } from "./ParsedItem";
import { ModifierType } from "./modifiers";
import { isModifierOfAnyItem, linesToStatStrings } from "./stat-translations";

const SECTION_SEPARATOR = "--------";
// parseNamePlate only checks that the line exists, the value is not used.
const ITEM_CLASS_PLACEHOLDER = "OCR";
// "Physical Damage: 36-61", "Stack Size: 3/20"
const PROPERTY_LINE = /^[^:]+: \S/;
// A tooltip is shorter than this; the rest of the screen is not scanned.
const MAX_TOOLTIP_LINES = 40;
// Unrecognized lines in a row that end the tooltip. Flasks and charms have
// several property lines without a colon, modifiers rarely miss twice.
const MAX_UNRECOGNIZED_RUN = { properties: 6, modifiers: 3 };
// A misread last modifier looks like the text below the tooltip, so this many
// unrecognized lines are kept after the last recognized one.
const KEPT_TRAILING_LINES = 2;
// Every other category is copied by the game without a rarity.
const HAS_RARITY = new Set<ItemCategory>([
  ...WEAPON,
  ...ARMOUR,
  ...ACCESSORY,
  ItemCategory.Quiver,
  ItemCategory.Flask,
  ItemCategory.Charm,
  ItemCategory.Jewel,
  ItemCategory.Map,
  ItemCategory.Tablet,
  ItemCategory.Relic,
]);
// A number or its placeholder in a modifier, with its sign and the roll range
// the game can draw after it, "81(60-100)%": the parser reads the range.
const NUMBER = String.raw`[+-]?\d+(?:\.\d+)?`;
const STAT_VALUE = new RegExp(
  String.raw`([+-]?#|${NUMBER}(?:\(${NUMBER}-${NUMBER}\))?)`,
);
// A plus sign read as a hash: "#17 to maximum Life".
const HASH_AS_PLUS = /(^|\s)#(?=\d)/g;
// A roll range read as two words: "133(108- 155)".
const SPLIT_RANGE = new RegExp(
  String.raw`\((${NUMBER})\s*-\s*(${NUMBER})\)`,
  "g",
);
// A value below zero with a range above it: the plus sign was read as a minus,
// unless the game writes the modifier itself with a minus.
const MINUS_AS_PLUS = /^-(?=\d+(?:\.\d+)?\(\d)/;
const LITERAL_MINUS = "-#";
// What stands between a modifier and "Unscalable Value".
const DASHES = /^[\s—–-]+|[\s—–-]+$/g;
// Marks of the background that OCR reads beside a line have no word in them.
// Korean, Chinese and Japanese words are often two characters long.
const HAS_WORD =
  /\p{L}{3}|[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2}/u;
// Marks tried as not part of a modifier, on each side of its line.
const MAX_STRIPPED_WORDS = 3;
// The most lines one modifier takes in a tooltip.
const MAX_STAT_LINES = 4;
// A single word of a line can be the name of a unique by chance.
const MIN_NAME_WORDS = 2;
// Misread characters allowed when a text is compared with the game data.
// A long text stays far from every other one.
const maxMisread = (length: number) =>
  [8, 16, 32, 48].filter((from) => length >= from).length;
// Answers kept for texts already compared with the game data.
const REMEMBERED_TEXTS = 16384;
// Letters that OCR reads as digits inside a word.
const DIGIT_AS_LETTER: Record<string, string> = {
  0: "o",
  1: "i",
  5: "s",
  8: "b",
};
const STAT_TYPES = [
  ModifierType.Explicit,
  ModifierType.Implicit,
  ModifierType.Sanctum,
];

export interface OcrItemDraft {
  /** Header and tooltip lines of the item, one modifier per line. */
  text: string;
  /** Undefined for items without a rarity, such as currency. */
  rarity?: ItemRarity;
}

interface Header {
  start: number;
  lines: string[];
  rarity?: ItemRarity;
  /** The base type was not read; it is known from the name of the unique. */
  withoutBaseLine?: true;
}

interface BodyLine {
  text: string;
  section: "properties" | "own" | "modifiers" | "ignored";
  recognized: boolean;
}

/**
 * Finds the item tooltip in text recognized from a screenshot of the whole
 * game window, where it is surrounded by unrelated interface text.
 */
export function findItemInOcrText(ocrText: string): OcrItemDraft | undefined {
  const lines = toLines(ocrText).filter((line) => HAS_WORD.test(line));
  // a name with misread letters counts only when no name was read exactly
  const best =
    bestCandidate(lines, (name, names) => names.get(name)) ??
    bestCandidate(lines, nearest);
  if (!best) return undefined;

  return {
    text: [...best.header.lines, ...best.body.map((line) => line.text)].join(
      "\n",
    ),
    rarity: best.header.rarity,
  };
}

type NameLookup = (
  name: string,
  names: Map<string, string>,
) => string | undefined;

function bestCandidate(lines: string[], lookup: NameLookup) {
  let best:
    { header: Header; body: BodyLine[]; recognized: number } | undefined;
  for (const header of findHeaders(lines, lookup)) {
    const bodyStart =
      header.start + (header.withoutBaseLine ? 1 : header.lines.length);
    const body = classifyBody(
      lines.slice(bodyStart, bodyStart + MAX_TOOLTIP_LINES),
    );
    let end = 0;
    let recognized = 0;
    for (let i = 0; i < body.length; i += 1) {
      if (body[i].recognized) {
        end = i + 1;
        recognized += 1;
      } else if (i - end + 1 >= MAX_UNRECOGNIZED_RUN[phaseOf(body[i])]) {
        break;
      }
    }
    // a base type inside a longer line, or a unique's name alone, is only an
    // item if a tooltip follows
    if (
      !recognized &&
      (header.rarity === ItemRarity.Magic || header.withoutBaseLine)
    ) {
      continue;
    }
    // an item name can also appear in chat or a stash tab: the candidate
    // followed by the most tooltip lines is the one under the cursor, and
    // of two above the same lines the nearer one
    if (
      !best ||
      recognized > best.recognized ||
      (recognized === best.recognized &&
        header.rarity !== ItemRarity.Magic &&
        header.start > best.header.start)
    ) {
      const kept = recognized ? end + KEPT_TRAILING_LINES : 0;
      best = { header, body: body.slice(0, kept), recognized };
    }
  }
  return best;
}

/**
 * Builds the text the game would have copied for an item from its on-screen
 * tooltip: the name comes first, followed by the base type for rare and
 * unique items.
 */
export function createClipboardFromOcr(
  itemText: string,
  rarity: ItemRarity | undefined,
): string | undefined {
  let lines = toLines(itemText);
  const headerLength =
    rarity === ItemRarity.Rare || rarity === ItemRarity.Unique ? 2 : 1;
  if (headerLength === 1 && lines.length > 1) {
    // a line of other text above a normal item was taken for a rare name
    const bases = nameIndex(ITEM_NS_NAMES);
    const base = bases.get(nameKey(lines[1]));
    if (
      base &&
      !bases.has(nameKey(lines[0])) &&
      !isClassLine(base, lines[0], bases)
    ) {
      lines = [base, ...lines.slice(2)];
    }
  }
  if (lines.length < headerLength) return undefined;

  const rarityText = {
    [ItemRarity.Normal]: _$.RARITY_NORMAL,
    [ItemRarity.Magic]: _$.RARITY_MAGIC,
    [ItemRarity.Rare]: _$.RARITY_RARE,
    [ItemRarity.Unique]: _$.RARITY_UNIQUE,
  };
  const body = classifyBody(lines.slice(headerLength));
  const lastStat = body
    .map((line) => line.section === "modifiers" && line.recognized)
    .lastIndexOf(true);
  const textOf = (section: BodyLine["section"]) =>
    body.filter((line) => line.section === section).map((line) => line.text);

  return [
    [
      `${_$.ITEM_CLASS}${ITEM_CLASS_PLACEHOLDER}`,
      `${_$.RARITY}${rarity ? rarityText[rarity] : _$.RARITY_CURRENCY}`,
      ...lines.slice(0, headerLength),
    ],
    textOf("properties"),
    ...textOf("own").map((line) => [line]),
    // below the last stat come the grey help text of the tooltip and other
    // text of the screen: as modifiers they would become filter rows
    body
      .filter((line, i) => line.section === "modifiers" && i <= lastStat)
      .map((line) => line.text),
  ]
    .filter((section) => section.length)
    .map((section) => section.join("\n"))
    .join(`\n${SECTION_SEPARATOR}\n`);
}

function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line.trim().replace(HASH_AS_PLUS, "$1+").replace(SPLIT_RANGE, "($1-$2)"),
    )
    .filter(Boolean);
}

const nameIndexes = new WeakMap<() => Iterable<string>, Map<string, string>>();

const wordKey = (word: string) =>
  word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** A name in lower case, without the marks OCR sticks to the ends of words. */
const nameKey = (text: string) =>
  text
    .replace(/[‘’`´]/g, "'")
    .replace(/ß/gi, "ss") // its upper case is "SS"
    .split(" ")
    .map(wordKey)
    .filter(Boolean)
    .join(" ");

// The tooltip header is drawn in small caps, which OCR reads as upper case.
// Each name list scans the item data, so its index is built once per list;
// loading another language replaces the list functions and so the indexes.
function nameIndex(names: () => Iterable<string>): Map<string, string> {
  let index = nameIndexes.get(names);
  if (!index) {
    index = new Map();
    for (const name of names()) index.set(nameKey(name), name);
    nameIndexes.set(names, index);
  }
  return index;
}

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
 * `misread` characters, when no other is as near. A value is never taken for
 * a letter, so both have the same number of "#".
 */
function nearest(
  key: string,
  known: Map<string, string>,
  misread = maxMisread(key.length),
): string | undefined {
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

/** The line with the digits inside its words read as letters: "T0", "RAT1NG". */
const digitsAsLetters = (line: string) =>
  line
    .split(" ")
    .map((word) =>
      /\p{L}/u.test(word)
        ? word.replace(/[0158]/g, (digit) => DIGIT_AS_LETTER[digit])
        : word,
    )
    .join(" ");

/** The name of a unique item that stands among other words of a line. */
function uniqueAmongWords(
  line: string,
  uniques: Map<string, string>,
): string | undefined {
  const words = nameKey(line).split(" ");
  for (let length = words.length - 1; length >= MIN_NAME_WORDS; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const name = uniques.get(words.slice(start, start + length).join(" "));
      if (name) return name;
    }
  }
  return undefined;
}

/** The base types of a unique item, as the names of the loaded language. */
function basesOfUnique(name: string): string[] {
  return (ITEM_BY_TRANSLATED("UNIQUE", name) ?? []).flatMap((item) => {
    const base = item.unique && ITEM_BY_REF("ITEM", item.unique.base);
    return base ? [base[0].name] : [];
  });
}

/**
 * Whether the line is the class of the item, drawn under its name. "Ring" is
 * a base type too, and stands under every "Sapphire Ring".
 */
function isClassLine(
  base: string,
  previous: string,
  bases: Map<string, string>,
): boolean {
  const key = nameKey(base);
  const above = nameKey(withoutMarks(previous));
  if (above === key) return true;
  const isLonger = (name: string | undefined) =>
    name !== undefined && nameKey(name).endsWith(` ${key}`);
  if (isLonger(nearest(above, bases))) return true;
  const words = above.split(" ");
  // a magic item has its base type between other words
  return words.some((_, start) =>
    words.some((_, end) =>
      isLonger(bases.get(words.slice(start, end + 1).join(" "))),
    ),
  );
}

/** Whether the only words around the base type say "Superior" or "Exceptional". */
const isQualityName = (name: string, base: string) =>
  [_$.ITEM_SUPERIOR, _$.ITEM_EXCEPTIONAL].some((pattern) => {
    const match = new RegExp(pattern.source, "i").exec(name);
    return match != null && nameKey(match[1]) === nameKey(base);
  });

function* findHeaders(lines: string[], lookup: NameLookup): Generator<Header> {
  const bases = nameIndex(ITEM_NS_NAMES);
  const uniques = nameIndex(UNIQUE_NS_NAMES);
  const hasRarity = (base: string) => {
    const category = ITEM_BY_TRANSLATED("ITEM", base)?.[0].craftable?.category;
    return category != null && HAS_RARITY.has(category);
  };

  for (const [i, line] of lines.entries()) {
    const base =
      bases.get(nameKey(line)) ?? lookup(nameKey(withoutMarks(line)), bases);
    if (!base) continue;
    if (!hasRarity(base)) {
      yield { start: i, lines: [base] };
      continue;
    }
    const nameLine = lines[i - 1] as string | undefined;
    if (nameLine && isClassLine(base, nameLine, bases)) continue;
    const name = nameLine && (withoutMarks(nameLine) || nameLine);
    const exact =
      nameLine &&
      (uniques.get(nameKey(nameLine)) ?? uniques.get(nameKey(name!)));
    const misread = name ? nearest(nameKey(name), uniques) : undefined;
    const ownBases = basesOfUnique(exact || misread || "");
    const ownBase = ownBases.includes(base) ? base : ownBases[0];
    // the base type below it confirms a name with misread letters; below an
    // exact name, another base type is the one that was misread
    if (exact || (misread && ownBase === base)) {
      yield {
        start: i - 1,
        lines: [exact || misread!, ownBase ?? base],
        rarity: ItemRarity.Unique,
      };
    } else if (name) {
      // shortcut: a normal item under unrelated text reads as rare,
      // the rarity stays editable in the review step.
      yield { start: i - 1, lines: [name, base], rarity: ItemRarity.Rare };
    } else {
      yield { start: i, lines: [base], rarity: ItemRarity.Normal };
    }
  }

  // a unique whose base type was not read, or not well enough
  for (const [i, line] of lines.entries()) {
    const unique =
      lookup(nameKey(withoutMarks(line)), uniques) ??
      uniqueAmongWords(line, uniques);
    if (!unique) continue;
    for (const base of basesOfUnique(unique)) {
      yield {
        start: i,
        lines: [unique, base],
        rarity: ItemRarity.Unique,
        withoutBaseLine: true,
      };
    }
  }

  // magic items: "<prefix> <base type> <suffix>" on one line
  // shortcut: needs spaces between words, so not Japanese or Chinese names.
  for (const [i, line] of lines.entries()) {
    const words = line.split(" ");
    const keys = words.map(wordKey);
    for (let length = words.length - 1; length > 0; length -= 1) {
      for (let start = 0; start + length <= words.length; start += 1) {
        const base = lookup(
          keys
            .slice(start, start + length)
            .filter(Boolean)
            .join(" "),
          bases,
        );
        if (!base || !hasRarity(base)) continue;
        const name = [
          ...words.slice(0, start),
          base,
          ...words.slice(start + length),
        ].join(" ");
        yield isQualityName(name, base)
          ? { start: i, lines: [base], rarity: ItemRarity.Normal }
          : { start: i, lines: [name], rarity: ItemRarity.Magic };
      }
    }
  }
}

function phaseOf(line: BodyLine): "properties" | "modifiers" {
  return line.section === "properties" ? "properties" : "modifiers";
}

function isOwnSection(line: string): boolean {
  return (
    _$.REQUIRES_LINE.test(line) ||
    line.startsWith(_$.ITEM_LEVEL) ||
    line.startsWith(_$.GRANTS_SKILL) ||
    line === _$.CORRUPTED ||
    line === _$.DOUBLE_CORRUPTED ||
    line === _$.MIRRORED ||
    line === _$.SANCTIFIED ||
    _$.UNIDENTIFIED.test(line)
  );
}

function isStat(line: string): boolean {
  const stat = linesToStatStrings([line]).next();
  return !stat.done && isModifierOfAnyItem(stat.value.string, STAT_TYPES);
}

/** The words of a line without the marks before its first and after its last word. */
function withoutMarks(line: string): string {
  const words = line.split(" ");
  const isWord = (word: string) => HAS_WORD.test(word);
  return words
    .slice(words.findIndex(isWord), words.findLastIndex(isWord) + 1)
    .join(" ");
}

const titleCase = (text: string) =>
  text.toLowerCase().replace(/\p{L}+/gu, (word) => {
    return word[0].toUpperCase() + word.slice(1);
  });

const labelIndexes = new WeakMap<
  object,
  { prefixes: Map<string, string>; markers: Map<string, string> }
>();

// Property names and markers as the game copies them, by their lower case.
// Loading another language replaces the client strings, and so the index.
function knownLabels() {
  let index = labelIndexes.get(_$);
  if (!index) {
    const byLowerCase = (texts: string[]) =>
      new Map(texts.map((text) => [text.toLowerCase(), text]));
    index = {
      prefixes: byLowerCase(
        Object.values(_$).filter(
          (value): value is string =>
            typeof value === "string" && value.endsWith(": "),
        ),
      ),
      markers: byLowerCase([
        _$.CORRUPTED,
        _$.DOUBLE_CORRUPTED,
        _$.MIRRORED,
        _$.SANCTIFIED,
      ]),
    };
    labelIndexes.set(_$, index);
  }
  return index;
}

/** The line with its misread property name replaced by the known one. */
function withKnownLabel(line: string): string | undefined {
  const at = line.indexOf(":");
  if (at === -1) return undefined;
  const { prefixes } = knownLabels();
  const words = withoutMarks(line.slice(0, at)).toLowerCase().split(" ");
  // the name is the last words before the colon; marks may stand before it
  for (let start = 0; start < words.length; start += 1) {
    const name = `${words.slice(start).join(" ")}: `;
    // property names are few and end with a colon: one more misreading is safe
    const misread = maxMisread(name.length) + 1;
    const label =
      prefixes.get(digitsAsLetters(name)) ??
      nearest(name, prefixes, misread) ??
      nearest(digitsAsLetters(name), prefixes, misread);
    if (label) return label + line.slice(at + 1).trim();
  }
  return undefined;
}

/**
 * The game draws tooltips in small caps, which OCR reads as upper case, while
 * the parser compares with the text the game copies. Returns the line as the
 * game would copy it when it is a known marker, property or modifier, without
 * the marks around it; other lines are returned unchanged.
 */
function restoreCase(line: string, marks = true): string {
  // every candidate item name classifies the lines below it again
  const index = statCaseIndex();
  let cache = restoredLines.get(index);
  if (!cache) restoredLines.set(index, (cache = new Map()));
  const key = `${marks}\n${line}`;
  let restored = cache.get(key);
  if (restored === undefined) {
    if (cache.size >= REMEMBERED_TEXTS) cache.clear();
    cache.set(key, (restored = restoreLineCase(line, marks)));
  }
  return restored;
}

// Keyed by the modifier index, which a language change replaces.
const restoredLines = new WeakMap<object, Map<string, string>>();

function restoreLineCase(line: string, marks: boolean): string {
  const lower = line.toLowerCase();
  const unscalable = lower.indexOf(
    _$.UNSCALABLE_VALUE.replace(DASHES, "").toLowerCase(),
  );
  if (unscalable > 0) {
    const stat = restoreLineCase(
      line.slice(0, unscalable).replace(DASHES, ""),
      marks,
    );
    return isStat(stat) ? stat + _$.UNSCALABLE_VALUE : line;
  }
  const { prefixes, markers } = knownLabels();
  const marker = markers.get(lower) ?? nearest(nameKey(line), markers);
  if (marker) return marker;

  let prefix: { text: string; at: number } | undefined;
  for (const [key, text] of prefixes) {
    const at = lower.indexOf(key);
    if (at === -1) continue;
    if (
      !prefix ||
      at < prefix.at ||
      (at === prefix.at && text.length > prefix.text.length)
    ) {
      prefix = { text, at };
    }
  }
  if (prefix) {
    const value = line.slice(prefix.at + prefix.text.length);
    if (prefix.text === _$.REQUIRES) {
      const copied = prefix.text + titleCase(value);
      return _$.REQUIRES_LINE.test(copied) ? copied : prefix.text + value;
    }
    // marks after the value: no letter or digit, or one or two letters
    const words = value.split(" ");
    while (
      words.length > 1 &&
      !/\d/.test(words.at(-1)!) &&
      !HAS_WORD.test(words.at(-1)!)
    )
      words.pop();
    return prefix.text + words.join(" ");
  }

  const labelled = withKnownLabel(line);
  if (labelled) return restoreCase(labelled, marks);

  if (_$.UNIDENTIFIED.test(titleCase(line))) return titleCase(line);

  // as read first; then with the misreadings the modifier data can correct
  const index = statCaseIndex();
  const plain = plainStatIndex();
  const asLetters = digitsAsLetters(line);
  const exact = (key: string) => index.get(key) ?? plain.get(plainKey(key));
  const misread = (key: string) =>
    nearest(plainKey(key), plain, maxMisread(key.length));
  return (
    restoreStatCase(line, marks, exact) ??
    restoreStatCase(asLetters, marks, exact) ??
    restoreStatCase(line, marks, misread) ??
    restoreStatCase(asLetters, marks, misread) ??
    line
  );
}

const statCaseIndexes = new WeakMap<object, Map<string, string>>();

const statKey = (text: string) =>
  text
    .toLowerCase()
    .split(STAT_VALUE)
    .map((part, i) => (i % 2 ? "#" : part))
    .join("");

// Modifier texts by their lower case with every value as "#". Loading another
// language replaces STATS_ITERATOR, and with it the index.
function statCaseIndex(): Map<string, string> {
  let index = statCaseIndexes.get(STATS_ITERATOR);
  if (!index) {
    index = new Map();
    for (const entry of STATS_ITERATOR('"matchers"')) {
      const stats = "stats" in entry ? entry.stats : [entry];
      for (const stat of stats) {
        for (const matcher of stat.matchers) {
          // two lines of one modifier are joined with a space to look them up
          const key = statKey(matcher.string.replace(/\s*\n\s*/g, " "));
          const known = index.get(key);
          if (
            !known ||
            (!matcher.string.includes("\n") && !known.includes(LITERAL_MINUS))
          ) {
            index.set(key, matcher.string);
          }
        }
      }
    }
    statCaseIndexes.set(STATS_ITERATOR, index);
  }
  return index;
}

/** A modifier key without the marks in it: OCR adds and drops them. */
const plainKey = (key: string) =>
  key
    .replace(/[^\p{L}\p{M}\p{N}\s#%]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const plainStatIndexes = new WeakMap<object, Map<string, string>>();

function plainStatIndex(): Map<string, string> {
  const index = statCaseIndex();
  let plain = plainStatIndexes.get(index);
  if (!plain) {
    plain = new Map();
    for (const [key, text] of index) {
      const short = plainKey(key);
      if (!plain.has(short)) plain.set(short, text);
    }
    plainStatIndexes.set(index, plain);
  }
  return plain;
}

/**
 * A modifier line as the game copies it, with the values of the line. With
 * `marks`, up to MAX_STRIPPED_WORDS marks on each side are left out.
 * `lookup` finds the modifier text for the line's text with "#" for values.
 */
function restoreStatCase(
  line: string,
  marks: boolean,
  lookup: (key: string) => string | undefined,
): string | undefined {
  const words = line.split(" ");
  const isMark = (word: string) => !HAS_WORD.test(word);
  const limit = (count: number) =>
    marks
      ? Math.min(count === -1 ? words.length : count, MAX_STRIPPED_WORDS)
      : 0;
  const maxBefore = limit(words.findIndex((word) => !isMark(word)));
  const maxAfter = limit(
    [...words].reverse().findIndex((word) => !isMark(word)),
  );
  // fewest words left out first: the values of a modifier are marks too
  for (let stripped = 0; stripped <= maxBefore + maxAfter; stripped += 1) {
    for (let before = 0; before <= Math.min(stripped, maxBefore); before += 1) {
      const after = stripped - before;
      if (after > maxAfter) continue;
      const text = words.slice(before, words.length - after).join(" ");
      const copied = lookup(statKey(text));
      if (!copied) continue;
      const values = text.split(STAT_VALUE).filter((_, i) => i % 2);
      return copied
        .split(STAT_VALUE)
        .map((part, i) => {
          if (i % 2 === 0) return part;
          const value = values[(i - 1) / 2];
          return part === LITERAL_MINUS
            ? value
            : value.replace(MINUS_AS_PLUS, "+");
        })
        .join("");
    }
  }
  return undefined;
}

/**
 * The modifier that starts on line `start` and continues on the next ones: the
 * tooltip wrapped it, or it has several lines in the game data. The longest
 * comes first, because a shorter modifier can start with the same words.
 */
function joinedStat(
  lines: string[],
  start: number,
): { text: string; length: number } | undefined {
  const continued = lines
    .slice(start + 1, start + MAX_STAT_LINES)
    .map((line) => restoreCase(line))
    .findIndex((line) => isOwnSection(line) || isStat(line));
  const longest = continued === -1 ? MAX_STAT_LINES : continued + 1;
  for (
    let length = Math.min(longest, lines.length - start);
    length > 1;
    length -= 1
  ) {
    const joined = lines.slice(start, start + length).join(" ");
    const text = restoreCase(joined, false);
    if (isStat(text)) return { text, length };
  }
  return undefined;
}

function classifyBody(lines: string[]): BodyLine[] {
  const body: BodyLine[] = [];
  // properties come first; the item type line above them has no known form
  let inProperties = true;
  for (let i = 0; i < lines.length; i += 1) {
    const text = restoreCase(lines[i]);
    if (isOwnSection(text)) {
      inProperties = false;
      body.push({ text, section: "own", recognized: true });
      continue;
    }
    if (text.startsWith(_$.REQUIRES)) {
      // misread requirements would stop the parser; keep them out of its way
      body.push({ text, section: "ignored", recognized: false });
      continue;
    }
    const joined = joinedStat(lines, i);
    if (joined) {
      inProperties = false;
      body.push({
        text: joined.text,
        section: "modifiers",
        recognized: true,
      });
      i += joined.length - 1;
    } else if (isStat(text)) {
      inProperties = false;
      body.push({ text, section: "modifiers", recognized: true });
    } else if (inProperties) {
      const recognized = PROPERTY_LINE.test(text);
      body.push({ text, section: "properties", recognized });
    } else {
      body.push({ text, section: "modifiers", recognized: false });
    }
  }
  return body;
}
