/**
 * Integration tests for the parser
 */

import { parseClipboard } from "@/parser";
import {
  BloodMagicHelmet,
  CharmQuality,
  Mageblood,
  NormalItem,
  RareItem,
  SpectreIncSpirit,
} from "./items";
import { beforeEach, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";

describe("Parse Item Properties", () => {
  // Tests almost everything on items, except for modifiers themselves
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("does not let performance marks pile up from one parse to the next", () => {
    parseClipboard(RareItem.rawText);
    const afterOne = performance.getEntriesByType("mark").length;

    parseClipboard(RareItem.rawText);
    parseClipboard(RareItem.rawText);

    expect(afterOne).toBeGreaterThan(0);
    expect(performance.getEntriesByType("mark")).toHaveLength(afterOne);
  });

  it("parses bow dps", () => {
    const item = parseClipboard(RareItem.rawText);

    expect(item.isOk()).toBe(true);

    const parsedItem = item._unsafeUnwrap();

    expect(parsedItem.weaponPHYSICAL).toBe(RareItem.weaponPHYSICAL);
    expect(parsedItem.weaponELEMENTAL).toBe(RareItem.weaponELEMENTAL);
    expect(parsedItem.weaponAS).toBe(RareItem.weaponAS);
    expect(parsedItem.weaponCRIT).toBe(RareItem.weaponCRIT);

    expect(parsedItem.requires).not.toBeUndefined();
    expect(parsedItem.requires?.level).toBe(RareItem.requires?.level);
    expect(parsedItem.requires?.str).toBe(RareItem.requires?.str);
    expect(parsedItem.requires?.dex).toBe(RareItem.requires?.dex);
    expect(parsedItem.requires?.int).toBe(RareItem.requires?.int);
  });

  it("parses a spectre's spirit", () => {
    const item = parseClipboard(SpectreIncSpirit.rawText);

    expect(item.isOk()).toBe(true);

    const parsedItem = item._unsafeUnwrap();

    expect(parsedItem.weaponSPIRIT).toBe(SpectreIncSpirit.weaponSPIRIT);

    expect(parsedItem.requires).not.toBeUndefined();
    expect(parsedItem.requires?.level).toBe(SpectreIncSpirit.requires?.level);
    expect(parsedItem.requires?.str).toBe(SpectreIncSpirit.requires?.str);
    expect(parsedItem.requires?.dex).toBe(SpectreIncSpirit.requires?.dex);
    expect(parsedItem.requires?.int).toBe(SpectreIncSpirit.requires?.int);
  });

  it("parses armour props", () => {
    const item = parseClipboard(NormalItem.rawText);
    const parsedItem = item._unsafeUnwrap();

    expect(parsedItem.armourAR).toBe(NormalItem.armourAR);
    expect(parsedItem.armourEV).toBe(NormalItem.armourEV);
    expect(parsedItem.armourES).toBe(NormalItem.armourES);

    expect(parsedItem.requires).not.toBeUndefined();
    expect(parsedItem.requires?.level).toBe(NormalItem.requires?.level);
    expect(parsedItem.requires?.str).toBe(NormalItem.requires?.str);
    expect(parsedItem.requires?.dex).toBe(NormalItem.requires?.dex);
    expect(parsedItem.requires?.int).toBe(NormalItem.requires?.int);
  });
});

describe("Parse Charm Properties", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses charm quality", () => {
    const item = parseClipboard(CharmQuality.rawText);

    expect(item.isOk()).toBe(true);

    const parsedItem = item._unsafeUnwrap();

    expect(parsedItem.quality).toBe(CharmQuality.quality);
  });
});

describe("Parse Stat Groups", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses filter resolve strat", () => {
    const item = parseClipboard(BloodMagicHelmet.rawText);

    expect(item.isOk()).toBe(true);

    const parsedItem = item._unsafeUnwrap();
    const stat = parsedItem.statsByType.find(
      (calc) => calc.stat.ref === "Blood Magic",
    );

    expect(stat?.stat.trade.ids).toEqual({
      explicit: ["explicit.stat_2801937280"],
    });
  });
});

describe("Item text in another game language", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it.each([
    ["Deutsch", "Gegenstandsklasse: Ringe\nSeltenheit: Selten"],
    ["ไทย", "ชนิดไอเทม: แหวน\nความหายาก: แรร์"],
  ])("names %s as the language of the copied text", (lang, header) => {
    const item = parseClipboard(
      `${header}\nName\nBase\n--------\nItem Level: 80\n`,
    );

    expect(item._unsafeUnwrapErr()).toBe(`item.wrong_language|${lang}|English`);
  });
});

describe("Quality of items without their own quality parser", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  // The flask parser reads "Quality: " from every section it sees, so items
  // such as relics get their quality there.
  it("parses a relic's quality", () => {
    const item = parseClipboard(`Item Class: Relics
Rarity: Magic
Amphora Relic of Fortune
--------
Quality: +20% (augmented)
--------
Item Level: 80
--------
10% increased Honour restored
`);

    expect(item._unsafeUnwrap().quality).toBe(20);
  });
});

describe("Parse Mageblood Properties", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it("parses Mageblood unique affixes", () => {
    const item = parseClipboard(Mageblood.rawText);

    expect(item.isOk()).toBe(true);

    const parsedItem = item._unsafeUnwrap();

    const legacy = parsedItem.newMods.filter((v) =>
      v.stats.some((s) => s.stat.ref === "Legacy of #"),
    );

    expect(legacy).toHaveLength(4);
    expect(legacy.every((v) => v.stats.some((s) => s.roll))).toBe(true);
  });
});
