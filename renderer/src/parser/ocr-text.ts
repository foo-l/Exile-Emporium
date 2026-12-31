import {
  CLIENT_STRINGS as _$,
  GEM_NS_NAMES,
  ITEM_BY_REF,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
  STATS_ITERATOR,
  UNIQUE_NS_NAMES,
} from "@/assets/data";
import { ACCESSORY, ARMOUR, ItemCategory, WEAPON } from "./meta";
import {
  closest,
  fold,
  HAS_UNSPACED,
  isAsRead,
  joinCharacters,
  nearest,
  REMEMBERED_TEXTS,
} from "./ocr-match";
import { ItemRarity } from "./ParsedItem";
import { ModifierType } from "./modifiers";
import { isModifierOfAnyItem, linesToStatStrings } from "./stat-translations";

const SECTION_SEPARATOR = "--------";
// parseNamePlate only checks that the line exists, the value is not used.
export const ITEM_CLASS_PLACEHOLDER = "OCR";
// "Physical Damage: 36-61", "Stack Size: 3/20"
// A chat line looks the same, but starts with the mark of its channel.
const PROPERTY_LINE = /^[^:$#@%&][^:]*: \S/;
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
// A plus sign apart from its number: "+ 57 to maximum Life".
const SPLIT_PLUS = /(^|\s)\+\s+(?=\d)/g;
// A number with letters read for its digits: "1S%", "+lO4(9O-1l0)". No text of
// the game has such a word. It needs two digits or a mark of a value, because
// "1S" alone is also the word "is".
const MISREAD_NUMBER =
  /(?<!\S)(?=\S*\d)(?=\S*(?:\d\S*\d|[%+(]))[\dOolISB.+\-()%]+(?!\S)/g;
// A word that is a number only if the modifier has one there: "9 to 1S".
const MISREAD_DIGITS = /(?<!\S)(?=\S*\d)[\dOolISB]+(?!\S)/g;
// The percent sign after a value: "+3196" or "+319e" for "+31%", and with its
// first ring read as a degree sign: "66\u00b060", "17\u00b0s", "15\u00b0".
const MISREAD_PERCENT = /(?<=[\d)])(?:9[6eos]|\u00b0[6o0s]?[0o]?)(?!\d)/g;
// The same read as digits only, when the modifier has a percent sign and the
// line has none: "+3196 to Fire Resistance". One digit more, as in "+340", can
// also be a value whose sign is missing, so it stays.
const PERCENT_AS_DIGITS = /(?<=^[+-]?\d{2,})9\d$/;
// Its first ring read as a degree sign, which the game never writes: "24°o",
// "71°96".
const DEGREE_AS_PERCENT = /(?<=[\d)])\s?°[^\s(]{0,2}(?=\s|$)/g;
// The word "to" after a value, read as a number: "+248 10 Stun Threshold".
const TO_AS_NUMBER = /(?<=\d.*\s)1[09](?=\s)/g;
// The same word stuck to a value: "1T0 70", "12 T070".
const GLUED_TO = /(?<=\d)\s*T[0O]\s*(?=\d)/gi;
// Its letters, for the modifier data to correct. In a language without the
// word, no modifier is near them.
const MISREAD_TO = "io";
// A digit read as a currency sign: the rest of the number is not its value.
const DIGIT_AS_CURRENCY = /[$¥][\d.]|\d[$¥]/;
const LETTER_AS_DIGIT: Record<string, string> = {
  O: "0",
  o: "0",
  l: "1",
  I: "1",
  S: "5",
  B: "8",
};
// A roll range read as two words, or with its dash lost: "133(108- 155)",
// "26(24 31)", "43(27.52)".
const SPLIT_RANGE = new RegExp(
  String.raw`\((${NUMBER})(?:\s*-\s*|\s+)(${NUMBER})\)|(?<=\d)\((\d+)\.(\d+)\)`,
  "g",
);
// A value below zero with a range above it: the plus sign was read as a minus,
// unless the game writes the modifier itself with a minus.
const MINUS_AS_PLUS = /^-(?=\d+(?:\.\d+)?\(\d)/;
const LITERAL_MINUS = "-#";
// A heading of the text the user reviews, "[Modifiers]" (ocr-review.ts).
const HEADING = /^\[[^\]]*\]$/;
// What stands between a modifier and "Unscalable Value".
const DASHES = /^[\s—–-]+|[\s—–-]+$/g;
// Marks of the background that OCR reads beside a line have no word in them.
// Korean, Chinese and Japanese words are often two characters long.
const HAS_WORD =
  /\p{L}{3}|\p{Script=Thai}{3}|[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{2}/u;
// Marks tried as not part of a modifier, on each side of its line.
const MAX_STRIPPED_WORDS = 3;
// The most lines one modifier takes in a tooltip.
const MAX_STAT_LINES = 4;
// Modifiers offered in the place of a line.
const MAX_SUGGESTIONS = 5;
// A single word of a line can be the name of a unique by chance.
const MIN_NAME_WORDS = 2;
// Property names end with a colon, which Japanese draws wide.
const LABEL_END = /: $|：$/;
// The value of a property whose colon was read as another mark, or not at all:
// "Physical Damage. 135-317". With a sign it is the value of a modifier.
const VALUE_WITHOUT_COLON = / (?=\d[\d.,%/-]*$)/;
// The decimal point of a property read as a comma: "1,20", "8,00%". Three
// digits follow a comma between thousands, and a range one between two values.
const COMMA_AS_POINT = /^(\d+),(?=\d{2}(?![\d-]))/;
// The number of an asking price, "4x Divine Orb": no item name starts with it.
const PRICE_COUNT = /^(?:\d[\dOolISB]*|[\dOolISBs]{2,})[xX](?!\p{L})/u;
// A property name of a few characters has others that differ in one of them.
const MIN_MISREAD_LABEL = 4;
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
  /** The lines of the text that were read differently, with what was read. */
  misread: ReadonlyMap<string, string>;
}

/** A line of a text, before and after the corrections that need no game data. */
export interface SourceLine {
  text: string;
  read: string;
  /** Its place among all lines of the text. */
  at: number;
}

interface Header {
  start: number;
  lines: string[];
  rarity?: ItemRarity;
  /** The base type was not read; it is known from the name of the unique. */
  withoutBaseLine?: true;
}

export interface BodyLine {
  text: string;
  section: "properties" | "own" | "modifiers" | "ignored";
  recognized: boolean;
  /** The first of the lines it was read from, and their number. */
  start: number;
  length: number;
}

/**
 * Finds the item tooltip in text recognized from a screenshot of the whole
 * game window, where it is surrounded by unrelated interface text. With
 * `whole`, for a text the user typed, every line below the name is kept.
 */
export function findItemInOcrText(
  ocrText: string,
  { whole = false } = {},
): OcrItemDraft | undefined {
  // "힘 +149", the strength modifier in Korean, has no word of two characters
  const source = toLines(ocrText).filter(
    ({ text }) =>
      whole || HAS_WORD.test(text) || statCaseIndex().has(statKey(text)),
  );
  const lines = source.map((line) => line.text);
  // a name with misread letters counts only when no name was read exactly, and
  // a gem without a level last: an item can name one, as the skill it grants
  const best =
    bestCandidate(lines, (name, names) => names.get(name), whole) ??
    bestCandidate(lines, nearest, whole, findGemsWithLevel) ??
    bestCandidate(lines, nearest, whole) ??
    bestCandidate(lines, nearest, whole, findGems);
  if (!best) return undefined;

  const { header, body, bodyStart } = best;
  const readFrom = [
    ...header.lines
      .slice(0, bodyStart - header.start)
      .map((text, i) => ({ text, start: header.start + i, length: 1 })),
    ...body.map((line) => ({ ...line, start: bodyStart + line.start })),
  ].map(({ text, start, length }): [string, string] => [
    text,
    readText(source.slice(start, start + length)),
  ]);
  return {
    text: [...header.lines, ...body.map((line) => line.text)].join("\n"),
    rarity: header.rarity,
    misread: new Map(readFrom.filter(([text, read]) => !isAsRead(read, text))),
  };
}

type NameLookup = (
  name: string,
  names: Map<string, string>,
) => string | undefined;

function bestCandidate(
  lines: string[],
  lookup: NameLookup,
  whole: boolean,
  find = findHeaders,
) {
  const isGem = find !== findHeaders;
  let best:
    | {
        header: Header;
        body: BodyLine[];
        bodyStart: number;
        recognized: number;
      }
    | undefined;
  for (const header of find(lines, lookup)) {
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
      (header.rarity === ItemRarity.Magic || header.withoutBaseLine || isGem)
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
      best = {
        header,
        // "Corrupted" stands below the long description of a gem
        body: whole || isGem ? body : body.slice(0, kept),
        bodyStart,
        recognized,
      };
    }
  }
  return best;
}

