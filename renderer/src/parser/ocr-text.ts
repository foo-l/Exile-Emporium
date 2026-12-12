import {
  CLIENT_STRINGS as _$,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
  STATS_ITERATOR,
  UNIQUE_NS_NAMES,
} from "@/assets/data";
import { ACCESSORY, ARMOUR, ItemCategory, WEAPON } from "./meta";
import { ItemRarity } from "./ParsedItem";
import { ModifierType } from "./modifiers";
import { linesToStatStrings, tryParseTranslation } from "./stat-translations";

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
// A number or its placeholder in a modifier, with its sign.
const STAT_VALUE = /([+-]?(?:#|\d+(?:\.\d+)?))/;
// Marks of the background that OCR reads beside a line have no word in them.
const HAS_WORD = /\p{L}{3}/u;
// Marks tried as not part of a modifier, on each side of its line.
const MAX_STRIPPED_WORDS = 3;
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
  let best:
    { header: Header; body: BodyLine[]; recognized: number } | undefined;
  for (const header of findHeaders(lines)) {
    const bodyStart = header.start + header.lines.length;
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
    // a base type inside a longer line is only an item if a tooltip follows
    if (!recognized && header.rarity === ItemRarity.Magic) continue;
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
  if (!best) return undefined;

  return {
    text: [...best.header.lines, ...best.body.map((line) => line.text)].join(
      "\n",
    ),
    rarity: best.header.rarity,
  };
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
    const bases = lowerCaseIndex(ITEM_NS_NAMES);
    const base = bases.get(lines[1].toLowerCase());
    if (base && !bases.has(lines[0].toLowerCase())) {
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
    textOf("modifiers"),
  ]
    .filter((section) => section.length)
    .map((section) => section.join("\n"))
    .join(`\n${SECTION_SEPARATOR}\n`);
}

function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

const lowerCaseIndexes = new WeakMap<
  () => Iterable<string>,
  Map<string, string>
>();

// The tooltip header is drawn in small caps, which OCR reads as upper case.
// Each name list scans the item data, so its index is built once per list;
// loading another language replaces the list functions and so the indexes.
function lowerCaseIndex(names: () => Iterable<string>): Map<string, string> {
  let index = lowerCaseIndexes.get(names);
  if (!index) {
    index = new Map();
    for (const name of names()) index.set(name.toLowerCase(), name);
    lowerCaseIndexes.set(names, index);
  }
  return index;
}

function* findHeaders(lines: string[]): Generator<Header> {
  const bases = lowerCaseIndex(ITEM_NS_NAMES);
  const uniques = lowerCaseIndex(UNIQUE_NS_NAMES);
  const hasRarity = (base: string) => {
    const category = ITEM_BY_TRANSLATED("ITEM", base)?.[0].craftable?.category;
    return category != null && HAS_RARITY.has(category);
  };

  for (const [i, line] of lines.entries()) {
    const base =
      bases.get(line.toLowerCase()) ??
      bases.get(withoutMarks(line).toLowerCase());
    if (!base) continue;
    if (!hasRarity(base)) {
      yield { start: i, lines: [base] };
      continue;
    }
    const nameLine = lines[i - 1] as string | undefined;
    const name = nameLine && (withoutMarks(nameLine) || nameLine);
    const unique =
      nameLine &&
      (uniques.get(nameLine.toLowerCase()) ?? uniques.get(name!.toLowerCase()));
    if (unique) {
      yield { start: i - 1, lines: [unique, base], rarity: ItemRarity.Unique };
    } else if (name) {
      // shortcut: a normal item under unrelated text reads as rare,
      // the rarity stays editable in the review step.
      yield { start: i - 1, lines: [name, base], rarity: ItemRarity.Rare };
    } else {
      yield { start: i, lines: [base], rarity: ItemRarity.Normal };
    }
  }

  // magic items: "<prefix> <base type> <suffix>" on one line
  // shortcut: needs spaces between words, so not Japanese or Chinese names.
  for (const [i, line] of lines.entries()) {
    const words = line.split(" ");
    for (let length = words.length - 1; length > 0; length -= 1) {
      for (let start = 0; start + length <= words.length; start += 1) {
        const base = bases.get(
          words
            .slice(start, start + length)
            .join(" ")
            .toLowerCase(),
        );
        if (!base || !hasRarity(base)) continue;
        const name = [
          ...words.slice(0, start),
          base,
          ...words.slice(start + length),
        ].join(" ");
        yield { start: i, lines: [name], rarity: ItemRarity.Magic };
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
  if (stat.done) return false;
  return STAT_TYPES.some((type) => {
    const parsed = tryParseTranslation(stat.value, type);
    return parsed != null && type in parsed.stat.trade.ids;
  });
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

// Property names and markers as the game copies them, by their lower case.
// shortcut: built from the client strings on each call, about 200 short
// strings; index them like the names if a profile shows this.
function knownLabels(): { prefixes: string[]; markers: string[] } {
  const prefixes = Object.values(_$).filter(
    (value): value is string =>
      typeof value === "string" && value.endsWith(": "),
  );
  const markers = [
    _$.CORRUPTED,
    _$.DOUBLE_CORRUPTED,
    _$.MIRRORED,
    _$.SANCTIFIED,
  ];
  return { prefixes, markers };
}

/**
 * The game draws tooltips in small caps, which OCR reads as upper case, while
 * the parser compares with the text the game copies. Returns the line as the
 * game would copy it when it is a known marker, property or modifier, without
 * the marks around it; other lines are returned unchanged.
 */
function restoreCase(line: string, marks = true): string {
  const lower = line.toLowerCase();
  const { prefixes, markers } = knownLabels();
  const marker = markers.find((text) => text.toLowerCase() === lower);
  if (marker) return marker;

  let prefix: { text: string; at: number } | undefined;
  for (const text of prefixes) {
    const at = lower.indexOf(text.toLowerCase());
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
    while (words.length > 1 && !/\d|\p{L}{3}/u.test(words.at(-1)!)) words.pop();
    return prefix.text + words.join(" ");
  }

  if (_$.UNIDENTIFIED.test(titleCase(line))) return titleCase(line);

  return restoreStatCase(line, marks) ?? line;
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
      const stats =
        "stats" in entry ? (entry.stats as (typeof entry)[]) : [entry];
      for (const stat of stats) {
        for (const matcher of stat.matchers) {
          if (!matcher.string.includes("\n")) {
            index.set(statKey(matcher.string), matcher.string);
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
 */
function restoreStatCase(line: string, marks: boolean): string | undefined {
  const index = statCaseIndex();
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
      const copied = index.get(statKey(text));
      if (!copied) continue;
      const values = text.split(STAT_VALUE);
      return copied
        .split(STAT_VALUE)
        .map((part, i) => (i % 2 ? values[i] : part))
        .join("");
    }
  }
  return undefined;
}

function classifyBody(lines: string[]): BodyLine[] {
  const body: BodyLine[] = [];
  // properties come first; the item type line above them has no known form
  let inProperties = true;
  for (let i = 0; i < lines.length; i += 1) {
    const text = restoreCase(lines[i]);
    const next = lines[i + 1] as string | undefined;
    if (isOwnSection(text)) {
      inProperties = false;
      body.push({ text, section: "own", recognized: true });
    } else if (text.startsWith(_$.REQUIRES)) {
      // misread requirements would stop the parser; keep them out of its way
      body.push({ text, section: "ignored", recognized: false });
    } else if (
      next &&
      !isOwnSection(restoreCase(next)) &&
      !isStat(restoreCase(next)) &&
      isStat(restoreCase(`${lines[i]} ${next}`, false))
    ) {
      // the tooltip wrapped a long modifier
      inProperties = false;
      body.push({
        text: restoreCase(`${lines[i]} ${next}`, false),
        section: "modifiers",
        recognized: true,
      });
      i += 1;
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
