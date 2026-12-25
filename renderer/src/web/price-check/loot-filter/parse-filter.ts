export type Operator = "=" | "==" | "!" | "<" | "<=" | ">" | ">=";

export interface Condition {
  /** What stands first in the line; for a line that cannot be read, its start. */
  keyword: string;
  operator: Operator;
  values: string[];
}

export interface FilterBlock {
  /** Counted from 1, as text editors do. */
  line: number;
  /** Import stands for the rules of another file, which the app does not read. */
  kind: "Show" | "Hide" | "Minimal" | "Import";
  continues: boolean;
  conditions: Condition[];
  /** The block as it stands in the file. */
  text: string;
}

export interface LootFilter {
  blocks: FilterBlock[];
  /** Numbers of the lines that belong to no block and are none. */
  skipped: number[];
}

export const MAX_BLOCKS = 20_000;
// a rule can list hundreds of base types in one line
export const MAX_LINE_LENGTH = 20_000;
const MAX_UNREAD_LENGTH = 40;

const KEYWORD = /^[A-Za-z]{1,40}$/;
const KINDS = new Set(["Show", "Hide", "Minimal"]);

// The lines that only change how an item looks and sounds
// (https://www.pathofexile.com/item-filter/about).
const ACTIONS = new Set([
  "SetBackgroundColor",
  "SetBorderColor",
  "SetTextColor",
  "SetFontSize",
  "PlayAlertSound",
  "PlayAlertSoundPositional",
  "CustomAlertSound",
  "CustomAlertSoundOptional",
  "DisableDropSound",
  "EnableDropSound",
  "DisableDropSoundIfAlertSound",
  "EnableDropSoundIfAlertSound",
  "MinimapIcon",
  "PlayEffect",
]);

/** The words of a line without its comment, quotes removed; null when it cannot be read. */
function wordsOf(line: string): string[] | null {
  if (line.length > MAX_LINE_LENGTH) return null;
  const words: string[] = [];
  for (const [token] of line.matchAll(/"[^"]*"|#|"|[^\s"#]+/g)) {
    if (token === "#") break;
    if (token === '"') return null;
    words.push(token.startsWith('"') ? token.slice(1, -1) : token);
  }
  return words;
}

/** A line no item can be checked against: it must not count as fulfilled. */
const unread = (line: string): Condition => ({
  keyword: line.trim().slice(0, MAX_UNREAD_LENGTH),
  operator: "=",
  values: [],
});

function conditionOf([keyword, ...values]: string[]): Condition {
  // the operator can stand against its value: >=65
  const [sign, operator = "="] = /^(==|!=?|[<>]=?|=)?/.exec(values[0] ?? "")!;
  const rest = (values[0] ?? "").slice(sign.length);
  return {
    keyword,
    operator: (operator === "!=" ? "!" : operator) as Operator,
    values: [...(rest ? [rest] : []), ...values.slice(1)],
  };
}

export function parseFilter(text: string): LootFilter {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const blocks: FilterBlock[] = [];
  const skipped: number[] = [];
  let block: FilterBlock | undefined;
  let last = 0; // index of the newest line of `block`
  const close = () => {
    if (block) block.text = lines.slice(block.line - 1, last + 1).join("\n");
  };

  for (const [index, line] of lines.entries()) {
    const words = wordsOf(line);
    if (words?.length === 0) continue;
    const first = words?.[0] ?? "";

    if (KINDS.has(first) || first === "Import") {
      const full = blocks.length === MAX_BLOCKS;
      close();
      last = index;
      block = {
        line: index + 1,
        kind: first as FilterBlock["kind"],
        continues: false,
        conditions:
          full || first === "Import" || words!.length > 1 ? [unread(line)] : [],
        text: "",
      };
      blocks.push(block);
      // shortcut: rules past the limit are not read, raise it if a real filter gets there
      if (full) break;
      continue;
    }
    if (!block || block.kind === "Import") {
      skipped.push(index + 1);
      continue;
    }
    last = index;
    if (first === "Continue") block.continues = true;
    else if (!words || !KEYWORD.test(first)) {
      block.conditions.push(unread(line));
    } else if (!ACTIONS.has(first)) {
      block.conditions.push(conditionOf(words));
    }
  }
  close();
  return { blocks, skipped };
}
