import { beforeEach, describe, expect, it } from "vitest";
import { createTestModInfo } from "./mods";
import {
  applyIncr,
  parseModInfoLine,
  parseModType,
} from "@/parser/advanced-mod-desc";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { ModifierType } from "@/parser/modifiers";
import { parseClipboard } from "@/parser";
import { createParsedStat } from "@specs/helper";
import { RareItem } from "./items";

describe("parseModType", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it.each(createTestModInfo())("%#. Parses mod type", (mod) => {
    const { modType } = parseModType(mod.rawText.split("\n"));

    const allowed: Partial<Record<ModifierType, ModifierType[]>> = {
      [ModifierType.Implicit]: [ModifierType.Explicit, ModifierType.Implicit],
      [ModifierType.Fractured]: [ModifierType.Explicit, ModifierType.Fractured],
      [ModifierType.Desecrated]: [
        ModifierType.Explicit,
        ModifierType.Desecrated,
      ],
      [ModifierType.Crafted]: [ModifierType.Explicit, ModifierType.Crafted],
    };

    const valid = allowed[mod.type];
    if (valid) expect(valid).toContain(modType);
    else expect(modType).toBe(mod.type);
  });
});

describe("parseModInfoLine", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  it.each(createTestModInfo())("%#. Parses mod type %s", (mod) => {
    const { modType, lines } = parseModType(mod.rawText.split("\n"));
    const modInfo = parseModInfoLine(lines[0], modType);

    expect(modInfo.type).toBe(mod.type);
  });

  it.each(createTestModInfo())("%#. Parses generation %s", (mod) => {
    const { modType, lines } = parseModType(mod.rawText.split("\n"));
    const modInfo = parseModInfoLine(lines[0], modType);

    expect(modInfo.generation).toBe(mod.generation);
  });

  it.each(createTestModInfo())("%#. Parses name %s", (mod) => {
    const { modType, lines } = parseModType(mod.rawText.split("\n"));
    const modInfo = parseModInfoLine(lines[0], modType);

    expect(modInfo.name).toBe(mod.name);
  });

  it.each(createTestModInfo())("%#. Parses tags %s", (mod) => {
    const { modType, lines } = parseModType(mod.rawText.split("\n"));
    const modInfo = parseModInfoLine(lines[0], modType);

    expect(modInfo.tags).toEqual(mod.tags);
  });

  it.each(createTestModInfo())("%#. Parses tier %s", (mod) => {
    const { modType, lines } = parseModType(mod.rawText.split("\n"));
    const modInfo = parseModInfoLine(lines[0], modType);

    expect(modInfo.tier).toBe(mod.tier);
  });
});

// Headers built from the bundled French client strings, where « » stand in
// for the English quotes. Not copied from a running French client.
describe("parseModInfoLine in French", () => {
  beforeEach(async () => {
    setupTests();
    await init("fr");
  });

  it.each([
    ["Préfixe", "prefix", "Protecteurs", 7],
    ["Suffixe", "suffix", "de la Victoire", 3],
  ] as const)("reads a %s header", (label, generation, name, tier) => {
    const info = parseModInfoLine(
      `{ ${label} : « ${name} » (Palier : ${tier}) — Vie, Défenses }`,
      ModifierType.Explicit,
    );

    expect(info).toMatchObject({
      generation,
      name,
      tier,
      tags: ["Vie", "Défenses"],
    });
  });

  it("reads a header without a name", () => {
    const info = parseModInfoLine(
      "{ Modificateur Implicite — Vie }",
      ModifierType.Explicit,
    );

    expect(info).toMatchObject({ type: ModifierType.Implicit, tags: ["Vie"] });
    expect(info.name).toBeUndefined();
  });
});

