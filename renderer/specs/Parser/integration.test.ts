/**
 * Integration tests for the parser
 */

import { createClipboardFromOcr, ItemRarity, parseClipboard } from "@/parser";
import {
  BloodMagicHelmet,
  CharmQuality,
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

  it("normalizes OCR text into a parseable item clipboard", () => {
    const ocrText = RareItem.rawText
      .replace(/^Item Class: Bows\nRarity: Rare\n/, "")
      .replace("\n--------\n", "\n");
    const clipboard = createClipboardFromOcr(ocrText, "Bows", ItemRarity.Rare);

    expect(clipboard).toBeDefined();
    if (!clipboard) return;
    const parsed = parseClipboard(clipboard);
    expect(parsed.isOk()).toBe(true);
    expect(parsed._unsafeUnwrap().rarity).toBe(ItemRarity.Rare);
  });

  it("requires item class and at least the name and base from OCR", () => {
    expect(
      createClipboardFromOcr("Name\nBase", "", ItemRarity.Rare),
    ).toBeUndefined();
    expect(
      createClipboardFromOcr("Name", "Bows", ItemRarity.Rare),
    ).toBeUndefined();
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
