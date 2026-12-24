import { describe, expect, it } from "vitest";
import type { MapCheckConfig } from "@/web/map-check/common";
import { countMarks, mapTotals, sortByMark } from "@/web/map-check/summary";

const config: MapCheckConfig = {
  profile: 1,
  showNewStats: false,
  selectedStats: [
    { matcher: "good", decision: "gd-" },
    { matcher: "warn", decision: "w--" },
    { matcher: "danger", decision: "d--" },
    { matcher: "seen", decision: "s--" },
    { matcher: "danger 2", decision: "d--" },
  ],
};
const stats = ["plain", "good", "danger", "seen", "warn", "danger 2"].map(
  (matcher) => ({ matcher }),
);

describe("countMarks", () => {
  it("counts the marks of the shown profile, seen as unmarked", () => {
    expect(countMarks(stats, config)).toEqual({ d: 2, w: 1, g: 1, none: 2 });
    expect(countMarks(stats, { ...config, profile: 2 })).toEqual({
      d: 1,
      w: 0,
      g: 0,
      none: 5,
    });
  });
});

describe("sortByMark", () => {
  it("lists danger, warning, good, then the rest, in the game's order", () => {
    expect(sortByMark(stats, config).map((s) => s.matcher)).toEqual([
      "danger",
      "danger 2",
      "warn",
      "good",
      "plain",
      "seen",
    ]);
    expect(stats[0].matcher).toBe("plain");
  });
});

describe("mapTotals", () => {
  it("lists only the totals the item has, a zero included", () => {
    expect(
      mapTotals({ mapDropChance: 95, mapItemRarity: 52, mapRevives: 0 }),
    ).toEqual([
      { key: "item.map_item_rarity", value: 52 },
      { key: "item.map_drop_chance", value: 95 },
      { key: "item.map_revives", value: 0 },
    ]);
    expect(mapTotals({})).toEqual([]);
  });

  it("names monster rarity and effectiveness as the trade filters do", () => {
    expect(mapTotals({ mapMonsterRarity: 23, mapEffectiveness: 26 })).toEqual([
      { key: "item.map_rare_monsters", value: 23 },
      { key: "item.map_magic_monsters", value: 26 },
    ]);
  });
});
