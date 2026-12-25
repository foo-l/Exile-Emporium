import { STASH_SEARCH_LIMIT } from "@/web/stash-search/defaults";
import { FilterTag, type StatFilter } from "./interfaces";

// rows that are no modifier line of the item: sums, computed values,
// exclusions, and augments added in the editor
const NOT_A_LINE = [
  FilterTag.Pseudo,
  FilterTag.Property,
  FilterTag.Not,
  FilterTag.AddedAugment,
];

// a number with its sign and percent, a line break, or a character with a
// meaning in the game's search
const BETWEEN_WORDS = /[+-]?(?:#|\d+(?:[.,]\d+)?)\s*%?|[\n"\\|(){}[\]*+?^$]/;

function wordsOf(text: string): string[] {
  return text
    .split(BETWEEN_WORDS)
    .map((part) => part.trim())
    .filter((part) => /\p{L}/u.test(part));
}

/** Quoted terms with a space between them: the game shows the items that match all. */
function joinTerms(lines: string[][]): string {
  const terms = [...new Set(lines.flat())];
  return terms
    .filter((term) => !terms.some((t) => t !== term && t.includes(term)))
    .map((term) => `"${term}"`)
    .join(" ");
}

/** A row that stands for one modifier line the item has. */
export const isItemLine = (stat: StatFilter): boolean =>
  !NOT_A_LINE.includes(stat.tag) && !stat.picked;

/** A text for the game's stash search that finds items with every ticked modifier. */
export function stashTextOf(stats: readonly StatFilter[]) {
  const ticked = stats.filter((stat) => !stat.disabled);
  let lines = ticked
    .filter(isItemLine)
    .map((stat) => wordsOf(stat.text))
    .filter((words) => words.length);
  while (joinTerms(lines).length > STASH_SEARCH_LIMIT) {
    lines = lines.slice(0, -1);
  }
  return { text: joinTerms(lines), leftOut: ticked.length - lines.length };
}
