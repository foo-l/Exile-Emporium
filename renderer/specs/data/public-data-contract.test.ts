import fnv1a from "@sindresorhus/fnv1a";
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import type { BaseType, Stat, StatOrGroup } from "@/assets/data";
import type { TierData } from "@/web/price-check/filters/tier-ladder";

// What src/assets/data/index.ts and make-index-files.mjs expect of the
// shipped data, whoever generated it.

const DATA = path.resolve(__dirname, "../../public/data");
const LANGUAGES = fs
  .readdirSync(DATA, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

type Strings = Record<string, unknown>;
const STRINGS: Record<string, Strings> = {};
for (const lang of LANGUAGES) {
  STRINGS[lang] = (
    await import(/* @vite-ignore */ path.join(DATA, lang, "client_strings.js"))
  ).default;
}

// Known exceptions, listed exactly so that a new one still fails.
// The game's Words table has no name for these five uniques.
const NAMELESS_ITEMS = [
  "UNIQUE Plate Belt",
  "UNIQUE Ring",
  "UNIQUE Ring",
  "UNIQUE Ring",
  "UNIQUE Burnished Gauntlets",
  "UNIQUE Runemastered Burnished Gauntlets",
  "UNIQUE Rusted Greathelm",
  "UNIQUE Runemastered Rusted Greathelm",
  "UNIQUE Shaman Mantle",
  "UNIQUE Runemastered Shaman Mantle",
  "UNIQUE Full Plate",
  "UNIQUE Runemastered Full Plate",
  "UNIQUE Wayfarer Jacket",
  "UNIQUE Runemastered Wayfarer Jacket",
];
const NULL_TRADE_IDS = [
  "Grants Skill: Parry",
  "Grants Skill: Raise Shield",
  "Grants Skill: Spear Throw",
  "Has Logbook Faction: Black Scythe Mercenaries",
  "Has Logbook Faction: Druids of the Broken Circle",
  "Has Logbook Faction: Expedition of Aldur",
  "Has Logbook Faction: Knights of the Sun",
  "Has Logbook Faction: Order of the Chalice",
];
// es and th MODIFIER_LINE also read a second type after the name.
const SHAPE_DIFFERENCES: Record<string, Record<string, string>> = {
  es: { MODIFIER_LINE: "RegExp(name,rank,tier,type,type2)" },
  th: { MODIFIER_LINE: "RegExp(name,rank,tier,type,type2)" },
};

describe("the modifier tiers (tiers.json)", () => {
  const tiers = JSON.parse(
    fs.readFileSync(path.join(DATA, "tiers.json"), "utf8"),
  ) as TierData;

  it("every index leads to a ladder", () => {
    expect(tiers.version).toMatch(/^\d+(\.\d+)+$/);
    expect(
      Object.values(tiers.bases).filter((group) => !tiers.groups[group]),
    ).toEqual([]);
    expect(
      tiers.groups
        .flatMap((group) => Object.values(group))
        .filter((ladder) => !tiers.ladders[ladder]),
    ).toEqual([]);
  });

  it("a ladder has at least two tiers, the highest item level first", () => {
    const wrong = tiers.ladders.filter(
      (ladder) =>
        ladder.length < 2 ||
        ladder.some(([level], i) => i > 0 && level >= ladder[i - 1][0]) ||
        ladder.some(([, ranges]) => ranges.some(([low, high]) => low > high)),
    );
    expect(wrong).toEqual([]);
  });

  it("what an estimate must leave out names keys and bases of the file", () => {
    expect(tiers.unsure).toHaveLength(tiers.groups.length);
    expect(
      tiers.unsure.flatMap((keys, i) =>
        keys.filter((key) => !(key in tiers.groups[i])),
      ),
    ).toEqual([]);
    expect(
      Object.entries(tiers.implicits).filter(
        ([name, ids]) =>
          !ids.every((id) =>
            Object.keys(tiers.groups[tiers.bases[name]]).some((key) =>
              key.endsWith(` ${id}`),
            ),
          ),
      ),
    ).toEqual([]);
  });

  it("every base and stat id is in the item and stat data", () => {
    const items = new Set(
      read("en", "items")
        .trim()
        .split("\n")
        .map((line) => (JSON.parse(line) as BaseType).refName),
    );
    const ids = new Set(flatStats("en").map((stat) => stat.id));
    expect(Object.keys(tiers.bases).filter((name) => !items.has(name))).toEqual(
      [],
    );
    expect(
      tiers.groups
        .flatMap((group) => Object.keys(group))
        .filter((key) => !ids.has(key.replace(/^(prefix|suffix) /, ""))),
    ).toEqual([]);
  });
});

function read(lang: string, file: "items" | "stats") {
  return fs.readFileSync(path.join(DATA, lang, `${file}.ndjson`), "utf8");
}

const parsed = new Map<string, unknown[]>();
function records<T>(lang: string, file: "items" | "stats"): T[] {
  const key = `${lang}/${file}`;
  if (!parsed.has(key)) {
    parsed.set(
      key,
      read(lang, file)
        .trimEnd()
        .split("\n")
        .map((line) => JSON.parse(line)),
    );
  }
  return parsed.get(key) as T[];
}

function flatStats(lang: string): Stat[] {
  return records<StatOrGroup>(lang, "stats").flatMap((line) =>
    "stats" in line ? line.stats : [line],
  );
}

function hashCollisions(texts: string[]) {
  const seen = new Map<bigint, string>();
  const collisions: string[][] = [];
  for (const text of texts) {
    const hash = fnv1a(text, { size: 32 });
    const other = seen.get(hash);
    if (other === undefined) seen.set(hash, text);
    else if (other !== text) collisions.push([other, text]);
  }
  return collisions;
}

function shape(strings: Strings) {
  return Object.fromEntries(
    Object.entries(strings).map(([key, value]) => {
      if (Array.isArray(value)) return [key, "array"];
      if (!(value instanceof RegExp)) return [key, typeof value];
      const groups = [...value.source.matchAll(/\(\?<(\w+)>/g)].map(
        (m) => m[1],
      );
      return [key, `RegExp(${groups.sort().join(",")})`];
    }),
  );
}

// A requirements line for each attribute word in the language's own pattern.
function requirementLines(strings: Strings) {
  const source = (strings.REQUIRES_LINE as RegExp).source;
  const level = /\(\?:([^[]+)\[\^\\d,\]\*\(\?<level>/.exec(source)![1];
  const words = Object.fromEntries(
    [
      ...source.matchAll(/\(\?<(str|dex|int)>\\d\+\)\[\^\\d,\]\*\(([^)]*)\)/g),
    ].map((m) => [m[1], [...new Set(m[2].split("|").map((w) => w.trim()))]]),
  );
  const start = `${strings.REQUIRES}${level} 45, 50 `;
  return ["str", "dex", "int"].flatMap((attr) =>
    words[attr].flatMap((word) => [
      { attr, line: `${start}${word}`, int: undefined },
      ...(attr === "int"
        ? []
        : [{ attr, line: `${start}${word}, 30 ${words.int[0]}`, int: "30" }]),
    ]),
  );
}

function expectRequirement(
  strings: Strings,
  { attr, line, int }: ReturnType<typeof requirementLines>[number],
) {
  expect(line.match(strings.REQUIRES_LINE as RegExp)?.groups).toMatchObject({
    level: "45",
    [attr]: "50",
    ...(int && { int }),
  });
}

it("has one data folder per language in main/ocr-languages.json", () => {
  const ocr = JSON.parse(
    fs.readFileSync(
      path.resolve(DATA, "../../../main/ocr-languages.json"),
      "utf8",
    ),
  );

  expect(LANGUAGES).toEqual(Object.keys(ocr.languages).sort());
  expect(LANGUAGES).not.toContain("it");
});

describe.each(LANGUAGES)("%s", (lang) => {
  const strings = STRINGS[lang];

  it.each(["items", "stats"] as const)(
    "%s.ndjson has one JSON record per line and ends with a newline",
    (file) => {
      const text = read(lang, file);
      const lines = text.slice(0, -1).split("\n");

      expect(text.endsWith("\n")).toBe(true);
      expect(text).not.toContain("\r");
      expect(lines).not.toContain("");
      expect(
        lines.filter((line) => {
          try {
            JSON.parse(line);
            return false;
          } catch {
            return true;
          }
        }),
      ).toEqual([]);
    },
  );

  it("items.ndjson holds the text the item loader searches for", () => {
    const text = read(lang, "items");

    for (const search of [
      '": "GEM"',
      '": "UNIQUE"',
      '": "ITEM"',
      '"tradeTag":',
    ])
      expect(text).toContain(search);
  });

  it("every item has a name and refName except the known nameless uniques", () => {
    const nameless = records<BaseType>(lang, "items").filter(
      (item) =>
        typeof item.name !== "string" || typeof item.refName !== "string",
    );

    expect(
      nameless.map((item) => `${item.namespace} ${item.unique?.base}`),
    ).toEqual(NAMELESS_ITEMS);
  });

  it("keeps items with the same namespace and refName on adjacent lines", () => {
    const keys = records<BaseType>(lang, "items").map(
      (item) => `${item.namespace}::${item.refName}`,
    );
    const seen = new Set<string>();
    const split = keys.filter((key, i) => {
      const again = key !== keys[i - 1] && seen.has(key);
      seen.add(key);
      return again;
    });

    expect(split).toEqual([]);
  });

  it("has the same items as en", () => {
    const keys = (l: string) =>
      new Set(
        records<BaseType>(l, "items").map(
          (item) => `${item.namespace}::${item.refName}`,
        ),
      );
    const en = keys("en");
    const own = keys(lang);

    expect({
      missing: [...en].filter((key) => !own.has(key)),
      extra: [...own].filter((key) => !en.has(key)),
    }).toEqual({ missing: [], extra: [] });
  });

  it("every stat has matchers, a better value and trade ids", () => {
    const stats = flatStats(lang);
    const invalid = stats.filter(
      (stat) =>
        !stat.matchers.length ||
        stat.matchers.some((m) => typeof m.string !== "string") ||
        ![-1, 0, 1].includes(stat.better) ||
        typeof stat.trade.ids !== "object" ||
        Array.isArray(stat.trade.ids),
    );

    expect(invalid.map((stat) => stat.ref)).toEqual([]);
    expect(
      stats
        .filter((stat) => stat.trade.ids === null)
        .map((stat) => stat.ref)
        .sort(),
    ).toEqual(NULL_TRADE_IDS);
  });

  // STAT_BY_REF_V2 returns the line the hash points at without checking its ref.
  it("no two stat refs or matcher texts share an fnv1a-32 hash", () => {
    const stats = flatStats(lang);
    const matchers = stats.flatMap((stat) =>
      stat.matchers.flatMap((m) =>
        m.advanced ? [m.string, m.advanced] : [m.string],
      ),
    );

    expect(hashCollisions(stats.map((stat) => stat.ref))).toEqual([]);
    expect(hashCollisions(matchers)).toEqual([]);
  });

  it("client_strings.js has en's keys, with the same kinds and regex groups", () => {
    expect(shape(strings)).toEqual({
      ...shape(STRINGS.en),
      ...SHAPE_DIFFERENCES[lang],
    });
  });

  it("MODIFIER_LINE reads a tier 1 prefix header built from its own strings", () => {
    const pattern = strings.MODIFIER_LINE as RegExp;
    const prefix = strings.PREFIX_MODIFIER as string;
    const tierLabel = /\\\(([^(]*)\(\?<tier>/
      .exec(pattern.source)![1]
      .replaceAll("\\", "");
    // French wraps the name in « », and its PREFIX_MODIFIER ends with «.
    const name = prefix.endsWith("«") ? " Name »" : ' "Name"';

    expect(
      `${prefix}${name} (${tierLabel}1)`.match(pattern)?.groups,
    ).toMatchObject({ type: prefix, name: "Name", tier: "1" });
  });

  it.each(requirementLines(strings))(
    "REQUIRES_LINE reads $line",
    (requirement) => {
      expectRequirement(strings, requirement);
    },
  );
});
