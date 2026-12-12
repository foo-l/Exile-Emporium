import { beforeAll, describe, expect, it } from "vitest";
import { init, STAT_BY_MATCH_STR_V2, STAT_BY_MATCH_STR } from "@/assets/data";
import type { Stat, StatMatcher } from "@/assets/data";
import { parseClipboard } from "@/parser";
import { setupTests } from "@specs/vitest.setup";

function jewel(modLines: string, h = ENGLISH) {
  return `${h.itemClass}Jewels
${h.rarity}
Doom Eye
${h.base}
--------
${h.level}80
--------
${modLines}
--------
Place into an allocated Jewel Socket on the Passive Skill Tree. Right click to remove from the Socket.`;
}

const ENGLISH = {
  itemClass: "Item Class: ",
  rarity: "Rarity: Rare",
  base: "Diamond",
  level: "Item Level: ",
};
const GERMAN = {
  itemClass: "Gegenstandsklasse: ",
  rarity: "Seltenheit: Selten",
  base: "Diamant",
  level: "Gegenstandsstufe: ",
};

function refsOf(text: string) {
  const parsed = parseClipboard(text);
  return parsed
    ._unsafeUnwrap()
    .newMods.flatMap((m) => m.stats.map((s) => s.stat.ref));
}

describe("plain form of matchers that also have an advanced form", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });

  it("finds both texts of a multi-line matcher in the data", () => {
    const plain =
      "Glorifying the defilement of # souls in tribute to Kurgal\nPassives in radius are Conquered by the Abyssals\nDesecration makes this item unstable";
    const advanced = plain.replace("Kurgal", "Kurgal(Amanamu-Ulaman)");
    const ref = "Glorifying the defilement of # souls in tribute to Kurgal";
    expect(STAT_BY_MATCH_STR(plain)?.stat.ref).toBe(ref);
    expect(STAT_BY_MATCH_STR(advanced)?.stat.ref).toBe(ref);
  });

  it.each([
    ["Legacy of Gold", "Legacy of #"],
    ["Oasis", "#(Ancestral Bond-Zealot's Oath)"],
  ])("reads the plain-copy jewel line %s", (line, ref) => {
    expect(refsOf(jewel(line))).toContain(ref);
  });

  it("reads the plain-copy jewel line in German", async () => {
    setupTests();
    await init("de");
    expect(refsOf(jewel("Vermächtnis von Gold", GERMAN))).toContain(
      "Legacy of #",
    );
    await init("en");
  });
});

describe("every matcher text resolves to its stat", () => {
  const LANGS = ["en", "de", "ja"];
  it.each(LANGS)("%s", async (lang) => {
    setupTests();
    await init(lang);
    const missing: string[] = [];
    const { STATS_ITERATOR } = await import("@/assets/data");
    for (const g of STATS_ITERATOR("")) {
      const stats: Stat[] = "stats" in g ? g.stats : [g];
      for (const s of stats)
        for (const m of s.matchers as StatMatcher[])
          for (const text of [m.string, m.advanced]) {
            if (text == null) continue;
            const found = STAT_BY_MATCH_STR_V2(text);
            const list = found
              ? "stats" in found
                ? found.stats
                : [found]
              : [];
            // a few texts are shared by two stats: any stat that owns the text will do
            if (
              !list.some((x) =>
                x.matchers.some(
                  (y) => y.string === text || y.advanced === text,
                ),
              )
            )
              missing.push(text);
          }
    }
    expect(missing).toEqual([]);
  });
});
