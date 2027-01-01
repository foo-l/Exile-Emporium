import { err, ok, type Result } from "neverthrow";
import {
  CATALYST_TO_TAG,
  CLIENT_STRINGS as _$,
  ITEM_BY_REF,
} from "@/assets/data";
import { parseClipboard } from "@/parser";
import {
  AUGMENT_LINE,
  ENCHANT_LINE,
  IMPLICIT_LINE,
  LINE_SUFFIXES,
} from "@/parser/advanced-mod-desc";
import { magicBasetype } from "@/parser/magic-name";
import { ModifierType } from "@/parser/modifiers";
import { tryParseTranslation } from "@/parser/stat-translations";
import { AppConfig } from "@/web/Config";
import { slotOf, type EquipmentSlot, type WornItem } from "./worn-items";

// Reads the worn gear out of a build code of Path of Building for PoE 2. The
// format is the one its ImportTab.lua, ItemsTab.lua and Item.lua write. The
// code is text from a stranger: it is only read, and its size is limited.

const MAX_SIZE = 2 * 1024 * 1024;
const MAX_ITEM_LENGTH = 20_000;
const MAX_LINE_LENGTH = 500;
// the parser tries every combination of the rune lines
const MAX_RUNE_LINES = 12;
// every unknown line makes the parser try it with all the lines after it
const MAX_MODIFIER_LINES = 40;
// the game shows no more
const MAX_DECIMALS = 2;
const SECTION_BREAK = "--------";
// tags of Path of Building that the game data does not list for a catalyst
const EXTRA_CATALYST_TAGS: Record<string, string[]> = {
  defences_catalyst: ["defences"],
};

// what the author of a build wrote about the item, among its modifiers
const NOTE = /^===.*===$/;

const LINK = /^(\w+:\/\/|[\w-]+(\.[\w-]+)+\/)/;
const CODE = /^[\w-]+={0,2}$/;

/** The XML text of a build code, or the translation key of a refusal. */
export async function decodeBuildCode(
  code: string,
): Promise<Result<string, string>> {
  const text = code.trim();
  if (text.length > MAX_SIZE) return err("worn_item.import_too_long");
  if (LINK.test(text)) return err("worn_item.import_link");
  if (!CODE.test(text)) return err("worn_item.import_no_code");
  try {
    const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    const reader = new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"))
      .getReader();
    const decoder = new TextDecoder();
    let xml = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return ok(xml + decoder.decode());
      size += value.length;
      if (size > MAX_SIZE) {
        await reader.cancel();
        return err("worn_item.import_too_long");
      }
      xml += decoder.decode(value, { stream: true });
    }
  } catch {
    // atob and the stream throw on anything that is not such a code
    return err("worn_item.import_no_code");
  }
}

/** The slots read, in the order they are listed, by the name the build gives them. */
const SLOT_OF_NAME: Array<[name: string, slot: EquipmentSlot]> = [
  ["Weapon 1", "weapon"],
  ["Weapon 2", "offhand"],
  ["Helmet", "helmet"],
  ["Body Armour", "body"],
  ["Gloves", "gloves"],
  ["Boots", "boots"],
  ["Belt", "belt"],
  ["Amulet", "amulet"],
  ["Ring 1", "ring"],
  ["Ring 2", "ring"],
];

const TAG = /<(\/?)(\w+)((?:\s+\w+="[^"]*")*)\s*\/?>/g;

const ENTITIES: Record<string, string> = {
  lt: "<",
  gt: ">",
  amp: "&",
  apos: "'",
  quot: '"',
};

const decodeEntities = (text: string) =>
  text.replace(/&(lt|gt|amp|apos|quot);/g, (_, name) => ENTITIES[name]);

const attributesOf = (text: string) =>
  new Map(
    [...text.matchAll(/(\w+)="([^"]*)"/g)].map(([, key, value]) => [
      key,
      decodeEntities(value),
    ]),
  );

