import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

// The fork shows its own name; an upstream sync can bring the old one back.
const OLD_NAME = /Exiled Exchange|\bEE2\b|流亡交易所/;
const RENDERER = path.resolve(__dirname, "..");
const DATA = path.join(RENDERER, "public/data");
const FILES = [
  "index.html",
  ...fs
    .readdirSync(DATA, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `public/data/${entry.name}/app_i18n.json`),
];

describe("the app shows the fork's name", () => {
  it.each(FILES)("%s", (file) => {
    const lines = fs
      .readFileSync(path.join(RENDERER, file), "utf8")
      .split("\n")
      .filter((line) => OLD_NAME.test(line));
    expect(lines).toEqual([]);
  });
});
