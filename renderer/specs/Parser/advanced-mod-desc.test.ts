import { beforeEach, describe, expect, it } from "vitest";
import { createTestModInfo } from "./mods";
import { parseModInfoLine, parseModType } from "@/parser/advanced-mod-desc";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { ModifierType } from "@/parser/modifiers";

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
