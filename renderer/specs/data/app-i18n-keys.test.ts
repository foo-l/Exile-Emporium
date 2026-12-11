import fs from "fs";
import path from "path";
import { expect, it } from "vitest";
import gaps from "./app-i18n-gaps.json";

const DATA = path.resolve(__dirname, "../../public/data");

function keys(lang: string): Set<string> {
  const out = new Set<string>();
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "object" && v !== null) {
        walk(v as Record<string, unknown>, `${prefix}${k}.`);
      } else {
        out.add(`${prefix}${k}`);
      }
    }
  };
  walk(
    JSON.parse(fs.readFileSync(`${DATA}/${lang}/app_i18n.json`, "utf8")),
    "",
  );
  return out;
}

const english = keys("en");

// Fails when a language gains a gap, and when a listed gap is gone: after
// translating or after an upstream sync, update app-i18n-gaps.json.
it.each(Object.entries(gaps as Record<string, string[]>))(
  "%s: interface keys missing against English match the recorded list",
  (lang, recorded) => {
    const have = keys(lang);
    const missing = [...english].filter((k) => !have.has(k)).sort();
    expect(missing).toEqual([...recorded].sort());
  },
);

it("records a gap list for every language", () => {
  const langs = fs
    .readdirSync(DATA, { withFileTypes: true })
    .filter(
      (e) =>
        e.isDirectory() && fs.existsSync(`${DATA}/${e.name}/app_i18n.json`),
    )
    .map((e) => e.name)
    .filter((l) => l !== "en")
    .sort();
  expect(Object.keys(gaps).sort()).toEqual(langs);
});