/** The items of the active item set; `raw` is missing when the slot is empty. */
export function equippedItems(
  xml: string,
): Result<Array<{ slot: EquipmentSlot; raw?: string }>, string> {
  const start = xml.indexOf("<Items");
  const end = xml.indexOf("</Items>", start);
  if (!/<PathOfBuilding2[\s>]/.test(xml) || start < 0 || end < 0) {
    return err("worn_item.import_no_build");
  }
  const block = xml.slice(start, end);

  let active: string | undefined;
  const items = new Map<string | undefined, string>();
  const sets: Array<{ id?: string; slots: Map<string | undefined, string> }> =
    [];
  for (const tag of block.matchAll(TAG)) {
    const [all, closing, element, attributes] = tag;
    if (closing) continue;
    const attribute = attributesOf(attributes);
    if (element === "Items") {
      active = attribute.get("activeItemSet");
    } else if (element === "Item") {
      const from = tag.index + all.length;
      const to = block.indexOf("<", from);
      const raw = block.slice(from, to < 0 ? undefined : to);
      items.set(attribute.get("id"), decodeEntities(raw).trim());
    } else if (element === "ItemSet") {
      sets.push({ id: attribute.get("id"), slots: new Map() });
    } else if (element === "Slot") {
      sets
        .at(-1)
        ?.slots.set(attribute.get("name"), attribute.get("itemId") ?? "");
    }
  }

  const set = sets.find(({ id }) => id === active) ?? sets[0];
  if (!set) return err("worn_item.import_no_items");
  return ok(
    SLOT_OF_NAME.map(([name, slot]) => ({
      slot,
      raw: items.get(set.slots.get(name)),
    })),
  );
}

const PROPERTIES: Record<string, () => string> = {
  "Armour": () => _$.ARMOUR,
  "Evasion": () => _$.EVASION,
  "Energy Shield": () => _$.ENERGY_SHIELD,
  "Runic Ward": () => _$.RUNIC_WARD,
  "Spirit": () => _$.BASE_SPIRIT,
};

const ROLL = /([+-]?)\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g;
const NUMBER = /\d+(?:\.\d+)?/g;
const OPPOSITE: Record<string, string> = {
  increased: "reduced",
  reduced: "increased",
  more: "less",
  less: "more",
};

const decimalsOf = (text: string) =>
  Math.min(
    MAX_DECIMALS,
    Math.max(
      0,
      ...(text.match(NUMBER) ?? []).map((n) => n.split(".")[1]?.length ?? 0),
    ),
  );

/** "+(10-20)" at half its range is "+15". */
function rollLine(line: string, range: number): string {
  const rolledTo = (decimals: number) =>
    line
      .replace(ROLL, (_, sign: string, min: string, max: string) => {
        const roll = Number(min) + range * (Number(max) - Number(min));
        const value = Number((sign === "-" ? -roll : roll).toFixed(decimals));
        return `${sign === "+" && value >= 0 ? "+" : ""}${value}`;
      })
      .replace(
        /-(\d+(?:\.\d+)?%) (increased|reduced|more|less)\b/g,
        (_, value: string, word: string) => `${value} ${OPPOSITE[word]}`,
      );
  // some stats have decimals between two whole numbers
  const exact = rolledTo(2);
  const known = tryParseTranslation(
    { string: exact, unscalable: true },
    ModifierType.Explicit,
  );
  return known?.stat.dp ? exact : rolledTo(decimalsOf(line));
}

/** undefined: with several numbers the code does not say which of them change */
function scaleLine(
  line: string,
  factor: number,
  round: (value: number) => number,
): string | undefined {
  if (factor === 1) return line;
  if (!Number.isFinite(factor)) return undefined;
  if (line.match(NUMBER)?.length !== 1 && !/^Adds \S+ to \S+ /.test(line)) {
    return undefined;
  }
  const unit = 10 ** decimalsOf(line);
  return line.replace(NUMBER, (n) =>
    // 1e-6: 50 * 1.2 is not exactly 60 for every number
    String(round(Number(n) * factor * unit + 1e-6) / unit),
  );
}

/** The `{tag:value}` marks before a line, and the line without them. */
function readMarks(line: string) {
  const marks = new Map<string, string>();
  const text = line
    .replace(/\{(\w+):?([^{}]*)\}/g, (_, key: string, value: string) => {
      marks.set(key, value);
      return "";
    })
    .trim();
  return { marks, text };
}

type Marks = ReturnType<typeof readMarks>["marks"];

