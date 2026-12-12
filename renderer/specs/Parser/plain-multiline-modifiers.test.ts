import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  CLIENT_STRINGS as _$,
  init,
  ITEM_BY_REF,
  STATS_ITERATOR,
} from "@/assets/data";
import { ModifierType } from "@/parser/modifiers";
import { tryParseTranslation } from "@/parser/stat-translations";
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

// A stat text of several lines whose first line is a stat by itself.
const CIRCLE = "Map contains an additional Summoning Circle";
const RARITY =
  "#% increased Rarity of Items found\nYour other Modifiers to Rarity of Items found do not apply";
const BODY = "Iron Cuirass";

// Like the game's plain copy, in the language of the loaded data.
function plain(base: string, itemClass: string, modLines: string) {
  const name = ITEM_BY_REF("ITEM", base)?.[0]?.name ?? base;
  return `${_$.ITEM_CLASS}${itemClass}
${_$.RARITY}${_$.RARITY_RARE}
Doom Eye
${name}
--------
${_$.ITEM_LEVEL}80
--------
${modLines}`;
}

function readAll(text: string) {
  const item = parseClipboard(text)._unsafeUnwrap();
  return {
    refs: item.newMods.map((m) => m.stats.map((s) => s.stat.ref)),
    rolls: item.newMods.map((m) => m.stats.map((s) => s.roll?.value)),
    unknown: item.unknownModifiers.map((m) => m.text),
  };
}

