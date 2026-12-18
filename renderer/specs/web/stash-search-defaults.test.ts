import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  columnsOf,
  DUMP_SORTING,
  MAP_ROLLING,
} from "@/web/stash-search/defaults";

const data = (file: string) =>
  fs
    .readFileSync(path.join(__dirname, "../../public/data/en", file), "utf8")
    .toLowerCase();

/** The plain texts of a search: without quotes, negation and escapes, one per alternative. */
function phrases(text: string): string[] {
  const inner = text.replace(/^!/, "").replaceAll('"', "");
  const group = /^(.*)\((.*)\)$/.exec(inner);
  const parts =
    group && group[2].includes("|")
      ? group[2].split("|").map((part) => group[1] + part)
      : inner.split("|");
  return parts.map((part) =>
    part
      .replace(/\\(.)/g, "$1")
      .replace(/ 1\[56\]\)$/, "")
      .replace(/: [+S]$/, ":")
      .toLowerCase(),
  );
}

describe("the shipped stash searches", () => {
  // the game's search ignores case; stats are modifier texts, client strings
  // are labels, and the copied items of the parser tests have the values
  const known =
    data("stats.ndjson") +
    data("client_strings.js") +
    fs
      .readFileSync(path.join(__dirname, "../Parser/items.ts"), "utf8")
      .toLowerCase();

  it.each([
    ["Map rolling", MAP_ROLLING()],
    ["Dump sorting", DUMP_SORTING()],
  ])("of %s use words the game data has", (_, list) => {
    const searches = list.filter((entry) => entry.text);
    const unknown = searches
      .flatMap((entry) => phrases(entry.text))
      .filter((phrase) => !known.includes(phrase));

    expect(searches.length).toBeGreaterThan(25);
    expect(unknown).toEqual([]);
  });

  it.each([
    ["Map rolling", MAP_ROLLING()],
    ["Dump sorting", DUMP_SORTING()],
  ])(
    "of %s have a name, a unique id and fit the game's search box",
    (_, list) => {
      expect(new Set(list.map((entry) => entry.id)).size).toBe(list.length);
      for (const entry of list) {
        expect(entry.name).not.toBe("");
        expect(entry.text.length).toBeLessThanOrEqual(250);
      }
    },
  );

  it("stand in columns of at most 14 rows, each under its heading", () => {
    for (const list of [MAP_ROLLING(), DUMP_SORTING()]) {
      const columns = columnsOf(list);
      expect(columns.length).toBeGreaterThan(2);
      for (const column of columns) {
        expect(column[0].text).toBe("");
        expect(column.length).toBeLessThanOrEqual(14);
      }
    }
  });
});

describe("columns of a stash search", () => {
  const entry = (id: number, name: string, text: string) => ({
    id,
    name,
    text,
    hotkey: null,
  });

  it("a list without headings is one column", () => {
    const list = [entry(1, "", "Currency"), entry(2, "", "Jewel")];
    expect(columnsOf(list)).toEqual([list]);
  });

  it("an entry without a search text starts a column", () => {
    const list = [
      entry(1, "", "Currency"),
      entry(2, "Maps", ""),
      entry(3, "", "Waystone"),
      entry(4, "Gear", " "),
    ];
    expect(columnsOf(list).map((column) => column.map((e) => e.id))).toEqual([
      [1],
      [2, 3],
      [4],
    ]);
  });

  it("no entries, no columns", () => {
    expect(columnsOf([])).toEqual([]);
  });
});