/** The lines of an item text: its name and base type, and what follows them. */
export interface ItemLines {
  /** Undefined when the text does not start with a known item. */
  header?: string[];
  /** A line above the name that is not a part of the item. */
  above: string[];
  body: BodyLine[];
  source: SourceLine[];
  /** The number of source lines before the body. */
  bodyStart: number;
}

/** Reads an item text whose name comes first, followed by its base type. */
export function readItemLines(
  itemText: string,
  rarity: ItemRarity | undefined,
): ItemLines {
  const source = toLines(itemText);
  const lines = source.map((line) => line.text);
  const header = knownHeader(lines, rarity);
  const bodyStart = header?.length ?? 0;
  return {
    header: header?.lines,
    above: header?.above ?? [],
    body: classifyBody(lines.slice(bodyStart)),
    source,
    bodyStart,
  };
}

/** The header as the game data spells it, and the number of lines it takes. */
function knownHeader(
  lines: string[],
  rarity: ItemRarity | undefined,
): { lines: string[]; length: number; above?: string[] } | undefined {
  const bases = nameIndex(ITEM_NS_NAMES);
  const known = (line: string | undefined, names: Map<string, string>) =>
    line === undefined
      ? undefined
      : (names.get(fold(line)) ?? nearest(fold(withoutMarks(line)), names));
  const [first, second] = [known(lines[0], bases), known(lines[1], bases)];

  if (rarity === ItemRarity.Unique) {
    const unique = known(lines[0], nameIndex(UNIQUE_NS_NAMES));
    const own = unique ? basesOfUnique(unique) : [];
    if (unique && own.length) {
      const base = second && own.includes(second) ? second : own[0];
      return { lines: [unique, base], length: second ? 2 : 1 };
    }
  }
  if (rarity === ItemRarity.Rare || rarity === ItemRarity.Unique) {
    const isSecond = second && !(first && isClassLine(second, lines[0], bases));
    if (isSecond) return { lines: [lines[0], second], length: 2 };
    // the name is missing: the search needs the base type only
    return first ? { lines: [first, first], length: 1 } : undefined;
  }
  // a line of other text above a normal item was taken for a rare name; the
  // first line of a magic item is its own name, with words the data lacks
  const isOther = second && !first && !isClassLine(second, lines[0], bases);
  if (isOther && rarity !== ItemRarity.Magic) {
    return { lines: [second], length: 2, above: [lines[0]] };
  }
  if (first) return { lines: [first], length: 1 };
  return lines.length ? { lines: [lines[0]], length: 1 } : undefined;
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
  const { header, body } = readItemLines(itemText, rarity);
  if (!header) return undefined;
  if (!rarity && nameIndex(GEM_NS_NAMES).has(fold(header[0]))) {
    return gemClipboard(header[0], body);
  }

  const rarityText = {
    [ItemRarity.Normal]: _$.RARITY_NORMAL,
    [ItemRarity.Magic]: _$.RARITY_MAGIC,
    [ItemRarity.Rare]: _$.RARITY_RARE,
    [ItemRarity.Unique]: _$.RARITY_UNIQUE,
  };
  const lastStat = lastModifier(body);
  const textOf = (section: BodyLine["section"]) =>
    body.filter((line) => line.section === section).map((line) => line.text);

  return [
    [
      `${_$.ITEM_CLASS}${ITEM_CLASS_PLACEHOLDER}`,
      `${_$.RARITY}${rarity ? rarityText[rarity] : _$.RARITY_CURRENCY}`,
      ...header,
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

/** A gem as the game copies it: below its tags stands its level. */
function gemClipboard(name: string, body: BodyLine[]): string {
  const known = body.filter((line) => line.recognized).map(({ text }) => text);
  const level = known.find((text) => text.startsWith(_$.GEM_LEVEL));
  const quality = known.find((text) => text.startsWith(_$.QUALITY));
  return [
    [
      `${_$.ITEM_CLASS}${ITEM_CLASS_PLACEHOLDER}`,
      _$.RARITY + _$.RARITY_GEM,
      name,
    ],
    level ? [ITEM_CLASS_PLACEHOLDER, level, ...(quality ? [quality] : [])] : [],
    known.includes(_$.CORRUPTED) ? [_$.CORRUPTED] : [],
  ]
    .filter((section) => section.length)
    .map((section) => section.join("\n"))
    .join(`\n${SECTION_SEPARATOR}\n`);
}

/** The place of the last line that is a modifier, or -1. */
export const lastModifier = (body: BodyLine[]): number =>
  body
    .map((line) => line.section === "modifiers" && line.recognized)
    .lastIndexOf(true);

/** The line without the spaces OCR adds in words and before a colon. */
const joinSpaces = (line: string) =>
  joinCharacters(line).replace(/\s+:(?=\s)/g, ":");

const lettersAsDigits = (number: string) =>
  number.replace(/[OolISB]/g, (letter) => LETTER_AS_DIGIT[letter]);

/** What was read for the lines, as one text. */
export const readText = (lines: SourceLine[]): string =>
  lines.map((line) => line.read).join(" ");

function toLines(itemText: string): SourceLine[] {
  return itemText
    .split(/\r?\n/)
    .map((read, at) => ({
      read,
      at,
      text: joinSpaces(read)
        .trim()
        .replace(HASH_AS_PLUS, "$1+")
        .replace(SPLIT_PLUS, "$1+")
        .replace(MISREAD_NUMBER, lettersAsDigits)
        .replace(DEGREE_AS_PERCENT, "%")
        .replace(SPLIT_RANGE, (_, a, b, c, d) => `(${a ?? c}-${b ?? d})`),
    }))
    .filter(
      ({ text: line }) =>
        line &&
        line !== SECTION_SEPARATOR &&
        !HEADING.test(line) &&
        // of a copied item, pasted into the review
        !line.startsWith(_$.ITEM_CLASS.trim()) &&
        !line.startsWith(_$.RARITY.trim()),
    );
}

const nameIndexes = new WeakMap<() => Iterable<string>, Map<string, string>>();

// The tooltip header is drawn in small caps, which OCR reads as upper case.
// Each name list scans the item data, so its index is built once per list;
// loading another language replaces the list functions and so the indexes.
function nameIndex(names: () => Iterable<string>): Map<string, string> {
  let index = nameIndexes.get(names);
  if (!index) {
    index = new Map();
    for (const name of names()) index.set(fold(name), name);
    nameIndexes.set(names, index);
  }
  return index;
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
  const words = line.split(" ").map(fold).filter(Boolean);
  for (let length = words.length - 1; length >= MIN_NAME_WORDS; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const name = uniques.get(words.slice(start, start + length).join(""));
      if (!name) continue;
      // "Perforating Emerald of the Leviathan" is magic, not "The Leviathan"
      const base =
        baseAmongWords(words.slice(0, start)) ??
        baseAmongWords(words.slice(start + length));
      if (!base || basesOfUnique(name).includes(base)) return name;
    }
  }
  return undefined;
}

/** The longest base type with a rarity that is a run of the folded words. */
function baseAmongWords(words: string[]): string | undefined {
  const bases = nameIndex(ITEM_NS_NAMES);
  for (let length = words.length; length > 0; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const base = bases.get(words.slice(start, start + length).join(""));
      if (base && hasRarity(base)) return base;
    }
  }
  return undefined;
}

/** Whether the game copies the items of a base type with a rarity. */
function hasRarity(base: string): boolean {
  const category = ITEM_BY_TRANSLATED("ITEM", base)?.[0].craftable?.category;
  return category != null && HAS_RARITY.has(category);
}

/** The longest base type that is a part of the folded text. */
function longestInside(
  text: string,
  bases: Map<string, string>,
): string | undefined {
  let longest = "";
  for (const key of bases.keys()) {
    if (key.length > longest.length && text.includes(key)) longest = key;
  }
  return longest === text ? undefined : bases.get(longest);
}

/** Whether the data has the line as a name, or a base type in a magic item's. */
export function isKnownName(
  line: string,
  rarity: ItemRarity | undefined,
): boolean {
  const bases = nameIndex(ITEM_NS_NAMES);
  const key = fold(line);
  return (
    bases.has(key) ||
    (!rarity && nameIndex(GEM_NS_NAMES).has(key)) ||
    nameIndex(UNIQUE_NS_NAMES).has(key) ||
    (rarity === ItemRarity.Magic && longestInside(key, bases) !== undefined)
  );
}

/** Whether the line starts with the name of a property, as the game copies it. */
export const hasKnownLabel = (line: string): boolean =>
  [...knownLabels().labels.values()].some((label) => line.startsWith(label));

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
  const above = withoutMarks(previous);
  if (fold(above) === fold(base)) return true;
  const isLonger = (name: string | undefined) =>
    name !== undefined &&
    name !== base &&
    name.endsWith(HAS_UNSPACED.test(base) ? base : ` ${base}`);
  if (isLonger(nearest(fold(above), bases))) return true;
  const words = above.split(" ").map(fold);
  // a magic item has its base type between other words
  return words.some((_, start) =>
    words.some((_, end) =>
      isLonger(bases.get(words.slice(start, end + 1).join(""))),
    ),
  );
}

