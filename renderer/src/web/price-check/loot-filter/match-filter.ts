import {
  ITEM_CLASS_PLACEHOLDER,
  ItemCategory,
  ItemRarity,
  type ParsedItem,
} from "@/parser";
import type { Condition, FilterBlock, Operator } from "./parse-filter";

/**
 * The game's class names, needed only when the item text is not English. Each
 * is in an item text of specs/Parser/items.ts, and its test compares them. A
 * category that is not here has no confirmed name, or items of several classes.
 */
export const CLASS_NAMES: ReadonlyMap<ItemCategory, string> = new Map([
  [ItemCategory.Amulet, "Amulets"],
  [ItemCategory.Belt, "Belts"],
  [ItemCategory.BodyArmour, "Body Armours"],
  [ItemCategory.Boots, "Boots"],
  [ItemCategory.Bow, "Bows"],
  [ItemCategory.Charm, "Charms"],
  [ItemCategory.Crossbow, "Crossbows"],
  [ItemCategory.Focus, "Foci"],
  [ItemCategory.Helmet, "Helmets"],
  [ItemCategory.Jewel, "Jewels"],
  [ItemCategory.Map, "Waystones"],
  [ItemCategory.Ring, "Rings"],
  [ItemCategory.Sceptre, "Sceptres"],
  [ItemCategory.Talisman, "Talismans"],
  [ItemCategory.Targe, "Targes"],
  [ItemCategory.TwoHandedMace, "Two Hand Maces"],
  [ItemCategory.Wand, "Wands"],
]);

export interface FilterMatch {
  /** The block that decides, unless one of `maybe` does. */
  rule?: FilterBlock;
  /** Blocks that may decide instead, with the conditions that cannot be checked. */
  maybe: Array<{ block: FilterBlock; unchecked: string[] }>;
}

/** Whether the item fulfils a condition; undefined when that cannot be told. */
type Verdict = boolean | undefined;
type Check = (condition: Condition, item: ParsedItem) => Verdict;

const RARITIES = [
  ItemRarity.Normal,
  ItemRarity.Magic,
  ItemRarity.Rare,
  ItemRarity.Unique,
];

const COMPARE: Record<Operator, (a: number, b: number) => boolean> = {
  "=": (a, b) => a === b,
  "==": (a, b) => a === b,
  "!": (a, b) => a === b, // negated in compareNumber
  "<": (a, b) => a < b,
  "<=": (a, b) => a <= b,
  ">": (a, b) => a > b,
  ">=": (a, b) => a >= b,
};

function compareNumber(
  { operator, values }: Condition,
  actual: number | undefined,
  read: (value: string) => number,
): Verdict {
  const wanted = values.map(read);
  if (actual === undefined || !wanted.length || wanted.some((n) => !(n >= 0))) {
    return undefined;
  }
  const found = wanted.some((n) => COMPARE[operator](actual, n));
  return operator === "!" ? !found : found;
}

const number =
  (valueOf: (item: ParsedItem) => number | undefined): Check =>
  (condition, item) =>
    compareNumber(condition, valueOf(item), (value) =>
      /^\d+$/.test(value) ? Number(value) : NaN,
    );

const text =
  (valueOf: (item: ParsedItem) => string | undefined): Check =>
  ({ operator, values }, item) => {
    const actual = valueOf(item);
    if (!actual || !values.length || /[<>]/.test(operator)) return undefined;
    const has = (a: string, b: string) =>
      operator === "==" ? a === b : a.includes(b);
    if (values.some((value) => has(actual, value))) return operator !== "!";
    // not known: whether the game tells capitals from small letters
    const lower = actual.toLowerCase();
    if (values.some((value) => has(lower, value.toLowerCase()))) {
      return undefined;
    }
    return operator === "!";
  };

const state =
  (valueOf: (item: ParsedItem) => Verdict): Check =>
  ({ operator, values }, item) => {
    const actual = valueOf(item);
    const wanted = ["false", "true"].indexOf(values[0]?.toLowerCase());
    if (actual === undefined || wanted === -1 || values.length > 1) {
      return undefined;
    }
    if (operator !== "=" && operator !== "==") return undefined;
    return actual === Boolean(wanted);
  };