describe("a stat of several lines whose first line is a stat by itself", () => {
  beforeAll(async () => {
    setupTests();
  });
  afterEach(async () => {
    await init("en");
  });

  it.each([
    [
      "en",
      "Area contains a Summoning Circle\nArea contains 7 Reactivation Runes",
    ],
    [
      "de",
      "Gebiet enthält einen Beschwörungskreis\nGebiet enthält 7 Reaktivierungsrunen",
    ],
    [
      "fr",
      "La Zone contient un Cercle d'invocation\nLa Zone contient 7 Runes de réactivation",
    ],
  ])("reads the whole text as one modifier in %s", async (lang, lines) => {
    await init(lang);
    const got = readAll(plain("Waystone (Tier 14)", "Waystones", lines));
    expect(got.unknown).toEqual([]);
    expect(got.refs).toEqual([[CIRCLE]]);
    expect(got.rolls).toEqual([[7]]);
  });

  it("keeps the neighbouring modifiers around it", () => {
    const got = readAll(
      plain(
        "Waystone (Tier 14)",
        "Waystones",
        `+10 to Strength
Area contains a Summoning Circle
Area contains 7 Reactivation Runes
+10 to Dexterity`,
      ),
    );
    expect(got.unknown).toEqual([]);
    expect(got.refs).toEqual([["# to Strength"], [CIRCLE], ["# to Dexterity"]]);
    expect(got.rolls[1]).toEqual([7]);
  });

  it.each([
    ["increased", "7% increased", "7"],
    ["reduced", "7% reduced", "-7"],
  ])("reads the %s rarity text of body armour as one modifier", (_, first) => {
    const got = readAll(
      plain(
        BODY,
        "Body Armours",
        `${first} Rarity of Items found
Your other Modifiers to Rarity of Items found do not apply`,
      ),
    );
    expect(got.unknown).toEqual([]);
    expect(got.refs).toEqual([[RARITY]]);
  });

  it("reads the German rarity text of body armour as one modifier", async () => {
    await init("de");
    const got = readAll(
      plain(
        BODY,
        "Body Armours",
        `7% erhöhte Seltenheit gefundener Gegenstände
Eure anderen Modifikatoren der Seltenheit gefundener Gegenstände werden nicht angewendet`,
      ),
    );
    expect(got.unknown).toEqual([]);
    expect(got.refs).toEqual([[RARITY]]);
  });

  it("reads it from text read on the screen", () => {
    const draft = findItemInOcrText(`DOOM EYE
DIAMOND
Area contains a Summoning Circle
Area contains 7 Reactivation Runes
Historic`);
    const got = readAll(createClipboardFromOcr(draft!.text, draft!.rarity)!);
    expect(got.unknown).toEqual([]);
    expect(got.refs).toEqual([[CIRCLE], ["Historic"]]);
    expect(got.rolls[0]).toEqual([7]);
  });

  it("does not join it with a line that is another modifier", () => {
    const got = readAll(
      plain(
        "Waystone (Tier 14)",
        "Waystones",
        `Area contains a Summoning Circle
+10 to Strength`,
      ),
    );
    expect(got.refs).toEqual([[CIRCLE], ["# to Strength"]]);
    expect(got.unknown).toEqual([]);
  });

  it.each([
    ["a reminder text", "(Gold is a currency)"],
    ["an empty line", ""],
  ])("never swallows %s between its lines", (_, line) => {
    const got = readAll(
      plain(
        "Waystone (Tier 14)",
        "Waystones",
        `Area contains a Summoning Circle
${line}
Area contains 7 Reactivation Runes`,
      ),
    );
    expect(got.refs).toEqual([[CIRCLE]]);
    expect(got.unknown).toEqual([line, "Area contains 7 Reactivation Runes"]);
  });

  // The plain copy of a text whose every line is a stat by itself would be
  // ambiguous (one modifier of several lines, or several modifiers). The data
  // has none, so this pins the premise of parsePlainModifiers.
  it.each(["en", "de", "fr"])(
    "has no multi-line stat text made only of stats by themselves (%s)",
    async (lang) => {
      await init(lang);
      let texts = 0;
      for (const statOrGroup of STATS_ITERATOR("\\n")) {
        const stats =
          "stats" in statOrGroup ? statOrGroup.stats : [statOrGroup];
        for (const { matchers } of stats) {
          for (const { string } of matchers) {
            if (!string.includes("\n")) continue;
            texts += 1;
            const lines = string.replaceAll("#", "7").split("\n");
            // whether a line is a stat depends on the item class
            for (const [base, itemClass] of [
              ["Diamond", "Jewels"],
              [BODY, "Body Armours"],
              ["Waystone (Tier 14)", "Waystones"],
            ]) {
              const alone = lines.map(
                (line) =>
                  readAll(plain(base, itemClass, line)).refs.flat().length > 0,
              );
              expect(alone, `${itemClass}: ${string}`).not.toEqual(
                lines.map(() => true),
              );
            }
          }
        }
      }
      expect(texts).toBeGreaterThan(60);
    },
  );

  it.each(["en", "de", "fr"])(
    "reads every multi-line stat text of the data as one modifier (%s)",
    async (lang) => {
      await init(lang);
      let checked = 0;
      for (const statOrGroup of STATS_ITERATOR("\\n")) {
        const stats =
          "stats" in statOrGroup ? statOrGroup.stats : [statOrGroup];
        for (const { matchers } of stats) {
          for (const { string } of matchers) {
            if (!string.includes("\n")) continue;
            const text = string.replaceAll("#", "7");
            for (const [base, itemClass] of [
              ["Diamond", "Jewels"],
              [BODY, "Body Armours"],
              ["Waystone (Tier 14)", "Waystones"],
            ]) {
              const item = parseClipboard(
                plain(base, itemClass, text),
              )._unsafeUnwrap();
              // the stat the whole text has for this item, if it has one
              const whole = [ModifierType.Explicit, ModifierType.Implicit]
                .map((type) =>
                  tryParseTranslation(
                    { string: text, unscalable: false },
                    type,
                    {
                      itemCategory: item.category,
                      itemRarity: item.rarity,
                      refName: item.info.refName,
                    },
                  ),
                )
                .find(
                  (stat) =>
                    stat?.stat.trade.ids.explicit ??
                    stat?.stat.trade.ids.implicit,
                );
              if (!whole) continue;
              checked += 1;
              expect(
                [
                  item.newMods.map((m) => m.stats.map((s) => s.stat.ref)),
                  item.unknownModifiers,
                ],
                `${itemClass}: ${string}`,
              ).toEqual([[[whole.stat.ref]], []]);
            }
          }
        }
      }
      expect(checked).toBeGreaterThan(60);
    },
  );
});