/** Whether the only words around the base type say "Superior" or "Exceptional". */
const isQualityName = (name: string, base: string) =>
  [_$.ITEM_SUPERIOR, _$.ITEM_EXCEPTIONAL].some((pattern) => {
    const match = new RegExp(pattern.source, "i").exec(name);
    return match != null && fold(match[1]) === fold(base);
  });

function* findHeaders(lines: string[], lookup: NameLookup): Generator<Header> {
  const bases = nameIndex(ITEM_NS_NAMES);
  const uniques = nameIndex(UNIQUE_NS_NAMES);

  for (const [i, line] of lines.entries()) {
    const base =
      bases.get(fold(line)) ?? lookup(fold(withoutMarks(line)), bases);
    if (!base || PRICE_COUNT.test(line)) continue;
    if (!hasRarity(base)) {
      yield { start: i, lines: [base] };
      continue;
    }
    const nameLine = lines[i - 1] as string | undefined;
    if (nameLine && isClassLine(base, nameLine, bases)) continue;
    const name = nameLine && (withoutMarks(nameLine) || nameLine);
    const exact =
      nameLine && (uniques.get(fold(nameLine)) ?? uniques.get(fold(name!)));
    const misread = name
      ? (nearest(fold(name), uniques) ?? uniqueAmongWords(name, uniques))
      : undefined;
    const ownBases = basesOfUnique(exact || misread || "");
    const ownBase = ownBases.includes(base) ? base : ownBases[0];
    // the base type below it confirms a name with misread letters or marks;
    // below an exact name, another base type is the one that was misread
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
      lookup(fold(withoutMarks(line)), uniques) ??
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
  for (const [i, line] of lines.entries()) {
    if (HAS_UNSPACED.test(line)) {
      const base = longestInside(fold(line), bases);
      if (base && hasRarity(base)) {
        // the parser finds the base type in names with spaces only
        yield { start: i, lines: [base], rarity: ItemRarity.Magic };
      }
    }
    const words = line.split(" ");
    const keys = words.map(fold);
    // "RUBY RNG" is a misread "Ruby Ring", not a magic "Ruby"
    const whole = nearest(fold(withoutMarks(line)), bases) ?? "";
    for (let length = words.length - 1; length > 0; length -= 1) {
      for (let start = 0; start + length <= words.length; start += 1) {
        const base = lookup(keys.slice(start, start + length).join(""), bases);
        if (!base || !hasRarity(base) || whole.startsWith(`${base} `)) continue;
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

/** The names of gems. The icon beside the name is read as a few words. */
function* findGems(lines: string[], lookup: NameLookup): Generator<Header> {
  const gems = nameIndex(GEM_NS_NAMES);
  for (const [i, line] of lines.entries()) {
    const words = withoutMarks(line).split(" ");
    const names = words
      .slice(0, MAX_STRIPPED_WORDS + 1)
      .map((_, start) => fold(words.slice(start).join(" ")));
    const gem = names.map((name) => lookup(name, gems)).find(Boolean);
    if (gem) yield { start: i, lines: [gem] };
  }
}

function* findGemsWithLevel(
  lines: string[],
  lookup: NameLookup,
): Generator<Header> {
  for (const gem of findGems(lines, lookup)) {
    const below = lines.slice(
      gem.start + 1,
      gem.start + 1 + MAX_UNRECOGNIZED_RUN.properties,
    );
    if (below.some((line) => restoreCase(line).startsWith(_$.GEM_LEVEL))) {
      yield gem;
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
  Record<"prefixes" | "labels" | "markers", Map<string, string>>
>();

// Property names and markers as the game copies them, by their lower case.
// Loading another language replaces the client strings, and so the index.
function knownLabels() {
  let index = labelIndexes.get(_$);
  if (!index) {
    const labels = Object.values(_$).filter(
      (value): value is string =>
        typeof value === "string" && LABEL_END.test(value),
    );
    const byKey = (texts: string[], key: (text: string) => string) =>
      new Map(texts.map((text) => [key(text), text]));
    index = {
      prefixes: byKey(labels, (text) => joinSpaces(text).toLowerCase()),
      labels: byKey(labels, fold),
      markers: byKey(
        [_$.CORRUPTED, _$.DOUBLE_CORRUPTED, _$.MIRRORED, _$.SANCTIFIED],
        fold,
      ),
    };
    labelIndexes.set(_$, index);
  }
  return index;
}

/** A property as the game copies it, without the marks after its value. */
function propertyLine(label: string, value: string): string {
  if (label === _$.REQUIRES) {
    const copied = label + titleCase(value);
    return _$.REQUIRES_LINE.test(copied) ? copied : label + value;
  }
  // marks after the value: no letter or digit, or one or two letters
  const words = value.split(" ");
  while (
    words.length > 1 &&
    !/\d/.test(words.at(-1)!) &&
    !HAS_WORD.test(words.at(-1)!)
  )
    words.pop();
  return label + words.join(" ").replace(COMMA_AS_POINT, "$1.");
}

/** The property whose misread name is a known one. */
function misreadProperty(line: string): string | undefined {
  const colon = line.search(/[:：]/);
  const at = colon === -1 ? line.search(VALUE_WITHOUT_COLON) : colon;
  // "Armour 26" is the text of a modifier in some languages
  if (at === -1 || (colon === -1 && statCaseIndex().has(statKey(line))))
    return undefined;
  const { labels } = knownLabels();
  const words = withoutMarks(line.slice(0, at)).split(" ");
  // the name is the last words before the colon; marks may stand before it.
  // Without a colon it is all of them: "Requires Level 52" is not a level
  const starts = colon === -1 ? 1 : words.length;
  for (let start = 0; start < starts; start += 1) {
    const name = words.slice(start).join(" ");
    // property names are few and end with a colon: one more misreading is safe
    const extra = fold(name).length < MIN_MISREAD_LABEL ? 0 : 1;
    const label =
      labels.get(fold(digitsAsLetters(name))) ??
      nearest(fold(name), labels, extra) ??
      nearest(fold(digitsAsLetters(name)), labels, extra);
    if (label) return propertyLine(label, line.slice(at + 1).trim());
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
    joinCharacters(_$.UNSCALABLE_VALUE).replace(DASHES, "").toLowerCase(),
  );
  if (unscalable > 0) {
    const stat = restoreLineCase(
      line.slice(0, unscalable).replace(DASHES, ""),
      marks,
    );
    return isStat(stat) ? stat + _$.UNSCALABLE_VALUE : line;
  }
  const { prefixes, markers } = knownLabels();
  const marker = markers.get(fold(line)) ?? nearest(fold(line), markers);
  if (marker) return marker;

  let prefix: { text: string; at: number; end: number } | undefined;
  for (const [key, text] of prefixes) {
    const at = lower.indexOf(key);
    if (at === -1) continue;
    if (
      !prefix ||
      at < prefix.at ||
      (at === prefix.at && text.length > prefix.text.length)
    ) {
      prefix = { text, at, end: at + key.length };
    }
  }
  if (prefix) {
    // a skill every item of the class grants is a modifier text of its own
    const skill =
      prefix.text === _$.GRANTS_SKILL
        ? restoreStatCase(line.slice(prefix.at), marks, (key) =>
            statCaseIndex().get(key),
          )
        : undefined;
    return skill ?? propertyLine(prefix.text, line.slice(prefix.end));
  }

  const property = misreadProperty(line);
  if (property) return property;

  if (_$.UNIDENTIFIED.test(titleCase(line))) return titleCase(line);

  // as read first; then with the misreadings the modifier data can correct
  const index = statCaseIndex();
  const exact = (key: string) => index.get(key);
  const misread = (key: string) => nearest(key, index);
  // two repairs of one line are a guess: "+379 10 Lightning Resistance"
  const misreadTo = (key: string) => {
    const stat = misread(key);
    return stat && stat.includes("%") === key.includes("%") ? stat : undefined;
  };
  const readings = new Set([
    line,
    digitsAsLetters(line),
    digitsAsLetters(line.replace(MISREAD_DIGITS, lettersAsDigits)),
    line.replace(MISREAD_PERCENT, "%"),
    line.replace(GLUED_TO, " to "),
  ]);
  for (const lookup of [exact, misread]) {
    for (const reading of readings) {
      // a number that is left out is a value the modifier does not have
      const stat = restoreStatCase(reading, marks, lookup, lookup === misread);
      if (stat !== undefined) return stat;
    }
  }
  for (const reading of readings) {
    for (const { index: at, 0: word } of reading.matchAll(TO_AS_NUMBER)) {
      const stat = restoreStatCase(
        reading.slice(0, at) + MISREAD_TO + reading.slice(at + word.length),
        marks,
        misreadTo,
        true,
      );
      if (stat !== undefined) return stat;
    }
  }
  return line;
}

const statCaseIndexes = new WeakMap<object, Map<string, string>>();

/** A modifier with "#" for each value, folded to compare it. */
const statKey = (text: string) =>
  fold(
    text
      .split(STAT_VALUE)
      .map((part, i) => (i % 2 ? "#" : part))
      .join(""),
  );

// Modifier texts by their key. Loading another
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
            (!matcher.string.includes("\n") &&
              !known.includes(LITERAL_MINUS) &&
              // the parser does not find a text that ends with a space
              matcher.string === matcher.string.trim())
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

/**
 * A modifier line as the game copies it, with the values of the line. With
 * `marks`, up to MAX_STRIPPED_WORDS marks on each side are left out.
 * `lookup` finds the modifier text for the line's text with "#" for values.
 * With `keepNumbers`, a number before the modifier is not a mark, and one after
 * it only when the modifier has another.
 */
function restoreStatCase(
  line: string,
  marks: boolean,
  lookup: (key: string) => string | undefined,
  keepNumbers = false,
): string | undefined {
  const words = line.split(" ");
  const isMark = (word: string) => !HAS_WORD.test(word);
  const limit = (count: number) =>
    marks
      ? Math.min(count === -1 ? words.length : count, MAX_STRIPPED_WORDS)
      : 0;
  const maxBefore = limit(
    words.findIndex(
      (word) => !isMark(word) || (keepNumbers && /\d/.test(word)),
    ),
  );
  const maxAfter = limit(
    [...words].reverse().findIndex((word) => !isMark(word)),
  );
  // fewest words left out first: the values of a modifier are marks too
  for (let stripped = 0; stripped <= maxBefore + maxAfter; stripped += 1) {
    for (let before = 0; before <= Math.min(stripped, maxBefore); before += 1) {
      const after = stripped - before;
      if (after > maxAfter) continue;
      const text = words.slice(before, words.length - after).join(" ");
      if (DIGIT_AS_CURRENCY.test(text)) continue;
      if (keepNumbers && /\d/.test(line) && !/\d/.test(text)) continue;
      const copied = lookup(statKey(text));
      if (!copied) continue;
      const read = text.split(STAT_VALUE);
      return copied
        .split(STAT_VALUE)
        .map((part, i, parts) => {
          if (i % 2 === 0) return part;
          const isPercent = parts[i + 1].startsWith("%");
          const value =
            isPercent && !read[i + 1].startsWith("%")
              ? read[i].replace(PERCENT_AS_DIGITS, "")
              : read[i];
          return part === LITERAL_MINUS
            ? value
            : value.replace(MINUS_AS_PLUS, "+");
        })
        .join("");
    }
  }
  return undefined;
}

/** The known modifiers most like the line, nearest first, with its numbers. */
export function nearestModifiers(line: string): string[] {
  const suffix = line.endsWith(_$.UNSCALABLE_VALUE) ? _$.UNSCALABLE_VALUE : "";
  const text = line.slice(0, line.length - suffix.length);
  const read = text.split(STAT_VALUE);
  return closest(statKey(text), statCaseIndex())
    .map((known) =>
      known
        .split(STAT_VALUE)
        // a number that is a part of the modifier can be the misread one
        .map((part, i) => (i % 2 && part.includes("#") ? read[i] : part))
        .join(""),
    )
    .filter(isStat)
    .slice(0, MAX_SUGGESTIONS)
    .map((known) => known + suffix);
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
    const place = { start: i, length: 1 };
    if (isOwnSection(text)) {
      // the game draws the item level above the properties
      inProperties &&= text.startsWith(_$.ITEM_LEVEL);
      body.push({ text, section: "own", recognized: true, ...place });
      continue;
    }
    if (text.startsWith(_$.REQUIRES)) {
      // misread requirements would stop the parser; keep them out of its way
      body.push({ text, section: "ignored", recognized: false, ...place });
      continue;
    }
    const joined = joinedStat(lines, i);
    if (joined) {
      inProperties = false;
      body.push({
        ...joined,
        section: "modifiers",
        recognized: true,
        start: i,
      });
      i += joined.length - 1;
    } else if (isStat(text)) {
      inProperties = false;
      body.push({ text, section: "modifiers", recognized: true, ...place });
    } else if (inProperties) {
      const recognized = PROPERTY_LINE.test(text);
      body.push({ text, section: "properties", recognized, ...place });
    } else {
      body.push({ text, section: "modifiers", recognized: false, ...place });
    }
  }
  return body;
}