/** The first line of a text read from the screen, in every language. */
const isScreenRead = ({ rawText }: ParsedItem) =>
  rawText.split("\n", 1)[0].endsWith(`: ${ITEM_CLASS_PLACEHOLDER}`);

/**
 * Whether a line the item lacks says something: an item from the Item search
 * has no text, and a screen read can miss a line.
 */
const hasAllLines = (item: ParsedItem) =>
  item.rawText !== "VIRTUAL_ITEM" && !isScreenRead(item);

/** Whether the item has the line of a state. */
const hasLine = (item: ParsedItem, found: unknown): Verdict =>
  Boolean(found) || (hasAllLines(item) ? false : undefined);

const CHECKS = new Map<string, Check>([
  [
    "BaseType",
    text(({ info }) =>
      info.namespace === "UNIQUE" ? info.unique?.base : info.refName,
    ),
  ],
  [
    "Class",
    text(({ rawText, category }) => {
      // the game's own word, unless the text was read from the screen
      const own = /^Item Class: (.+)/.exec(rawText)?.[1].trim();
      return own && own !== ITEM_CLASS_PLACEHOLDER
        ? own
        : CLASS_NAMES.get(category!);
    }),
  ],
  [
    "Rarity",
    (condition, item) => {
      // the tooltip does not name the rarity: a screen read guesses it
      const rarity = isScreenRead(item) ? undefined : item.rarity;
      return compareNumber(
        condition,
        rarity && RARITIES.indexOf(rarity),
        (value) => {
          const rank = RARITIES.indexOf(value as ItemRarity);
          return rank === -1 ? NaN : rank;
        },
      );
    },
  ],
  ["ItemLevel", number((item) => item.itemLevel)],
  [
    "Quality",
    // the game writes the line only from 1 % on
    number(
      (item) =>
        item.quality ?? (item.rarity && hasAllLines(item) ? 0 : undefined),
    ),
  ],
  ["Sockets", number((item) => item.augmentSockets?.current)],
  ["StackSize", number((item) => item.stackSize?.value)],
  ["WaystoneTier", number((item) => item.mapTier)],
  [
    "Corrupted",
    state((item) =>
      // the parser also marks "Unmodifiable" items as corrupted
      item.isUnmodifiable ? undefined : hasLine(item, item.isCorrupted),
    ),
  ],
  ["Mirrored", state((item) => hasLine(item, item.isMirrored))],
  [
    "Identified",
    state((item) => {
      const unidentified = hasLine(item, item.isUnidentified);
      return unidentified === undefined ? undefined : !unidentified;
    }),
  ],
]);

/** The conditions of the block that cannot be checked, or null when the item does not match. */
function uncheckedOf(block: FilterBlock, item: ParsedItem): string[] | null {
  const unchecked = new Set<string>();
  for (const condition of block.conditions) {
    const verdict = CHECKS.get(condition.keyword)?.(condition, item);
    if (verdict === false) return null;
    if (verdict === undefined) unchecked.add(condition.keyword);
  }
  return [...unchecked];
}

/**
 * The block that decides whether the game shows the item: the first that
 * matches without Continue, otherwise the last that matches with it.
 */
export function matchFilter(
  blocks: FilterBlock[],
  item: ParsedItem,
): FilterMatch {
  let rule: FilterBlock | undefined;
  let maybe: FilterMatch["maybe"] = [];
  for (const block of blocks) {
    const unchecked = uncheckedOf(block, item);
    if (!unchecked) continue;
    if (unchecked.length) {
      maybe.push({ block, unchecked });
      continue;
    }
    rule = block;
    // this block overrules the earlier ones that let the matching go on
    maybe = maybe.filter((earlier) => !earlier.block.continues);
    if (!block.continues) break;
  }
  return { rule, maybe };
}
