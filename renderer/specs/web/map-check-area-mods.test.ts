/**
 * The list of modifiers that the map check settings offer to mark.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { findAllAreaMods, isOutdated } from "@/web/map-check/common";

beforeAll(async () => {
  setupTests();
  await init("en");
});

describe("findAllAreaMods", () => {
  it("lists a modifier that has a line of its own in the stat data", () => {
    expect(findAllAreaMods().map((mod) => mod.matchStr)).toContain(
      "#% maximum Player Resistances",
    );
  });

  it("lists the area modifiers that share their text with another stat", () => {
    const texts = findAllAreaMods().map((mod) => mod.matchStr);

    expect(texts).toContain("Area contains # additional Abysses");
    expect(texts).toContain("#% increased Rarity of Items found in Map");
  });

  it("lists no text that is reported as outdated once it is marked", () => {
    const outdated = findAllAreaMods()
      .map((mod) => mod.matchStr)
      .filter((matcher) => isOutdated(1, { matcher, decision: "d--" }));

    expect(outdated).toEqual([]);
  });
});
