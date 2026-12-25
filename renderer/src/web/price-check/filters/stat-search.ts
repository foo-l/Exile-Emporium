import { STATS_ITERATOR } from "@/assets/data";
import type { Stat } from "@/assets/data/interfaces";
import { fold } from "@/parser/ocr-match";
import { FilterTag, INTERNAL_TRADE_IDS, StatFilter } from "./interfaces";
import { isItemLine } from "./stash-text";

/** One line of the search: a stat as one kind of modifier, as the trade site lists them. */
export interface StatChoice {
  stat: Stat;
  /** a ModifierType, which is also the key of the tag's text (`filters.tag_<type>`) */
  type: string;
  text: string;
  tradeId: string[];
  /** the item's own stat, where a stat of the character has the same text and kind */
  local?: true;
}

export const STAT_SEARCH_LIMIT = 50;

// the kinds of modifier, in the order of the results (the trade site's order)
export const STAT_KINDS = [
  "pseudo",
  "explicit",
  "implicit",
  "fractured",
  "desecrated",
  "rune",
  "enchant",
  "crafted",
  "skill",
  "sanctum",
];

interface IndexEntry {
  choice: StatChoice;
  folded: string;
}

// a language switch replaces STATS_ITERATOR, and with it the index
let index: { source: typeof STATS_ITERATOR; entries: IndexEntry[] } | undefined;

function entriesOf(stat: Stat): IndexEntry[] {
  // an option stat needs a choice of the trade site, a "reduced" wording a turned sign
  const matcher = stat.matchers.find((m) => !m.negate);
  if (!matcher || stat.trade?.option || !stat.trade?.ids) return [];
  const folded = fold(matcher.string);
  return Object.entries(stat.trade.ids)
    .filter(([, tradeId]) => tradeId.length)
    .map(([type, tradeId]) => ({
      choice: { stat, type, text: matcher.string, tradeId },
      folded,
    }));
}

// The data has no "(Local)" in its texts, so the game's stat id tells the two
// apart. shortcut: twins that are not a local and a global stat (some twenty
// texts) stay two equal lines, until dataParser writes what the trade site calls them
function markLocalTwins(entries: IndexEntry[]): void {
  const isLocal = ({ choice }: IndexEntry) =>
    choice.stat.id?.startsWith("local_") === true;
  const groups = new Map<string, IndexEntry[]>();
  for (const entry of entries) {
    const key = `${entry.choice.type}/${entry.choice.text}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  for (const twins of groups.values()) {
    const local = twins.filter(isLocal);
    if (local.length === twins.length) continue;
    for (const entry of local) entry.choice.local = true;
  }
}

function allEntries(): IndexEntry[] {
  if (index?.source !== STATS_ITERATOR) {
    const entries: IndexEntry[] = [];
    for (const statOrGroup of STATS_ITERATOR('"matchers"')) {
      const stats = "stats" in statOrGroup ? statOrGroup.stats : [statOrGroup];
      entries.push(...stats.flatMap(entriesOf));
    }
    // by kind, and in a kind the shortest text first: the closest match of what was typed
    entries.sort(
      (a, b) =>
        STAT_KINDS.indexOf(a.choice.type) - STAT_KINDS.indexOf(b.choice.type) ||
        a.choice.text.length - b.choice.text.length,
    );
    markLocalTwins(entries);
    index = { source: STATS_ITERATOR, entries };
  }
  return index.entries;
}

export interface StatSearchOptions {
  /** the trade ids the list already has: they are not offered again */
  taken?: ReadonlySet<string>;
  /** the kind listed before the others: the kind of the row that changes */
  first?: string;
  /** the name of each kind as the interface shows it; a word may be the start of one */
  labels?: Readonly<Record<string, string>>;
  limit?: number;
}

/**
 * The stats that have every word of `query` in their text or as the start of
 * their kind's name ("life implicit"), without case, accents and punctuation.
 */
export function searchStats(
  query: string,
  {
    taken,
    first,
    labels = {},
    limit = STAT_SEARCH_LIMIT,
  }: StatSearchOptions = {},
): StatChoice[] {
  const words = query.split(/\s+/).map(fold).filter(Boolean);
  if (!words.length) return [];
  const kindNames = new Map(
    Object.entries(labels).map(([type, label]) => [type, fold(label)]),
  );
  const matches = ({ choice, folded }: IndexEntry) =>
    !taken?.has(choice.tradeId[0]) &&
    words.every(
      (word) =>
        folded.includes(word) || kindNames.get(choice.type)?.startsWith(word),
    );
  const found: StatChoice[] = [];
  for (const wanted of [true, false]) {
    for (const entry of allEntries()) {
      if (found.length >= limit) return found;
      if ((entry.choice.type === first) === wanted && matches(entry)) {
        found.push(entry.choice);
      }
    }
  }
  return found;
}

/** Only a row that is one plain modifier: the others are built from several fields. */
export function canChangeStat(filter: StatFilter): boolean {
  return (
    filter.tag !== FilterTag.Property &&
    !INTERNAL_TRADE_IDS.includes(filter.tradeId[0]) &&
    filter.option == null &&
    !filter.oils &&
    !filter.not &&
    // a changed row would leave the hidden list, with nothing to say why
    !filter.hidden
  );
}

/**
 * The row of a stat picked in the search. Without `replaced` the player adds a
 * stat the item does not have. With it the stat of that row changes (a line
 * read wrongly from the screen, say) and its number, limits and tick stay.
 */
export function pickedFilter(
  choice: StatChoice,
  replaced?: StatFilter,
): StatFilter {
  const { stat } = choice;
  // a turned sign belongs to the old stat's wording, so that number is not carried
  const carried =
    replaced?.roll &&
    !replaced.roll.isNegated &&
    !replaced.roll.tradeInvert &&
    !stat.trade.inverted
      ? replaced.roll
      : undefined;
  return {
    tradeId: choice.tradeId,
    statRef: stat.ref,
    text: choice.text,
    tag: choice.type as FilterTag,
    // tier, affix and quick values described the old modifier
    sources: [],
    roll: !choice.text.includes("#")
      ? undefined
      : {
          // NaN: no value of the item, so the row prints "#" and compares nothing
          value: carried?.value ?? NaN,
          min: carried?.min,
          max: carried?.max,
          default: carried?.default ?? { min: NaN, max: NaN },
          dp: Boolean(carried?.dp || stat.dp),
          isNegated: false,
          tradeInvert: stat.trade.inverted,
          ...(carried?.broadened ? { broadened: carried.broadened } : {}),
        },
    disabled: replaced?.disabled ?? false,
    // an added stat, or one in place of a row that was no line of the item
    ...(replaced && isItemLine(replaced) ? {} : { picked: true as const }),
  };
}