/** Whether a line belongs to the chosen version, base and variants of a unique. */
function variantCheck(specs: string[]): (marks: Marks) => boolean {
  const chosen = (name: RegExp) =>
    specs.flatMap((line) => {
      const [key, value] = line.split(": ");
      return name.test(key) ? [value] : [];
    });
  const versions = chosen(/^Selected Version$/);
  const bases = chosen(/^Selected Base Variant$/);
  const variants = chosen(/^Selected (Alt )?Variant( \w+)?$/).filter(
    (value) => !value.includes("="),
  );
  // "<group>=<variant>"
  const groups = chosen(/^Selected Variant Group$/);

  return (marks) => {
    const ids = (key: string) => marks.get(key)?.split(",");
    const among = (key: string, list: string[]) =>
      ids(key)?.some((id) => list.includes(id)) ?? true;
    return (
      among("version", versions) &&
      among("base", bases) &&
      (ids("group")?.some((group) =>
        ids("variant")?.some((id) => groups.includes(`${group}=${id}`)),
      ) ??
        among("variant", variants))
    );
  };
}

/** How much a line grows with the catalyst quality of the item. */
function catalystFactor(specs: string[]): (marks: Marks) => number {
  const spec = (name: string) =>
    specs.find((line) => line.startsWith(`${name}: `))?.split(": ")[1];
  const kind = ITEM_BY_REF("ITEM", `${spec("Catalyst")} Catalyst`)?.[0].tags;
  const tags = (
    kind?.flatMap((tag) => [
      ...(CATALYST_TO_TAG[tag] ?? []),
      ...(EXTRA_CATALYST_TAGS[tag] ?? []),
    ]) ?? []
  ).map((tag) => tag.toLowerCase().replaceAll(" ", "_"));
  const factor = 1 + Number(spec("CatalystQuality") ?? 20) / 100;
  return (marks) =>
    !marks.has("unscalable") &&
    marks
      .get("tags")
      ?.split(",")
      .some((tag) => tags.includes(tag))
      ? factor
      : 1;
}

/** The modifier lines as the game copies them, by section. */
// shortcut: "increased modifier magnitudes" of an item are not added to its
// other lines, which the code keeps without them; add them when players ask
function modifierSections(specs: string[], lines: string[], implicits: number) {
  const isChosen = variantCheck(specs);
  const factorOf = catalystFactor(specs);
  const sections = {
    enchant: [] as string[],
    rune: [] as string[],
    skill: [] as string[],
    implicit: [] as string[],
    explicit: [] as string[],
  };
  let dropped = 0;
  let lastRange: number | undefined;

  lines.forEach((line, idx) => {
    const { marks, text } = readMarks(line);
    // the second line of a modifier has no marks of its own
    if (marks.size) lastRange = undefined;
    if (marks.has("range")) lastRange = Number(marks.get("range"));
    if (!text || marks.has("disabled") || !isChosen(marks)) return;
    if (
      text === SECTION_BREAK ||
      LINE_SUFFIXES.some((suffix) => text.endsWith(suffix))
    ) {
      dropped += 1;
      return;
    }

    const hasRoll = text.search(ROLL) >= 0;
    const rolled = !hasRoll
      ? text
      : lastRange === undefined || !Number.isFinite(lastRange)
        ? undefined
        : rollLine(text, lastRange);
    const corrupted =
      rolled &&
      scaleLine(rolled, Number(marks.get("corruptedRange") ?? 1), Math.round);
    const result =
      corrupted && scaleLine(corrupted, factorOf(marks), Math.floor);
    if (!result) {
      dropped += 1;
    } else if (result.startsWith(_$.GRANTS_SKILL)) {
      sections.skill.push(result);
    } else if (marks.has("rune")) {
      sections.rune.push(result + AUGMENT_LINE);
    } else if (marks.has("enchant")) {
      sections.enchant.push(result + ENCHANT_LINE);
    } else if (idx < implicits) {
      sections.implicit.push(result + IMPLICIT_LINE);
    } else {
      const kind = ["fractured", "desecrated", "crafted"].find((mark) =>
        marks.has(mark),
      );
      sections.explicit.push(kind ? `${result} (${kind})` : result);
    }
  });
  return { sections, dropped };
}

