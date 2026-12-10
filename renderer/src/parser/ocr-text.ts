import {
  CLIENT_STRINGS as _$,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
  UNIQUE_NS_NAMES,
} from "@/assets/data";
import { ItemCategory } from "./meta";
import { ItemRarity } from "./ParsedItem";
import { ModifierType } from "./modifiers";
import { linesToStatStrings, tryParseTranslation } from "./stat-translations";

const SECTION_SEPARATOR = "--------";
// parseNamePlate only checks that the line exists, the value is not used.
const ITEM_CLASS_PLACEHOLDER = "OCR";
// "Physical Damage: 36-61", "Stack Size: 3/20"
const PROPERTY_LINE = /^[^:]+: \S/;
// Text after the tooltip belongs to the rest of the screen.
const MAX_UNRECOGNIZED_RUN = 3;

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
  section: "properties" | "own" | "modifiers";
  recognized: boolean;
}

/**
 * Finds the item tooltip in text recognized from a screenshot of the whole
 * game window, where it is surrounded by unrelated interface text.
 */
export function findItemInOcrText(ocrText: string): OcrItemDraft | undefined {
  const lines = toLines(ocrText);
  for (const header of findHeaders(lines)) {
    const body = classifyBody(lines.slice(header.start + header.lines.length));
    let end = 0;
    for (let i = 0; i < body.length && i - end < MAX_UNRECOGNIZED_RUN; i += 1) {
      if (body[i].recognized) end = i + 1;
    }
    // a base type inside a longer line is only an item if a tooltip follows
    if (!end && header.rarity === ItemRarity.Magic) continue;

    return {
      text: [...header.lines, ...body.slice(0, end).map((line) => line.text)]
        .join("\n")
        .trim(),
      rarity: header.rarity,
    };
  }
  return undefined;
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
  const lines = toLines(itemText);
  const headerLength =
    rarity === ItemRarity.Rare || rarity === ItemRarity.Unique ? 2 : 1;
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

// The tooltip header is drawn in small caps, which OCR reads as upper case.
function lowerCaseIndex(names: Iterable<string>): Map<string, string> {
  const index = new Map<string, string>();
  for (const name of names) index.set(name.toLowerCase(), name);
  return index;
}

function* findHeaders(lines: string[]): Generator<Header> {
  const bases = lowerCaseIndex(ITEM_NS_NAMES());
  const uniques = lowerCaseIndex(UNIQUE_NS_NAMES());
  const isGear = (base: string) => {
    const category = ITEM_BY_TRANSLATED("ITEM", base)?.[0].craftable?.category;
    return category != null && category !== ItemCategory.Currency;
  };

  for (const [i, line] of lines.entries()) {
    const base = bases.get(line.toLowerCase());
    if (!base) continue;
    if (!isGear(base)) {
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
        if (!base || !isGear(base)) continue;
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

function isOwnSection(line: string): boolean {
  return (
    line.startsWith(_$.REQUIRES) ||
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
  return (
    !stat.done &&
    [ModifierType.Explicit, ModifierType.Implicit].some((type) =>
      tryParseTranslation(stat.value, type),
    )
  );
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
    } else if (isStat(text)) {
      inProperties = false;
      body.push({ text, section: "modifiers", recognized: true });
    } else if (inProperties) {
      const recognized = PROPERTY_LINE.test(text);
      body.push({ text, section: "properties", recognized });
    } else if (next && !isOwnSection(next) && isStat(`${text} ${next}`)) {
      // the tooltip wrapped a long modifier
      body.push({
        text: `${text} ${next}`,
        section: "modifiers",
        recognized: true,
      });
      i += 1;
    } else {
      body.push({ text, section: "modifiers", recognized: false });
    }
  }
  return body;
}
