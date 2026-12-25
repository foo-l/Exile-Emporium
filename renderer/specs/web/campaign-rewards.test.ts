import { describe, expect, it } from "vitest";
import { addReward, validRewards } from "@/web/campaign-rewards/rewards";

const at = { ts: 1000, ms: 1 };

describe("addReward", () => {
  it("adds a permanent bonus at the end, ticked", () => {
    const list = addReward([], {
      ...at,
      type: "permanent-bonus",
      charName: "Name",
      permanentBonus: "+20 to maximum Life.",
    });
    expect(list).toEqual([
      { ts: 1000, done: true, bonus: "+20 to maximum Life." },
    ]);
  });

  it.each(["passive", "weapon-set"] as const)(
    "adds %s skill points",
    (pointType) => {
      expect(
        addReward([], { ...at, type: "skill-point", points: 2, pointType }),
      ).toEqual([{ ts: 1000, done: true, points: 2, pointType }]);
    },
  );

  it("keeps two bonuses of the same text, and the old list as it was", () => {
    const old = [{ ts: 1, done: false, bonus: "+30 to Spirit." }];
    const list = addReward(old, {
      ...at,
      type: "permanent-bonus",
      charName: "Name",
      permanentBonus: "+30 to Spirit.",
    });
    expect(list).toHaveLength(2);
    expect(old).toHaveLength(1);
  });

  it("gives back the same list for every other event, atlas points too", () => {
    const list = [{ ts: 1, done: true, bonus: "x" }];
    expect(
      addReward(list, {
        ...at,
        type: "skill-point",
        points: 2,
        pointType: "atlas",
      }),
    ).toBe(list);
    expect(
      addReward(list, { ...at, type: "player-death", charName: "Name" }),
    ).toBe(list);
  });
});

describe("validRewards", () => {
  it("keeps whole entries and drops the rest", () => {
    const bonus = { ts: 1, done: true, bonus: "x" };
    const points = { ts: 2, done: false, points: 2, pointType: "weapon-set" };
    expect(
      validRewards([
        bonus,
        null,
        "text",
        { ts: 1, done: true },
        { ts: "1", done: true, bonus: "x" },
        { ts: 1, done: true, points: 2, pointType: "atlas" },
        // a bonus that is no text would be shown as one
        { ts: 1, done: true, bonus: 5, points: 2, pointType: "passive" },
        points,
      ]),
    ).toEqual([bonus, points]);
    expect(validRewards(undefined)).toEqual([]);
  });
});
