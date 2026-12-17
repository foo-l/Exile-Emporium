import { ItemRarity } from "./ParsedItem";
import { lastModifier, readItemLines, type BodyLine } from "./ocr-text";

/** The headings of the text the user reviews, in the language of the interface. */
export interface OcrHeadings {
  name: string;
  base: string;
  properties: string;
  modifiers: string;
  unread: string;
}

/**
 * The item text with its misread lines corrected from the game data and each
 * line under a heading, in an order that shows what is missing. Formatting it
 * again, or after an edit, sorts the lines anew.
 */
export function formatOcrText(
  text: string,
  rarity: ItemRarity | undefined,
  headings: OcrHeadings,
): string {
  const { header, body } = readItemLines(text, rarity);
  const hasBase = rarity === ItemRarity.Rare || rarity === ItemRarity.Unique;
  const [name = "", base = ""] = header ?? [];
  const lastProperty = header
    ? body
        .map((line) => line.recognized && line.section !== "modifiers")
        .lastIndexOf(true)
    : -1;
  const textOf = (belongs: (line: BodyLine, i: number) => boolean) =>
    body.filter(belongs).map((line) => line.text);
  const isProperty = (line: BodyLine, i: number) =>
    line.section !== "modifiers" && (line.recognized || i < lastProperty);

  const sections: Array<[heading: string, lines: string[]]> = [
    // the base type stands for a name that was not read
    [headings.name, [hasBase && name === base ? "" : name]],
    ...(hasBase ? [[headings.base, [base]] satisfies [string, string[]]] : []),
    [headings.properties, textOf(isProperty)],
    [
      headings.modifiers,
      textOf((line) => line.section === "modifiers" && line.recognized),
    ],
    [
      headings.unread,
      textOf((line, i) => !line.recognized && !isProperty(line, i)),
    ],
  ];
  return sections
    .filter(([, lines]) => lines.length)
    .map(([heading, lines]) => [`[${heading}]`, ...lines].join("\n"))
    .join("\n\n");
}

/**
 * How many modifiers were read, and how many lines look like one that was not:
 * they stand between modifiers, or follow the last one and hold a number. The
 * first line without a number ends them: below it come help and other texts.
 */
export function unreadModifiers(
  text: string,
  rarity: ItemRarity | undefined,
): { read: number; unread: number } {
  const { body } = readItemLines(text, rarity);
  const below = lastModifier(body) + 1;
  const end = body.findIndex((line, i) => i >= below && !/\d/.test(line.text));
  const modifiers = body
    .slice(0, end === -1 ? body.length : end)
    .filter((line) => line.section === "modifiers");
  const read = modifiers.filter((line) => line.recognized).length;
  return { read, unread: modifiers.length - read };
}
