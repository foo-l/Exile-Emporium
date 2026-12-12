export interface ParseError {
  name: string;
  message: string;
  rawText: string;
  format?: string[];
}

/** The error of the parser as the error box shows it: a title key and a help key. */
export function toParseError(error: string, rawText: string): ParseError {
  if (error.startsWith("item.wrong_language")) {
    const [name, gameLang, appLang] = error.split("|");
    return {
      name,
      message: `${name}_help`,
      rawText,
      format: [gameLang, appLang],
    };
  }
  return { name: error, message: `${error}_help`, rawText };
}
