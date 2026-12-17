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
  const { header, above, body } = readItemLines(text, rarity);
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
      [
        ...above,
        ...textOf((line, i) => !line.recognized && !isProperty(line, i)),
      ],
    ],
  ];
  return sections
    .filter(([, lines]) => lines.length)
    .map(([heading, lines]) => [`[${heading}]`, ...lines].join("\n"))
    .join("\n\n");
}

/**
 * What a read item lacks: "all" when no modifier was read, or the number of
 * lines that look like a modifier and were not recognized. Those stand between
 * modifiers, or follow the last known line and hold a number; the first line
 * without a number ends them, as below it come help and other texts.
 */
export function missingModifiers(
  text: string,
  rarity: ItemRarity | undefined,
): "all" | number {
  const { body } = readItemLines(text, rarity);
  const lastRead = lastModifier(body);
  const lastKnown = Math.max(
    lastRead,
    // requirements can be misread, and are known all the same
    body
      .map((line) => line.recognized || line.section === "ignored")
      .lastIndexOf(true),
  );
  const below = (lastRead === -1 ? lastKnown : lastRead) + 1;
  const end = body.findIndex((line, i) => i >= below && !/\d/.test(line.text));
  const until = end === -1 ? body.length : end;
  if (lastRead === -1) {
    // a normal item has no modifiers: its other lines show that it was read
    const isWhole = lastKnown !== -1 && until === below;
    return rarity === ItemRarity.Normal && isWhole ? 0 : "all";
  }
  return body
    .slice(0, until)
    .filter((line) => line.section === "modifiers" && !line.recognized).length;
}
