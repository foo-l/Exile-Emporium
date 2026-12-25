import { ItemRarity } from "./ParsedItem";
import { isAsRead } from "./ocr-match";
import {
  hasKnownLabel,
  isKnownName,
  readItemLines,
  readText,
  type SourceLine,
} from "./ocr-text";

/** What was read for the lines of a text the app has corrected. */
type Misread = ReadonlyMap<string, string>;

export interface LineMark {
  /** "sure" when the line is a known text of the game exactly as it was read. */
  mark: "sure" | "check";
  /** The places of its lines in the text: a modifier can take several. */
  at: number[];
  /** The line as the game copies it, when it is known. */
  text: string;
  read: string;
  /** Stands below the name and the base type, where a modifier can be. */
  inBody: boolean;
}

/**
 * Marks the lines of an item text. `misread` tells the lines that the app has
 * corrected before from those that were read as they are. Headings and blank
 * lines have no mark.
 */
export function markLines(
  itemText: string,
  rarity: ItemRarity | undefined,
  misread: Misread = new Map(),
): LineMark[] {
  const { source, bodyStart, above, header, body } = readItemLines(
    itemText,
    rarity,
  );
  const markOf = (
    lines: SourceLine[],
    text: string,
    known: boolean,
    inBody: boolean,
  ): LineMark => {
    const read = misread.get(text) ?? readText(lines);
    return {
      mark: known && isAsRead(read, text) ? "sure" : "check",
      at: lines.map((line) => line.at),
      text,
      read,
      inBody,
    };
  };

  const names = [...above, ...(header ?? [])];
  return [
    ...source
      .slice(0, bodyStart)
      .map((line, i) =>
        markOf([line], names[i], isKnownName(names[i], rarity), false),
      ),
    ...body.map(({ text, section, recognized, start, length }) =>
      markOf(
        source.slice(bodyStart + start, bodyStart + start + length),
        text,
        // any text with a colon passes for a property
        recognized && (section !== "properties" || hasKnownLabel(text)),
        true,
      ),
    ),
  ];
}

/** `misread` with the lines that laying the text out will correct. */
export const misreadLines = (
  itemText: string,
  rarity: ItemRarity | undefined,
  misread: Misread = new Map(),
): Misread =>
  new Map([
    ...misread,
    ...markLines(itemText, rarity, misread)
      .filter(({ read, text }) => !isAsRead(read, text))
      .map(({ read, text }): [string, string] => [text, read]),
  ]);

/** The text with `replacement` in the place of the lines `at`. */
export const replaceLines = (
  text: string,
  at: number[],
  replacement: string,
): string =>
  text
    .split("\n")
    .flatMap((line, i) =>
      i === at[0] ? [replacement] : at.includes(i) ? [] : [line],
    )
    .join("\n");