/** The item as the text the game copies, and how many of its lines could not be turned into it. */
export function toItemText(
  raw: string,
): Result<{ text: string; dropped: number }, string> {
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line);
  const implicitsAt = lines.findIndex((line) => /^Implicits: \d+$/.test(line));
  const rarity = {
    NORMAL: _$.RARITY_NORMAL,
    MAGIC: _$.RARITY_MAGIC,
    RARE: _$.RARITY_RARE,
    UNIQUE: _$.RARITY_UNIQUE,
    RELIC: _$.RARITY_UNIQUE,
  }[lines[0]?.replace("Rarity: ", "").toUpperCase()];
  if (
    !rarity ||
    implicitsAt < 0 ||
    raw.length > MAX_ITEM_LENGTH ||
    lines.some((line) => line.length > MAX_LINE_LENGTH)
  ) {
    return err("worn_item.import_unreadable");
  }

  // a normal or magic item has its base type within its name
  const named = rarity !== _$.RARITY_NORMAL && rarity !== _$.RARITY_MAGIC;
  // some bases of the same name were told apart by a note in brackets
  const header = lines
    .slice(1, named ? 3 : 2)
    .map((line, idx) => (idx ? line.replace(/ \(.+\)$/, "") : line));
  const base = named ? header[1] : magicBasetype(header[0]);
  const category = base && ITEM_BY_REF("ITEM", base)?.[0].craftable?.category;
  if (!category) return err("worn_item.import_unknown");

  const specs = lines.slice(header.length + 1, implicitsAt);
  const states = [
    _$.MIRRORED,
    _$.SANCTIFIED,
    _$.CORRUPTED,
    _$.DOUBLE_CORRUPTED,
  ];
  const body = lines.slice(implicitsAt + 1);
  const { sections, dropped } = modifierSections(
    specs,
    // a class requirement is not one of the counted implicits
    body.filter(
      (line) =>
        !states.includes(line) &&
        !NOTE.test(line) &&
        !readMarks(line).text.startsWith("Requires Class "),
    ),
    Number(lines[implicitsAt].split(": ")[1]),
  );
  if (
    sections.rune.length > MAX_RUNE_LINES ||
    Object.values(sections).flat().length > MAX_MODIFIER_LINES
  ) {
    return err("worn_item.import_unreadable");
  }

  const properties = specs.flatMap((line) => {
    const [name, value] = line.split(": ");
    return Object.hasOwn(PROPERTIES, name) ? [PROPERTIES[name]() + value] : [];
  });
  const quality = specs.find((line) => line.startsWith("Quality: "));
  if (properties.length && quality) {
    properties.push(`${_$.QUALITY}+${quality.split(": ")[1]}%`);
  }

  const text = [
    [`${_$.ITEM_CLASS}${category}`, `${_$.RARITY}${rarity}`, ...header],
    properties,
    specs.filter((line) => /^Sockets: S( S)*$/.test(line)),
    specs.filter((line) => line.startsWith("Item Level: ")),
    ...Object.values(sections),
    ...body.filter((line) => states.includes(line)).map((line) => [line]),
  ]
    .filter((section) => section.length)
    .map((section) => section.join("\n"))
    .join(`\n${SECTION_BREAK}\n`);
  return ok({ text, dropped });
}

/** What the import found for one slot: an item, or the translation key of why not. */
export interface SlotImport {
  slot: EquipmentSlot;
  item?: WornItem;
  /** lines of the item that are not compared */
  unread?: number;
  reason?: string;
}

function importSlot(
  slot: EquipmentSlot,
  raw: string | undefined,
  time: number,
): SlotImport {
  if (!raw) return { slot, reason: "worn_item.import_empty" };
  const converted = toItemText(raw);
  if (converted.isErr()) return { slot, reason: converted.error };
  const { text, dropped } = converted.value;
  const parsed = parseClipboard(text);
  if (parsed.isErr()) {
    return {
      slot,
      reason:
        parsed.error === "item.unknown"
          ? "worn_item.import_unknown"
          : "worn_item.import_unreadable",
    };
  }
  // of two wielded weapons the app keeps one
  if (slotOf(parsed.value) !== slot) {
    return { slot, reason: "worn_item.import_other_slot" };
  }
  return {
    slot,
    item: { text, name: parsed.value.info.name, time },
    unread: dropped + parsed.value.unknownModifiers.length,
  };
}

/** The worn gear of a build code, one entry per slot and two for rings. */
export async function importBuild(
  code: string,
  time: number,
): Promise<Result<SlotImport[], string>> {
  // the item texts are English, and the parser reads one language at a time
  if (AppConfig().language !== "en") return err("worn_item.import_language");
  return (await decodeBuildCode(code))
    .andThen(equippedItems)
    .map((items) => items.map(({ slot, raw }) => importSlot(slot, raw, time)));
}