// Item text of upstream report 1133: the Thai client writes "fractured" and
// "desecrated" after the modifier name.
const THAI_AMULET = `ชนิดไอเทม: สร้อย
ความหายาก: แรร์
Empyrean Idol
Stellar Amulet
--------
{ ม็อดพรีฟิกซ์ "Spectre's" แตกร้าว (อันดับ: 5) — การหลบหลีก }
เพิ่มอัตราการหลบหลีก 23(21-26)%
{ ม็อดพรีฟิกซ์ "Protective" (อันดับ: 7) — โล่พลังงาน }
เพิ่มโล่พลังงานสูงสุด 11(10-14)%
{ ม็อดซัฟฟิกซ์ "of Disaster" สามานย์ (อันดับ: 4) — คริติคอล }
เพิ่มโอกาสปะทะคริติคอล 24(20-24)%
--------
ไอเทมแตกร้าว`;

describe("Thai advanced copy", () => {
  beforeEach(async () => {
    setupTests();
    await init("th");
  });

  const read = (text: string) => {
    const item = parseClipboard(text)._unsafeUnwrap();
    expect(item.unknownModifiers).toEqual([]);
    return item.newMods.map(({ info }) => [
      info.type,
      info.generation,
      info.name,
      info.tier,
    ]);
  };

  it("reads fractured and desecrated written after the name", () => {
    expect(read(THAI_AMULET)).toEqual([
      [ModifierType.Fractured, "prefix", "Spectre's", 5],
      [ModifierType.Explicit, "prefix", "Protective", 7],
      [ModifierType.Desecrated, "suffix", "of Disaster", 4],
    ]);
  });

  it("reads an item without such a modifier", () => {
    const plain = THAI_AMULET.replace(" แตกร้าว", "")
      .replace(" สามานย์", "")
      .replace("\n--------\nไอเทมแตกร้าว", "");

    expect(read(plain).map(([type]) => type)).toEqual([
      ModifierType.Explicit,
      ModifierType.Explicit,
      ModifierType.Explicit,
    ]);
  });
});

describe("headers outside the usual shape", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  // a name without its closing quote matches no MODIFIER_LINE
  const BROKEN = '{ Suffix Modifier "of Radiance (Tier: 1) — Attack }';

  it("throws on a header that matches no modifier line", () => {
    expect(() => parseModInfoLine(BROKEN, ModifierType.Explicit)).toThrow(
      "Invalid regex for mod info line",
    );
  });

  it("makes the whole item a parse error", () => {
    const text = RareItem.rawText.replace('"of Radiance"', '"of Radiance');

    expect(parseClipboard(text)._unsafeUnwrapErr()).toBe("item.parse_error");
  });

  it("reads a corrupted modifier as an enchant", () => {
    const info = parseModInfoLine(
      "{ Corruption Enhancement — Attack }",
      ModifierType.Explicit,
    );

    expect(info).toMatchObject({
      type: ModifierType.Enchant,
      generation: "corrupted",
    });
  });
});

describe("applyIncr", () => {
  beforeEach(async () => {
    setupTests();
    await init("en");
  });

  const info = { type: ModifierType.Explicit, tags: [], rollIncr: 20 };
  const life = () =>
    createParsedStat("# to maximum Life", 10, { roll: { min: 8, max: 12 } });

  it("raises value and bounds by the percent and truncates them", () => {
    expect(applyIncr(info, life())?.roll).toMatchObject({
      value: 12,
      min: 9,
      max: 14,
    });
  });

  it("keeps 2 decimals of a decimal roll", () => {
    const parsed = life();
    const dp = { ...parsed.roll!, dp: true, value: 1.55, min: 1.5, max: 1.6 };

    expect(applyIncr(info, { ...parsed, roll: dp })?.roll).toMatchObject({
      value: 1.86,
      min: 1.8,
      max: 1.92,
    });
  });

  it("returns null for an unscalable roll or no increase", () => {
    const parsed = life();
    const unscalable = { ...parsed.roll!, unscalable: true };

    expect(applyIncr(info, { ...parsed, roll: unscalable })).toBeNull();
    expect(applyIncr({ ...info, rollIncr: undefined }, parsed)).toBeNull();
  });
});
