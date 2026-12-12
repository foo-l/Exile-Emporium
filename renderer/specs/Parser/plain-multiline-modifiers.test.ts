import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { init } from "@/assets/data";
import {
  createClipboardFromOcr,
  findItemInOcrText,
  parseClipboard,
} from "@/parser";
import { setupTests } from "@specs/vitest.setup";

// The item texts are built from the stat data (the way the game writes a
// plain copy, without the advanced description), not copied from the game.
function jewel(
  lang: { itemClass: string; rarity: string; base: string; level: string },
  modLines: string,
) {
  return `${lang.itemClass}Jewels
${lang.rarity}
Doom Eye
${lang.base}
--------
${lang.level}80
--------
${modLines}
--------
Place into an allocated Jewel Socket on the Passive Skill Tree. Right click to remove from the Socket.`;
}

const EN = {
  itemClass: "Item Class: ",
  rarity: "Rarity: Rare",
  base: "Diamond",
  level: "Item Level: ",
};
const DE = {
  itemClass: "Gegenstandsklasse: ",
  rarity: "Seltenheit: Selten",
  base: "Diamant",
  level: "Gegenstandsstufe: ",
};

function read(text: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  return {
    refs: item.newMods.flatMap((m) => m.stats.map((s) => s.stat.ref)),
    rolls: item.newMods.flatMap((m) => m.stats.map((s) => s.roll?.value)),
    unknown: item.unknownModifiers.map((m) => m.text),
  };
}

describe("modifiers of several lines in a plain copy", () => {
  beforeAll(async () => {
    setupTests();
    await init("en");
  });
  afterEach(async () => {
    await init("en");
  });

  it("reads a three-line seed jewel modifier with its number", () => {
    const got = read(
      jewel(
        EN,
        `Glorifying the defilement of 7000 souls in tribute to Kurgal
Passives in radius are Conquered by the Abyssals
Desecration makes this item unstable`,
      ),
    );
    expect(got.refs).toContain(
      "Glorifying the defilement of # souls in tribute to Kurgal",
    );
    expect(got.rolls).toContain(7000);
    expect(got.unknown).toEqual([]);
  });

  it("reads the two-line seed jewel modifier next to a one-line modifier", () => {
    const got = read(
      jewel(
        EN,
        `Remembrancing 2000 songworthy deeds by the line of Vorana
Passives in radius are Conquered by the Kalguur
Legacy of Gold`,
      ),
    );
    expect(got.refs).toEqual([
      "Remembrancing # songworthy deeds by the line of Vorana",
      "Legacy of #",
    ]);
    expect(got.unknown).toEqual([]);
  });

  it("reads it in German", async () => {
    setupTests();
    await init("de");
    const got = read(
      jewel(
        DE,
        `In Verehrung der Schändung von 7000 Seelen als Tribut an Kurgal
Passive im Radius wurden von den Abgründigen erobert
Entweihung macht diesen Gegenstand instabil`,
      ),
    );
    expect(got.refs).toContain(
      "Glorifying the defilement of # souls in tribute to Kurgal",
    );
    expect(got.rolls).toContain(7000);
    expect(got.unknown).toEqual([]);
  });

  it("still reads two ordinary lines as two modifiers", () => {
    const got = read(
      jewel(
        EN,
        `Legacy of Gold
Passives in radius are Conquered by the Abyssals`,
      ),
    );
    expect(got.refs).toEqual(["Legacy of #"]);
    expect(got.unknown).toEqual([
      "Passives in radius are Conquered by the Abyssals",
    ]);
  });

  it("reads it from text read on the screen", () => {
    const draft = findItemInOcrText(`UNDYING HATE
TIMELESS JEWEL
Glorifying the defilement of 7000 souls in tribute to Kurgal
Passives in radius are Conquered by the Abyssals
Desecration makes this item unstable
Historic`);
    const got = read(createClipboardFromOcr(draft!.text, draft!.rarity)!);
    expect(got.refs).toEqual([
      "Glorifying the defilement of # souls in tribute to Kurgal",
      "Historic",
    ]);
    expect(got.rolls).toContain(7000);
  });

  it.each([
    ["a reminder text", "(Gold is a currency)"],
    ["an empty line", ""],
  ])("keeps %s in front of a modifier as an unknown line", (_, line) => {
    const got = read(jewel(EN, `${line}\nLegacy of Gold\n+10 to Strength`));
    expect(got.refs).toEqual(["Legacy of #", "# to Strength"]);
    expect(got.unknown).toEqual([line]);
  });
});
