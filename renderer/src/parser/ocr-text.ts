import {
  CLIENT_STRINGS as _$,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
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
  const lines = toLines(ocrText);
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
    const base = bases.get(line.toLowerCase());
    if (!base) continue;
    if (!hasRarity(base)) {
      yield { start: i, lines: [base] };
      continue;
    }
    const name = lines[i - 1] as string | undefined;
    const unique = name && uniques.get(name.toLowerCase());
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

function classifyBody(lines: string[]): BodyLine[] {
  const body: BodyLine[] = [];
  // properties come first; the item type line above them has no known form
  let inProperties = true;
  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i];
    const next = lines[i + 1] as string | undefined;
    if (isOwnSection(text)) {
      inProperties = false;
      body.push({ text, section: "own", recognized: true });
    } else if (text.startsWith(_$.REQUIRES)) {
      // misread requirements would stop the parser; keep them out of its way
      body.push({ text, section: "ignored", recognized: false });
    } else if (
      next &&
      !isOwnSection(next) &&
      !isStat(next) &&
      isStat(`${text} ${next}`)
    ) {
      // the tooltip wrapped a long modifier
      inProperties = false;
      body.push({
        text: `${text} ${next}`,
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
